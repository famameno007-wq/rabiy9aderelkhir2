import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import { isTurnstileEnabled, verifyBotChallenge } from './server/botVerification.ts';
import { identityStore, normalizeTelegramUsername } from './server/identityStore.ts';
import { startMaintenanceLoop } from './server/maintenance.ts';
import {
  MAX_VIDEO_BYTES,
  readMediaBufferForModeration,
  resolveStoragePath,
  storeStrippedPhoto,
  storeValidatedVideo,
  verifyMediaSignature,
} from './server/mediaStorage.ts';
import {
  getModerationProvider,
  moderateContent,
  ModerationServiceError,
} from './server/moderationProvider.ts';
import {
  createSignedPresenceToken,
  deriveParticipationDigest,
  verifySignedPresenceToken,
} from './server/presenceToken.ts';
import { SlidingRateLimiter } from './server/rateLimiter.ts';
import {
  getAdminMediaRecord,
  getExpandedAdminOverview,
  listAdminAuditLog,
  listModerationQueueForAdmin,
  listReportsForAdmin,
  resolveModerationQueueItem,
  resolveUserReport,
} from './src/db/adminServices.ts';
import { getDiscoveryAnalytics } from './src/db/discoveryServices.ts';
import {
  getCategoryPostCounts,
  getMediaRecordForDelivery,
  getPublicPostDetail,
  getPublicProfileByPseudonym,
  listPublicPosts,
  publishPostWithModeration,
} from './src/db/feedServices.ts';
import { isPostgresConfigured, pool } from './src/db/index.ts';
import {
  clearAnonymousParticipation,
  getParticipationPreferenceByDigest,
  getRegionalPulseOverview,
} from './src/db/mapServices.ts';
import {
  getPublicModerationStats,
  isPublicPostAvailable,
  listAnonymousAuthorFlaggedItems,
  submitAnonymousAppeal,
} from './src/db/moderationServices.ts';
import {
  authorizeAdminUser,
  createComment,
  createReport,
  incrementPostView,
  recordAnonymousParticipation,
} from './src/db/services.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = IS_PROD ? Number(process.env.PORT) || 3000 : Number(process.env.DEFAULT_APP_PORT) || 3000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Rate limiters (ephemeral in-memory keyed buckets only; zero IP persistence)
const globalApiLimiter = new SlidingRateLimiter(180, 60 * 1000);
const adminLimiter = new SlidingRateLimiter(60, 60 * 1000);
const recoverByPseudonymLimiter = new SlidingRateLimiter(5, 15 * 60 * 1000);
const recoverByNetworkLimiter = new SlidingRateLimiter(15, 15 * 60 * 1000);
const rotateLimiter = new SlidingRateLimiter(5, 15 * 60 * 1000);
const createLimiter = new SlidingRateLimiter(20, 15 * 60 * 1000);
const publishLimiter = new SlidingRateLimiter(12, 15 * 60 * 1000);
const commentLimiter = new SlidingRateLimiter(30, 10 * 60 * 1000);
const reportLimiter = new SlidingRateLimiter(10, 15 * 60 * 1000);
const participationLimiter = new SlidingRateLimiter(15, 15 * 60 * 1000);
const appealLimiter = new SlidingRateLimiter(10, 15 * 60 * 1000);
const telegramLimiter = new SlidingRateLimiter(20, 15 * 60 * 1000);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 2,
    fields: 12,
  },
});

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token || token.length > 512) return null;
  return token;
}

function getEphemeralNetworkHint(req: Request): string {
  // Used strictly in-memory via HMAC with a rotating secret for rate limiting; never stored or logged.
  return typeof req.ip === 'string' && req.ip.length > 0 ? req.ip : 'unknown';
}

function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), camera=(), microphone=(), payment=(), usb=()'
  );
  next();
}

function noStoreHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  next();
}

async function verifyOptionalBotGate(req: Request, res: Response): Promise<boolean> {
  if (!isTurnstileEnabled()) return true;
  const headerToken = req.headers['x-tgz-turnstile-token'];
  const bodyToken =
    req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>).turnstileToken
      : undefined;
  const token =
    typeof headerToken === 'string'
      ? headerToken
      : typeof bodyToken === 'string'
      ? bodyToken
      : undefined;

  const verdict = await verifyBotChallenge(token);
  if (!verdict.allowed) {
    res.status(403).json({ error: verdict.reason || 'Bot verification failed.' });
    return false;
  }
  return true;
}

async function startServer(): Promise<void> {
  if (isPostgresConfigured) {
    await pool
      .query('ALTER TABLE anonymous_identities ADD COLUMN IF NOT EXISTS telegram_username TEXT')
      .catch(() => undefined);
  }
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '32kb' }));

  app.use('/api', noStoreHeaders);
  app.use('/api', (req, res, next) => {
    if (req.path === '/health') {
      next();
      return;
    }
    const key = globalApiLimiter.deriveEphemeralKey(getEphemeralNetworkHint(req), 'global_api');
    const rate = globalApiLimiter.consume(key);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please slow down briefly.',
        retryAfterSec: rate.retryAfterSec,
      });
      return;
    }
    next();
  });

  app.get('/api/health', async (_req, res) => {
    if (!isPostgresConfigured) {
      res.json({ ok: true, phase: 9, status: 'in_memory_fallback', dbConnected: false });
      return;
    }
    try {
      await pool.query('SELECT 1');
      res.json({ ok: true, phase: 9, status: 'production_ready', dbConnected: true });
    } catch {
      res.status(503).json({ ok: false, phase: 9, status: 'degraded', dbConnected: false });
    }
  });

  app.get('/api/security/posture', (_req, res) => {
    res.json({
      phase: 9,
      productionReady: true,
      turnstileEnabled: isTurnstileEnabled(),
      botProtectionMode: isTurnstileEnabled() ? 'turnstile_enforced' : 'rate_limit_fallback',
      permissionsPolicy: 'geolocation=(), camera=(), microphone=()',
      exifStripping: true,
      ipPersistence: false,
      rateLimitingActive: true,
      aiModerationProvider: getModerationProvider().name,
    });
  });

  // --- Phase 2 & 3 Anonymous Identity Endpoints ---

  app.get('/api/identity/stats', async (_req, res) => {
    try {
      const stats = await identityStore.getAggregateStats();
      res.json(stats);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to fetch identity stats.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/identity/me', async (req, res) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'No active anonymous session.' });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (!auth) {
        res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
        return;
      }
      res.json({ authenticated: true, identity: auth.identity });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Session verification failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/identity/temporary', async (req, res) => {
    try {
      if (!(await verifyOptionalBotGate(req, res))) return;
      const netKey = createLimiter.deriveEphemeralKey(getEphemeralNetworkHint(req), 'create_temp');
      const rate = createLimiter.consume(netKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many identity requests. Please wait before creating another session.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const created = await identityStore.createTemporaryIdentity();
      res.status(201).json(created);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create temporary session.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/identity/persistent', async (req, res) => {
    try {
      if (!(await verifyOptionalBotGate(req, res))) return;
      const netKey = createLimiter.deriveEphemeralKey(getEphemeralNetworkHint(req), 'create_persistent');
      const rate = createLimiter.consume(netKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many identity requests. Please wait before creating another persistent identity.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const created = await identityStore.createPersistentIdentity();
      res.status(201).json(created);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create persistent identity.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/identity/recover', async (req, res) => {
    try {
      if (!(await verifyOptionalBotGate(req, res))) return;
      const body = req.body as Record<string, unknown> | undefined;
      const pseudonym = typeof body?.pseudonym === 'string' ? body.pseudonym.trim() : '';
      const recoverySecret = typeof body?.recoverySecret === 'string' ? body.recoverySecret.trim() : '';

      if (
        pseudonym.length < 3 ||
        pseudonym.length > 64 ||
        recoverySecret.length < 16 ||
        recoverySecret.length > 128
      ) {
        res.status(400).json({ error: 'Valid pseudonym and recovery secret are required.' });
        return;
      }

      const netKey = recoverByNetworkLimiter.deriveEphemeralKey(getEphemeralNetworkHint(req), 'recover_net');
      const netCheck = recoverByNetworkLimiter.check(netKey);
      if (!netCheck.allowed) {
        res.setHeader('Retry-After', String(netCheck.retryAfterSec));
        res.status(429).json({
          error: 'Rate limit exceeded for recovery attempts. Please try again later.',
          retryAfterSec: netCheck.retryAfterSec,
        });
        return;
      }

      const pseudoKey = recoverByPseudonymLimiter.deriveEphemeralKey(pseudonym.toLowerCase(), 'recover_pseudo');
      const pseudoCheck = recoverByPseudonymLimiter.check(pseudoKey);
      if (!pseudoCheck.allowed) {
        res.setHeader('Retry-After', String(pseudoCheck.retryAfterSec));
        res.status(429).json({
          error: 'Too many failed recovery attempts for this pseudonym. Please wait before retrying.',
          retryAfterSec: pseudoCheck.retryAfterSec,
        });
        return;
      }

      const recovered = await identityStore.recoverPersistentIdentity(pseudonym, recoverySecret);
      if (!recovered) {
        recoverByNetworkLimiter.consume(netKey);
        recoverByPseudonymLimiter.consume(pseudoKey);
        res.status(401).json({ error: 'Invalid pseudonym or recovery secret.' });
        return;
      }

      recoverByPseudonymLimiter.reset(pseudoKey);
      res.json(recovered);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Recovery failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/identity/rotate-recovery', async (req, res) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (!auth) {
        res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
        return;
      }
      if (auth.identity.mode !== 'persistent') {
        res.status(403).json({ error: 'Recovery secrets are only available for Persistent Anonymous identities.' });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const currentRecoverySecret =
        typeof body?.currentRecoverySecret === 'string' ? body.currentRecoverySecret.trim() : '';
      const revokeOtherSessions = body?.revokeOtherSessions === true;

      if (currentRecoverySecret.length < 16 || currentRecoverySecret.length > 128) {
        res.status(400).json({ error: 'Current recovery secret is required.' });
        return;
      }

      const rotateKey = rotateLimiter.deriveEphemeralKey(auth.identity.id, 'rotate');
      const rate = rotateLimiter.consume(rotateKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many rotation attempts. Please wait before trying again.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const rotated = await identityStore.rotateRecoverySecret(
        auth.identity.id,
        auth.session.id,
        currentRecoverySecret,
        revokeOtherSessions
      );

      if ('error' in rotated) {
        res.status(401).json({ error: 'Current recovery secret could not be verified.' });
        return;
      }

      rotateLimiter.reset(rotateKey);
      res.json({ recoverySecret: rotated.recoverySecret });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Secret rotation failed.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/identity/telegram', async (req, res) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (!auth) {
        res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
        return;
      }

      const rateKey = telegramLimiter.deriveEphemeralKey(auth.identity.id, 'telegram_link');
      const rate = telegramLimiter.consume(rateKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many Telegram update attempts. Please wait before trying again.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const parsed = normalizeTelegramUsername(body?.telegramUsername);
      if (!parsed.valid) {
        res.status(400).json({
          error: 'Invalid Telegram username. Use 5 to 32 letters, numbers, or underscores.',
        });
        return;
      }

      const updated = await identityStore.updateTelegramUsername(auth.identity.id, parsed.value);
      if (!updated) {
        res.status(404).json({ error: 'Identity not found.' });
        return;
      }

      res.json({
        identity: {
          ...auth.identity,
          telegramUsername: updated.telegramUsername,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update Telegram link.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/users/:pseudonym', async (req, res) => {
    try {
      const rawPseudonym = typeof req.params.pseudonym === 'string' ? req.params.pseudonym.trim() : '';
      if (rawPseudonym.length < 2 || rawPseudonym.length > 64) {
        res.status(400).json({ error: 'Invalid pseudonym.' });
        return;
      }
      const profile = await getPublicProfileByPseudonym(rawPseudonym);
      if (!profile) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }
      res.json({ profile });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load user profile.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/identity/logout', async (req, res) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(200).json({ ok: true });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (auth) {
        await identityStore.revokeSession(auth.session.id);
      }
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Logout failed.';
      res.status(500).json({ error: message });
    }
  });

  // --- Phase 4 Social Publishing, Feed, Streaming, Comments & Reporting ---

  app.get('/api/discovery/analytics', async (_req, res) => {
    try {
      const analytics = await getDiscoveryAnalytics();
      res.json({ analytics });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load discovery analytics.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/categories/counts', async (_req, res) => {
    try {
      const counts = await getCategoryPostCounts();
      res.json({ counts });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load category counts.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/posts', async (req, res) => {
    try {
      const mediaType =
        req.query.mediaType === 'video' || req.query.mediaType === 'photo'
          ? req.query.mediaType
          : undefined;
      const categorySlug =
        typeof req.query.category === 'string' && req.query.category.trim()
          ? req.query.category.trim()
          : undefined;
      const governorateSlug =
        typeof req.query.governorate === 'string' && req.query.governorate.trim()
          ? req.query.governorate.trim()
          : undefined;
      const tag =
        typeof req.query.tag === 'string' && req.query.tag.trim()
          ? req.query.tag.trim()
          : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
      const date =
        req.query.date === 'today' || req.query.date === 'week' ? req.query.date : 'any';
      const sort =
        req.query.sort === 'trending' ||
        req.query.sort === 'views' ||
        req.query.sort === 'discussed'
          ? req.query.sort
          : 'latest';
      const limit = Number(req.query.limit) || 24;
      const offset = Number(req.query.offset) || 0;

      const items = await listPublicPosts({
        mediaType,
        categorySlug,
        governorateSlug,
        tag,
        q,
        date,
        sort,
        limit,
        offset,
      });

      res.json({ posts: items });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load posts.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/posts/:id', async (req, res) => {
    try {
      const postId = req.params.id;
      if (!UUID_REGEX.test(postId)) {
        res.status(400).json({ error: 'Invalid publication identifier.' });
        return;
      }
      const detail = await getPublicPostDetail(postId);
      if (!detail) {
        res.status(404).json({ error: 'Publication not found.' });
        return;
      }
      res.json(detail);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load publication.';
      res.status(500).json({ error: message });
    }
  });

  app.post(
    '/api/posts',
    (req, res, next) => {
      upload.fields([
        { name: 'media', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 },
      ])(req, res, (err) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'Uploaded file exceeds the 50 MB limit.' });
            return;
          }
          res.status(400).json({ error: 'Invalid upload payload.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      let storedKeysToCleanup: string[] = [];
      try {
        const token = extractBearerToken(req);
        if (!token) {
          res.status(401).json({ error: 'Start an anonymous session before publishing.' });
          return;
        }
        const auth = await identityStore.authenticateBearer(token);
        if (!auth) {
          res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
          return;
        }
        if (!(await verifyOptionalBotGate(req, res))) return;

        const rateKey = publishLimiter.deriveEphemeralKey(auth.identity.id, 'publish');
        const rate = publishLimiter.consume(rateKey);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(rate.retryAfterSec));
          res.status(429).json({
            error: 'Publishing rate limit reached. Please wait before posting again.',
            retryAfterSec: rate.retryAfterSec,
          });
          return;
        }

        const body = req.body as Record<string, unknown>;
        const mediaType = body.mediaType === 'video' || body.mediaType === 'photo' ? body.mediaType : null;
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const description = typeof body.description === 'string' ? body.description.trim() : '';
        const categorySlug = typeof body.categorySlug === 'string' ? body.categorySlug.trim() : '';
        const governorateSlug =
          typeof body.governorateSlug === 'string' && body.governorateSlug.trim().length > 0
            ? body.governorateSlug.trim()
            : null;
        const rawTags = typeof body.tags === 'string' ? body.tags : '';
        const durationSecRaw = Number(body.durationSec);
        const durationSec =
          Number.isFinite(durationSecRaw) && durationSecRaw > 0 && durationSecRaw <= 3600
            ? Math.round(durationSecRaw)
            : null;

        if (!mediaType) {
          res.status(400).json({ error: 'Media type must be video or photo.' });
          return;
        }
        if (title.length < 3 || title.length > 140) {
          res.status(400).json({ error: 'Title must be between 3 and 140 characters.' });
          return;
        }
        if (description.length > 2000) {
          res.status(400).json({ error: 'Description cannot exceed 2000 characters.' });
          return;
        }
        if (!categorySlug) {
          res.status(400).json({ error: 'A valid category is required.' });
          return;
        }

        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const mediaFile = files?.media?.[0];
        if (!mediaFile || !mediaFile.buffer || mediaFile.buffer.length === 0) {
          res.status(400).json({ error: 'Please attach a valid video or photo file.' });
          return;
        }

        const posterFile = files?.thumbnail?.[0] ?? null;

        let stored: {
          storageKey: string;
          thumbnailKey: string | null;
          mimeType: string;
          fileSizeBytes: number;
        };

        try {
          if (mediaType === 'photo') {
            stored = await storeStrippedPhoto(mediaFile.buffer);
          } else {
            stored = await storeValidatedVideo(mediaFile.buffer, posterFile?.buffer ?? null);
          }
        } catch (mediaErr: unknown) {
          const msg = mediaErr instanceof Error ? mediaErr.message : 'Media validation failed.';
          res.status(400).json({ error: msg });
          return;
        }

        storedKeysToCleanup = [stored.storageKey, ...(stored.thumbnailKey ? [stored.thumbnailKey] : [])];

        const tags = rawTags
          .split(/[\s,]+/)
          .map((t) => t.trim())
          .filter(Boolean);

        // Phase 7: Inspect text + sanitized WebP image/thumbnail via replaceable Gemini moderation provider
        const modImageBuffer = readMediaBufferForModeration(
          stored.thumbnailKey ?? (mediaType === 'photo' ? stored.storageKey : null)
        );
        const verdict = await moderateContent({
          targetType: 'post',
          title,
          text: description,
          tags,
          categorySlug,
          mediaType,
          imageBuffer: modImageBuffer,
          imageMimeType: modImageBuffer ? 'image/webp' : null,
        });

        const created = await publishPostWithModeration({
          identityId: auth.identity.id,
          categorySlug,
          governorateSlug,
          mediaType,
          title,
          description,
          storageKey: stored.storageKey,
          thumbnailKey: stored.thumbnailKey,
          mimeType: stored.mimeType,
          fileSizeBytes: stored.fileSizeBytes,
          durationSec,
          tags,
          moderation: verdict,
        });

        storedKeysToCleanup = [];
        res.status(201).json({
          postId: created.postId,
          moderation: {
            outcome: verdict.outcome,
            rationale: verdict.rationale,
            categories: verdict.categories,
            languageDetected: verdict.languageDetected,
            provider: verdict.provider,
          },
        });
      } catch (error: unknown) {
        for (const key of storedKeysToCleanup) {
          try {
            const p = resolveStoragePath(key);
            if (fs.existsSync(p)) fs.unlinkSync(p);
          } catch {
            // Best-effort cleanup
          }
        }
        if (error instanceof ModerationServiceError) {
          res.status(error.statusCode).json({ error: error.message, code: error.code });
          return;
        }
        const message = error instanceof Error ? error.message : 'Failed to publish post.';
        const status =
          message === 'Invalid or inactive category.' || message === 'Invalid governorate.' ? 400 : 500;
        res.status(status).json({ error: message });
      }
    }
  );

  app.post('/api/posts/:id/view', async (req, res) => {
    try {
      const postId = req.params.id;
      if (!UUID_REGEX.test(postId)) {
        res.status(400).json({ error: 'Invalid publication identifier.' });
        return;
      }

      const token = extractBearerToken(req);
      let viewerBasis: string;
      if (token) {
        const auth = await identityStore.authenticateBearer(token);
        viewerBasis = auth ? `session:${auth.session.id}` : `net:${getEphemeralNetworkHint(req)}`;
      } else {
        viewerBasis = `net:${getEphemeralNetworkHint(req)}`;
      }

      const dayKey = new Date().toISOString().slice(0, 10);
      const viewerSessionDigest = crypto
        .createHash('sha256')
        .update(`${dayKey}:${viewerBasis}`)
        .digest('hex');

      const result = await incrementPostView(postId, viewerSessionDigest);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to record view.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/posts/:id/comments', async (req, res) => {
    try {
      const postId = req.params.id;
      if (!UUID_REGEX.test(postId)) {
        res.status(400).json({ error: 'Invalid publication identifier.' });
        return;
      }

      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Start an anonymous session before commenting.' });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (!auth) {
        res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
        return;
      }
      if (!(await verifyOptionalBotGate(req, res))) return;

      const rateKey = commentLimiter.deriveEphemeralKey(auth.identity.id, 'comment');
      const rate = commentLimiter.consume(rateKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Comment rate limit reached. Please wait briefly.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const commentBody = typeof body?.body === 'string' ? body.body.trim() : '';
      const parentCommentId =
        typeof body?.parentCommentId === 'string' && UUID_REGEX.test(body.parentCommentId)
          ? body.parentCommentId
          : null;

      if (commentBody.length < 1 || commentBody.length > 1000) {
        res.status(400).json({ error: 'Comment must be between 1 and 1000 characters.' });
        return;
      }

      const available = await isPublicPostAvailable(postId);
      if (!available) {
        res.status(404).json({ error: 'Post not found or unavailable.' });
        return;
      }

      const verdict = await moderateContent({
        targetType: 'comment',
        text: commentBody,
      });

      const created = await createComment({
        postId,
        identityId: auth.identity.id,
        parentCommentId,
        body: commentBody,
        moderation: verdict,
      });

      res.status(201).json({
        itemId: created.commentId,
        comment:
          verdict.outcome === 'SAFE'
            ? {
                id: created.commentId,
                postId,
                parentCommentId,
                pseudonym: auth.identity.pseudonym,
                body: commentBody,
                createdAt: new Date().toISOString(),
                replies: [],
              }
            : null,
        moderation: {
          outcome: verdict.outcome,
          rationale: verdict.rationale,
          categories: verdict.categories,
          languageDetected: verdict.languageDetected,
          provider: verdict.provider,
        },
      });
    } catch (error: unknown) {
      if (error instanceof ModerationServiceError) {
        res.status(error.statusCode).json({ error: error.message, code: error.code });
        return;
      }
      const message = error instanceof Error ? error.message : 'Failed to post comment.';
      const status = message === 'Post not found or unavailable.' ? 404 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/posts/:id/report', async (req, res) => {
    try {
      const postId = req.params.id;
      if (!UUID_REGEX.test(postId)) {
        res.status(400).json({ error: 'Invalid publication identifier.' });
        return;
      }

      const token = extractBearerToken(req);
      let reporterIdentityId: string | null = null;
      if (token) {
        const auth = await identityStore.authenticateBearer(token);
        if (auth) reporterIdentityId = auth.identity.id;
      }
      if (!(await verifyOptionalBotGate(req, res))) return;

      const rateKey = reportLimiter.deriveEphemeralKey(
        reporterIdentityId ?? getEphemeralNetworkHint(req),
        'report'
      );
      const rate = reportLimiter.consume(rateKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many reports submitted. Please wait before submitting another.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
      const details = typeof body?.details === 'string' ? body.details.trim().slice(0, 500) : '';

      if (reason.length < 3 || reason.length > 100) {
        res.status(400).json({ error: 'Please select a valid report reason.' });
        return;
      }

      const result = await createReport({
        targetType: 'post',
        targetId: postId,
        reporterIdentityId,
        reason,
        details,
      });

      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to submit report.';
      res.status(500).json({ error: message });
    }
  });

  // Short-lived signed media delivery with HTTP 206 Range streaming for adaptive video playback
  app.get('/api/media/:mediaId', async (req, res) => {
    try {
      const mediaId = req.params.mediaId;
      const kind = req.query.kind === 'thumb' ? 'thumb' : 'asset';
      const exp = typeof req.query.exp === 'string' ? req.query.exp : '';
      const sig = typeof req.query.sig === 'string' ? req.query.sig : '';

      if (!UUID_REGEX.test(mediaId) || !exp || !sig) {
        res.status(403).json({ error: 'Invalid media signature.' });
        return;
      }

      if (!verifyMediaSignature(mediaId, kind, exp, sig)) {
        res.status(403).json({ error: 'Media link expired or invalid.' });
        return;
      }

      const record = await getMediaRecordForDelivery(mediaId);
      if (!record) {
        res.status(404).json({ error: 'Media not found.' });
        return;
      }

      const targetKey = kind === 'thumb' ? record.thumbnailKey : record.storageKey;
      if (!targetKey) {
        res.status(404).json({ error: 'Thumbnail unavailable.' });
        return;
      }

      const filePath = resolveStoragePath(targetKey);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Media file missing.' });
        return;
      }

      const stat = fs.statSync(filePath);
      const fileSize = stat.size;
      const contentType = kind === 'thumb' ? 'image/webp' : record.mimeType;

      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'private, max-age=300');

      const rangeHeader = req.headers.range;
      if (rangeHeader && rangeHeader.startsWith('bytes=')) {
        const parts = rangeHeader.replace('bytes=', '').split('-');
        const start = Number.parseInt(parts[0], 10);
        const requestedEnd = parts[1] ? Number.parseInt(parts[1], 10) : Math.min(start + 1024 * 1024 - 1, fileSize - 1);
        if (!Number.isFinite(start) || start < 0 || start >= fileSize) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }
        const end = Math.min(Number.isFinite(requestedEnd) ? requestedEnd : fileSize - 1, fileSize - 1);
        const chunkSize = end - start + 1;

        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', String(chunkSize));
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }

      res.setHeader('Content-Length', String(fileSize));
      fs.createReadStream(filePath).pipe(res);
    } catch (error: unknown) {
      console.error('Media delivery failed:', error);
      res.status(500).json({ error: 'Failed to deliver media.' });
    }
  });

  // --- Phase 5 Tunisia Pulse Map & Voluntary Regional Participation ---

  const ALLOWED_AGE_GROUPS = new Set(['18-24', '25-34', '35-44', '45+']);

  app.get('/api/map/overview', async (req, res) => {
    try {
      const overview = await getRegionalPulseOverview();
      let currentPreferenceSlug: string | null = null;
      let currentAgeGroup: string | null = null;

      const bearer = extractBearerToken(req);
      if (bearer) {
        const auth = await identityStore.authenticateBearer(bearer);
        if (auth) {
          const digest = deriveParticipationDigest('identity', auth.identity.id);
          const pref = await getParticipationPreferenceByDigest(digest);
          currentPreferenceSlug = pref?.governorateSlug ?? null;
          currentAgeGroup = pref?.ageGroup ?? null;
        }
      } else {
        const rawPresence = req.headers['x-tgz-presence-token'];
        if (typeof rawPresence === 'string') {
          const tokenId = verifySignedPresenceToken(rawPresence);
          if (tokenId) {
            const digest = deriveParticipationDigest('guest', tokenId);
            const pref = await getParticipationPreferenceByDigest(digest);
            currentPreferenceSlug = pref?.governorateSlug ?? null;
            currentAgeGroup = pref?.ageGroup ?? null;
          }
        }
      }

      res.json({ overview, currentPreferenceSlug, currentAgeGroup });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load regional map overview.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/map/presence', async (req, res) => {
    try {
      if (!(await verifyOptionalBotGate(req, res))) return;
      const body = req.body as Record<string, unknown> | undefined;
      const governorateSlug =
        typeof body?.governorateSlug === 'string' ? body.governorateSlug.trim().toLowerCase() : '';
      const rawAgeGroup = body?.ageGroup;
      let ageGroup: '18-24' | '25-34' | '35-44' | '45+' | null = null;

      if (rawAgeGroup !== undefined && rawAgeGroup !== null && rawAgeGroup !== '') {
        if (typeof rawAgeGroup !== 'string' || !ALLOWED_AGE_GROUPS.has(rawAgeGroup)) {
          res.status(400).json({ error: 'Invalid age group selection.' });
          return;
        }
        ageGroup = rawAgeGroup as '18-24' | '25-34' | '35-44' | '45+';
      }

      if (!/^[a-z-]{3,32}$/.test(governorateSlug)) {
        res.status(400).json({ error: 'Please select a valid Tunisian governorate.' });
        return;
      }

      const bearer = extractBearerToken(req);
      let sessionDigest: string;
      let issuedPresenceToken: string | null = null;
      let rateScopeKey: string;

      if (bearer) {
        const auth = await identityStore.authenticateBearer(bearer);
        if (!auth) {
          res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
          return;
        }
        sessionDigest = deriveParticipationDigest('identity', auth.identity.id);
        rateScopeKey = participationLimiter.deriveEphemeralKey(auth.identity.id, 'map_presence');
      } else {
        const rawPresence = req.headers['x-tgz-presence-token'];
        const existingId = typeof rawPresence === 'string' ? verifySignedPresenceToken(rawPresence) : null;
        if (existingId) {
          sessionDigest = deriveParticipationDigest('guest', existingId);
          rateScopeKey = participationLimiter.deriveEphemeralKey(existingId, 'map_presence');
        } else {
          const fresh = createSignedPresenceToken();
          sessionDigest = deriveParticipationDigest('guest', fresh.tokenId);
          issuedPresenceToken = fresh.token;
          rateScopeKey = participationLimiter.deriveEphemeralKey(getEphemeralNetworkHint(req), 'map_presence_new');
        }
      }

      const rate = participationLimiter.consume(rateScopeKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many regional updates. Please wait briefly before updating your selection.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const result = await recordAnonymousParticipation(governorateSlug, sessionDigest, ageGroup);
      res.status(200).json({
        ok: true,
        governorateSlug: result.governorateSlug,
        ageGroup: result.ageGroup,
        batched: true,
        ...(issuedPresenceToken ? { presenceToken: issuedPresenceToken } : {}),
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to record participation.';
      const status = message === 'Governorate not found.' ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.delete('/api/map/presence', async (req, res) => {
    try {
      const bearer = extractBearerToken(req);
      let sessionDigest: string | null = null;

      if (bearer) {
        const auth = await identityStore.authenticateBearer(bearer);
        if (auth) {
          sessionDigest = deriveParticipationDigest('identity', auth.identity.id);
        }
      } else {
        const rawPresence = req.headers['x-tgz-presence-token'];
        const tokenId = typeof rawPresence === 'string' ? verifySignedPresenceToken(rawPresence) : null;
        if (tokenId) {
          sessionDigest = deriveParticipationDigest('guest', tokenId);
        }
      }

      if (!sessionDigest) {
        res.json({ cleared: false });
        return;
      }

      const result = await clearAnonymousParticipation(sessionDigest);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to clear participation preference.';
      res.status(500).json({ error: message });
    }
  });

  // --- Phase 7 AI Moderation Transparency & Author Appeals ---

  app.get('/api/moderation/policy', async (_req, res) => {
    try {
      const stats = await getPublicModerationStats();
      res.json({
        provider: getModerationProvider().name,
        geminiConfigured: Boolean(process.env['GEMINI_API_KEY']?.trim()),
        stats,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load moderation stats.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/moderation/my-items', async (req, res) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Active anonymous session required.' });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (!auth) {
        res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
        return;
      }

      const items = await listAnonymousAuthorFlaggedItems(auth.identity.id);
      res.json({ items });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load flagged items.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/moderation/appeals', async (req, res) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Active anonymous session required.' });
        return;
      }
      const auth = await identityStore.authenticateBearer(token);
      if (!auth) {
        res.status(401).json({ error: 'Anonymous session is invalid or expired.' });
        return;
      }

      const rateKey = appealLimiter.deriveEphemeralKey(auth.identity.id, 'appeal');
      const rate = appealLimiter.consume(rateKey);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Too many appeal requests. Please wait before submitting another.',
          retryAfterSec: rate.retryAfterSec,
        });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const targetType =
        body?.targetType === 'post' || body?.targetType === 'comment' ? body.targetType : null;
      const targetId = typeof body?.targetId === 'string' ? body.targetId.trim() : '';
      const appealText = typeof body?.appealText === 'string' ? body.appealText.trim() : '';

      if (!targetType || !UUID_REGEX.test(targetId)) {
        res.status(400).json({ error: 'Valid targetType and targetId are required.' });
        return;
      }
      if (appealText.length < 10 || appealText.length > 600) {
        res.status(400).json({ error: 'Appeal explanation must be between 10 and 600 characters.' });
        return;
      }

      const result = await submitAnonymousAppeal({
        identityId: auth.identity.id,
        targetType,
        targetId,
        appealText,
      });

      res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to submit appeal.';
      const status =
        message === 'Item not found for this anonymous identity.'
          ? 404
          : message === 'This item is not eligible for an appeal.' ||
            message === 'An appeal has already been submitted for this item.'
          ? 400
          : 500;
      res.status(status).json({ error: message });
    }
  });

  // --- Protected Super Admin Console (Phase 8 & 9 Hardened) ---

  app.use('/api/admin', (req, res, next) => {
    const key = adminLimiter.deriveEphemeralKey(getEphemeralNetworkHint(req), 'admin_api');
    const rate = adminLimiter.consume(key);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many administrative requests. Please pause briefly.',
        retryAfterSec: rate.retryAfterSec,
      });
      return;
    }
    next();
  });

  async function resolveVerifiedAdmin(req: AuthRequest, res: Response) {
    const uid = req.user?.uid;
    const email = req.user?.email ?? '';
    const emailVerified = req.user?.email_verified === true;
    if (!uid || !email || !emailVerified) {
      res.status(401).json({ error: 'Verified Firebase administrator account required.' });
      return null;
    }
    const admin = await authorizeAdminUser(uid, email);
    if (!admin) {
      res.status(403).json({ error: 'Administrator access denied.' });
      return null;
    }
    return admin;
  }

  app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const overview = await getExpandedAdminOverview();
      res.json({
        admin: { email: admin.email, role: admin.role },
        overview,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load admin overview.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/queue', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const filter =
        req.query.filter === 'appeals' || req.query.filter === 'all' ? req.query.filter : 'pending';
      const items = await listModerationQueueForAdmin(filter);
      res.json({ items });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load moderation queue.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/queue/:queueId/resolve', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const queueId = req.params.queueId;
      if (!UUID_REGEX.test(queueId)) {
        res.status(400).json({ error: 'Invalid queue entry identifier.' });
        return;
      }
      const body = req.body as Record<string, unknown> | undefined;
      const decision =
        body?.decision === 'approve_safe' ||
        body?.decision === 'hold_review' ||
        body?.decision === 'restrict_critical' ||
        body?.decision === 'remove'
          ? body.decision
          : null;
      const notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 500) : '';
      if (!decision) {
        res.status(400).json({ error: 'Valid moderation decision is required.' });
        return;
      }

      const result = await resolveModerationQueueItem({
        adminUserId: admin.id,
        queueId,
        decision,
        notes,
      });
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to resolve moderation item.';
      const status = message === 'Moderation queue entry not found.' ? 404 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/admin/reports', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const statusFilter = req.query.status === 'all' ? 'all' : 'open';
      const items = await listReportsForAdmin(statusFilter);
      res.json({ reports: items });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load reports.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/reports/:reportId/resolve', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const reportId = req.params.reportId;
      if (!UUID_REGEX.test(reportId)) {
        res.status(400).json({ error: 'Invalid report identifier.' });
        return;
      }
      const body = req.body as Record<string, unknown> | undefined;
      const action =
        body?.action === 'dismiss' ||
        body?.action === 'hold_review' ||
        body?.action === 'remove_content'
          ? body.action
          : null;
      const notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 500) : '';
      if (!action) {
        res.status(400).json({ error: 'Valid report action is required.' });
        return;
      }

      const result = await resolveUserReport({
        adminUserId: admin.id,
        reportId,
        action,
        notes,
      });
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to resolve report.';
      const status = message === 'Report not found.' ? 404 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/admin/audit-log', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const logs = await listAdminAuditLog(40);
      res.json({ logs });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load admin audit log.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/media/:mediaId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const admin = await resolveVerifiedAdmin(req, res);
      if (!admin) return;
      const mediaId = req.params.mediaId;
      if (!UUID_REGEX.test(mediaId)) {
        res.status(400).json({ error: 'Invalid media identifier.' });
        return;
      }
      const record = await getAdminMediaRecord(mediaId);
      if (!record) {
        res.status(404).json({ error: 'Media not found.' });
        return;
      }
      const kind = req.query.kind === 'thumb' && record.thumbnailKey ? 'thumb' : 'asset';
      const key = kind === 'thumb' ? record.thumbnailKey : record.storageKey;
      if (!key) {
        res.status(404).json({ error: 'Media asset missing.' });
        return;
      }
      const filePath = resolveStoragePath(key);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Media file missing.' });
        return;
      }
      res.setHeader('Content-Type', kind === 'thumb' ? 'image/webp' : record.mimeType);
      fs.createReadStream(filePath).pipe(res);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load admin media preview.';
      res.status(500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const maintenanceTimer = startMaintenanceLoop();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`TGZ server listening on http://0.0.0.0:${PORT}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down TGZ gracefully...`);
    clearInterval(maintenanceTimer);
    server.close(() => {
      if (isPostgresConfigured) {
        pool
          .end()
          .catch(() => undefined)
          .finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start TGZ server:', err);
  process.exit(1);
});
