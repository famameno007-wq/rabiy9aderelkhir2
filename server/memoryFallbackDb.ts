import crypto from 'node:crypto';
import fs from 'node:fs';
import { CATEGORIES, GOVERNORATES } from '../src/data/governorates.ts';
import {
  createSignedSessionToken,
  digestSessionToken,
  generateRandomPseudonym,
  generateRecoverySecret,
  hashRecoverySecret,
  verifyRecoverySecret,
  verifySignedSessionToken,
} from './identityCrypto.ts';
import { resolveStoragePath, signMediaUrl } from './mediaStorage.ts';
import type { ModerationVerdict } from './moderationProvider.ts';
import type {
  ActiveIdentityView,
  AdminAuditLogEntry,
  AdminQueueItemView,
  AdminReportItemView,
  AgeGroup,
  AgeGroupBreakdownItem,
  AuthorFlaggedItem,
  DiscoveryAnalyticsData,
  ExpandedAdminOverview,
  IdentityMode,
  PublicCommentNode,
  PublicModerationStats,
  PublicPostSummary,
  PublicUserProfile,
  RegionalGovernorateStats,
  RegionalPulseOverviewData,
} from '../src/types/tgz.ts';

interface MemIdentity {
  id: string;
  pseudonym: string;
  mode: IdentityMode;
  recoverySecretHash: string | null;
  telegramUsername: string | null;
  createdAt: Date;
  lastActiveAt: Date;
}

interface MemSession {
  id: string;
  identityId: string;
  mode: IdentityMode;
  tokenDigest: string;
  createdAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
}

interface MemPost {
  id: string;
  identityId: string;
  categorySlug: string;
  governorateSlug: string | null;
  mediaType: 'video' | 'photo';
  title: string;
  description: string;
  moderationStatus: 'pending' | 'safe' | 'review' | 'critical' | 'removed';
  viewCount: number;
  commentCount: number;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

interface MemMedia {
  id: string;
  postId: string;
  mediaType: 'video' | 'photo';
  storageKey: string;
  thumbnailKey: string | null;
  mimeType: string;
  fileSizeBytes: number;
  durationSec: number | null;
  exifStripped: boolean;
  processingStatus: string;
  createdAt: Date;
}

interface MemComment {
  id: string;
  postId: string;
  identityId: string;
  parentCommentId: string | null;
  body: string;
  moderationStatus: 'pending' | 'safe' | 'review' | 'critical' | 'removed';
  createdAt: Date;
}

interface MemParticipation {
  id: string;
  governorateSlug: string;
  sessionDigest: string;
  ageGroup: AgeGroup | null;
  participatedAt: Date;
  updatedAt: Date;
}

interface MemReport {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  reporterIdentityId: string | null;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt: Date;
}

interface MemModerationEvent {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  provider: string;
  outcome: 'SAFE' | 'REVIEW' | 'CRITICAL';
  rationale: string;
  createdAt: Date;
}

interface MemModerationQueueItem {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  status: 'pending' | 'approved' | 'rejected';
  severity: 'review' | 'critical';
  reason: string;
  appealText: string | null;
  appealStatus: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
}

interface MemAdminUser {
  id: number;
  uid: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: Date;
}

interface MemAdminAction {
  id: string;
  adminUserId: number;
  actionType: string;
  targetType: string;
  targetId: string;
  notes: string;
  createdAt: Date;
}

const TEMP_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const PERSISTENT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MIN_DISPLAY_THRESHOLD = 5;

const govBySlug = new Map(GOVERNORATES.map((g) => [g.slug, g]));
const catBySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));

const identities = new Map<string, MemIdentity>();
const sessions = new Map<string, MemSession>();
const posts = new Map<string, MemPost>();
const postMediaByPostId = new Map<string, MemMedia>();
const postMediaById = new Map<string, MemMedia>();
const postViewDigests = new Set<string>();
const comments = new Map<string, MemComment>();
const participationByDigest = new Map<string, MemParticipation>();
const reports = new Map<string, MemReport>();
const moderationEvents: MemModerationEvent[] = [];
const moderationQueue = new Map<string, MemModerationQueueItem>();
const adminUsersByUid = new Map<string, MemAdminUser>();
const adminUsersById = new Map<number, MemAdminUser>();
const adminActions: MemAdminAction[] = [];
let nextAdminId = 1;

function computeIntensityLevel(rawCount: number, threshold: number): 0 | 1 | 2 | 3 | 4 {
  if (rawCount <= 0) return 0;
  if (rawCount < threshold) return 1;
  if (rawCount < 20) return 2;
  if (rawCount < 50) return 3;
  return 4;
}

function allocateUniquePseudonym(): string {
  for (let attempt = 0; attempt < 16; attempt++) {
    const candidate = generateRandomPseudonym();
    const exists = Array.from(identities.values()).some(
      (i) => i.pseudonym.toLowerCase() === candidate.toLowerCase()
    );
    if (!exists) return candidate;
  }
  return `anon_${crypto.randomBytes(4).toString('hex')}`;
}

function toPublicPostSummary(p: MemPost): PublicPostSummary | null {
  const identity = identities.get(p.identityId);
  const cat = catBySlug.get(p.categorySlug);
  const media = postMediaByPostId.get(p.id);
  if (!identity || !cat || !media) return null;
  const gov = p.governorateSlug ? govBySlug.get(p.governorateSlug) ?? null : null;

  return {
    id: p.id,
    mediaType: p.mediaType,
    title: p.title,
    description: p.description,
    pseudonym: identity.pseudonym,
    category: {
      slug: cat.slug,
      nameEn: cat.name.en,
      nameFr: cat.name.fr,
      nameAr: cat.name.ar,
      nameTn: cat.name.tn,
    },
    governorate: gov
      ? {
          slug: gov.slug,
          nameEn: gov.name.en,
          nameFr: gov.name.fr,
          nameAr: gov.name.ar,
          nameTn: gov.name.tn,
        }
      : null,
    media: {
      id: media.id,
      mimeType: media.mimeType,
      fileSizeBytes: media.fileSizeBytes,
      durationSec: media.durationSec,
      exifStripped: media.exifStripped,
      processingStatus: media.processingStatus,
      mediaUrl: signMediaUrl(media.id, 'asset'),
      thumbnailUrl: media.thumbnailKey ? signMediaUrl(media.id, 'thumb') : null,
    },
    tags: [...p.tags],
    viewCount: p.viewCount,
    commentCount: p.commentCount,
    createdAt: p.createdAt.toISOString(),
  };
}

export const memIdentityStore = {
  async createTemporaryIdentity(): Promise<{ token: string; identity: ActiveIdentityView }> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + TEMP_SESSION_TTL_MS);
    const id = crypto.randomUUID();
    const pseudonym = allocateUniquePseudonym();
    const sessionId = crypto.randomUUID();
    const token = createSignedSessionToken(sessionId);
    const tokenDigest = digestSessionToken(token);

    identities.set(id, {
      id,
      pseudonym,
      mode: 'temporary',
      recoverySecretHash: null,
      telegramUsername: null,
      createdAt: now,
      lastActiveAt: now,
    });
    sessions.set(sessionId, {
      id: sessionId,
      identityId: id,
      mode: 'temporary',
      tokenDigest,
      createdAt: now,
      expiresAt,
      revokedAt: null,
    });

    return {
      token,
      identity: {
        id,
        pseudonym,
        mode: 'temporary',
        telegramUsername: null,
        createdAt: now.toISOString(),
        sessionExpiresAt: expiresAt.toISOString(),
      },
    };
  },

  async createPersistentIdentity(): Promise<{
    token: string;
    identity: ActiveIdentityView;
    recoverySecret: string;
  }> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + PERSISTENT_SESSION_TTL_MS);
    const id = crypto.randomUUID();
    const pseudonym = allocateUniquePseudonym();
    const recoverySecret = generateRecoverySecret();
    const recoverySecretHash = await hashRecoverySecret(recoverySecret);
    const sessionId = crypto.randomUUID();
    const token = createSignedSessionToken(sessionId);
    const tokenDigest = digestSessionToken(token);

    identities.set(id, {
      id,
      pseudonym,
      mode: 'persistent',
      recoverySecretHash,
      telegramUsername: null,
      createdAt: now,
      lastActiveAt: now,
    });
    sessions.set(sessionId, {
      id: sessionId,
      identityId: id,
      mode: 'persistent',
      tokenDigest,
      createdAt: now,
      expiresAt,
      revokedAt: null,
    });

    return {
      token,
      recoverySecret,
      identity: {
        id,
        pseudonym,
        mode: 'persistent',
        telegramUsername: null,
        createdAt: now.toISOString(),
        sessionExpiresAt: expiresAt.toISOString(),
      },
    };
  },

  async authenticateBearer(token: string): Promise<{
    session: { id: string; identityId: string; mode: IdentityMode };
    identity: ActiveIdentityView;
  } | null> {
    const sessionId = verifySignedSessionToken(token);
    if (!sessionId) return null;
    const sess = sessions.get(sessionId);
    const now = new Date();
    if (!sess || sess.revokedAt !== null || sess.expiresAt <= now) return null;

    const tokenDigest = digestSessionToken(token);
    const a = Buffer.from(sess.tokenDigest, 'hex');
    const b = Buffer.from(tokenDigest, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const ident = identities.get(sess.identityId);
    if (!ident) return null;

    return {
      session: { id: sess.id, identityId: sess.identityId, mode: sess.mode },
      identity: {
        id: ident.id,
        pseudonym: ident.pseudonym,
        mode: ident.mode,
        telegramUsername: ident.telegramUsername,
        createdAt: ident.createdAt.toISOString(),
        sessionExpiresAt: sess.expiresAt.toISOString(),
      },
    };
  },

  async recoverPersistentIdentity(
    pseudonymInput: string,
    recoverySecretInput: string
  ): Promise<{ token: string; identity: ActiveIdentityView } | null> {
    const target = pseudonymInput.trim().toLowerCase();
    const candidate = Array.from(identities.values()).find(
      (i) => i.mode === 'persistent' && i.pseudonym.toLowerCase() === target
    );

    if (!candidate || !candidate.recoverySecretHash) {
      await verifyRecoverySecret(
        recoverySecretInput,
        'scrypt$00000000000000000000000000000000$000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'
      );
      return null;
    }

    const valid = await verifyRecoverySecret(recoverySecretInput, candidate.recoverySecretHash);
    if (!valid) return null;

    const now = new Date();
    const expiresAt = new Date(now.getTime() + PERSISTENT_SESSION_TTL_MS);
    const sessionId = crypto.randomUUID();
    const token = createSignedSessionToken(sessionId);
    const tokenDigest = digestSessionToken(token);

    candidate.lastActiveAt = now;
    sessions.set(sessionId, {
      id: sessionId,
      identityId: candidate.id,
      mode: 'persistent',
      tokenDigest,
      createdAt: now,
      expiresAt,
      revokedAt: null,
    });

    return {
      token,
      identity: {
        id: candidate.id,
        pseudonym: candidate.pseudonym,
        mode: 'persistent',
        telegramUsername: candidate.telegramUsername,
        createdAt: candidate.createdAt.toISOString(),
        sessionExpiresAt: expiresAt.toISOString(),
      },
    };
  },

  async rotateRecoverySecret(
    identityId: string,
    currentSessionId: string,
    currentSecretInput: string,
    revokeOtherSessions: boolean
  ): Promise<{ recoverySecret: string } | { error: 'invalid_secret' | 'not_persistent' }> {
    const target = identities.get(identityId);
    if (!target || target.mode !== 'persistent' || !target.recoverySecretHash) {
      return { error: 'not_persistent' };
    }
    const valid = await verifyRecoverySecret(currentSecretInput, target.recoverySecretHash);
    if (!valid) return { error: 'invalid_secret' };

    const nextSecret = generateRecoverySecret();
    target.recoverySecretHash = await hashRecoverySecret(nextSecret);
    const now = new Date();
    target.lastActiveAt = now;

    if (revokeOtherSessions) {
      for (const s of sessions.values()) {
        if (s.identityId === identityId && s.id !== currentSessionId && s.revokedAt === null) {
          s.revokedAt = now;
        }
      }
    }

    return { recoverySecret: nextSecret };
  },

  async revokeSession(sessionId: string): Promise<boolean> {
    const s = sessions.get(sessionId);
    if (!s || s.revokedAt !== null) return false;
    s.revokedAt = new Date();
    return true;
  },

  async updateTelegramUsername(
    identityId: string,
    telegramUsername: string | null
  ): Promise<{ telegramUsername: string | null } | null> {
    const ident = identities.get(identityId);
    if (!ident) return null;
    ident.telegramUsername = telegramUsername;
    ident.lastActiveAt = new Date();
    return { telegramUsername: ident.telegramUsername };
  },

  async getAggregateStats() {
    const now = new Date();
    let temporaryIdentities = 0;
    let persistentIdentities = 0;
    for (const i of identities.values()) {
      if (i.mode === 'temporary') temporaryIdentities += 1;
      else persistentIdentities += 1;
    }
    let activeSessions = 0;
    for (const s of sessions.values()) {
      if (s.revokedAt === null && s.expiresAt > now) activeSessions += 1;
    }
    return {
      totalIdentities: identities.size,
      temporaryIdentities,
      persistentIdentities,
      activeSessions,
    };
  },
};

export function memRunMaintenanceSweep(): { purgedSessions: number; purgedMediaAssets: number } {
  const sessionCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let purgedSessions = 0;
  for (const [sid, s] of sessions.entries()) {
    if (
      s.expiresAt.getTime() < sessionCutoff ||
      (s.revokedAt && s.revokedAt.getTime() < sessionCutoff)
    ) {
      sessions.delete(sid);
      purgedSessions += 1;
    }
  }

  const mediaCutoff = Date.now() - 24 * 60 * 60 * 1000;
  let purgedMediaAssets = 0;
  for (const m of postMediaById.values()) {
    const p = posts.get(m.postId);
    if (
      p &&
      p.moderationStatus === 'removed' &&
      p.updatedAt.getTime() < mediaCutoff &&
      m.processingStatus === 'quarantined'
    ) {
      for (const key of [m.storageKey, m.thumbnailKey]) {
        if (!key) continue;
        try {
          const resolved = resolveStoragePath(key);
          if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
        } catch {
          // Best-effort cleanup
        }
      }
      m.processingStatus = 'purged';
      purgedMediaAssets += 1;
    }
  }
  return { purgedSessions, purgedMediaAssets };
}

const AGE_GROUPS: AgeGroup[] = ['18-24', '25-34', '35-44', '45+'];

function buildAgeBreakdown(counts: Map<AgeGroup, number>, threshold: number): AgeGroupBreakdownItem[] {
  return AGE_GROUPS.map((ageGroup) => {
    const raw = counts.get(ageGroup) ?? 0;
    const belowThreshold = raw > 0 && raw < threshold;
    return {
      ageGroup,
      count: belowThreshold ? null : raw,
      belowThreshold,
    };
  });
}

export async function memRecordAnonymousParticipation(
  governorateSlug: string,
  sessionDigest: string,
  ageGroup: AgeGroup | null = null
): Promise<{ governorateSlug: string; ageGroup: AgeGroup | null; recorded: boolean }> {
  const gov = govBySlug.get(governorateSlug);
  if (!gov) throw new Error('Governorate not found.');
  const now = new Date();
  const existing = participationByDigest.get(sessionDigest);
  if (existing) {
    existing.governorateSlug = gov.slug;
    existing.ageGroup = ageGroup;
    existing.updatedAt = now;
  } else {
    participationByDigest.set(sessionDigest, {
      id: crypto.randomUUID(),
      governorateSlug: gov.slug,
      sessionDigest,
      ageGroup,
      participatedAt: now,
      updatedAt: now,
    });
  }
  return { governorateSlug: gov.slug, ageGroup, recorded: true };
}

export async function memGetParticipationPreferenceByDigest(
  sessionDigest: string
): Promise<{ governorateSlug: string; ageGroup: AgeGroup | null } | null> {
  const found = participationByDigest.get(sessionDigest);
  if (!found) return null;
  return { governorateSlug: found.governorateSlug, ageGroup: found.ageGroup };
}

export async function memClearAnonymousParticipation(
  sessionDigest: string
): Promise<{ cleared: boolean }> {
  return { cleared: participationByDigest.delete(sessionDigest) };
}

export async function memGetRegionalPulseOverview(): Promise<RegionalPulseOverviewData> {
  const now = Date.now();
  const d24h = now - 24 * 60 * 60 * 1000;
  const d7d = now - 7 * 24 * 60 * 60 * 1000;
  const d30d = now - 30 * 24 * 60 * 60 * 1000;
  const d14d = now - 13 * 24 * 60 * 60 * 1000;

  let last24h = 0;
  let last7d = 0;
  let last30d = 0;
  const dailyMap = new Map<string, number>();
  const partByGov = new Map<string, { total: number; latestAt: number | null }>();
  const globalAgeCounts = new Map<AgeGroup, number>();
  const ageCountsByGov = new Map<string, Map<AgeGroup, number>>();

  for (const part of participationByDigest.values()) {
    const t = part.participatedAt.getTime();
    if (t >= d24h) last24h += 1;
    if (t >= d7d) last7d += 1;
    if (t >= d30d) last30d += 1;
    if (t >= d14d) {
      const key = part.participatedAt.toISOString().slice(0, 10);
      dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
    }
    const prev = partByGov.get(part.governorateSlug) ?? { total: 0, latestAt: null };
    prev.total += 1;
    const ut = part.updatedAt.getTime();
    if (prev.latestAt === null || ut > prev.latestAt) prev.latestAt = ut;
    partByGov.set(part.governorateSlug, prev);

    if (part.ageGroup) {
      globalAgeCounts.set(part.ageGroup, (globalAgeCounts.get(part.ageGroup) ?? 0) + 1);
      const govAgeMap = ageCountsByGov.get(part.governorateSlug) ?? new Map<AgeGroup, number>();
      govAgeMap.set(part.ageGroup, (govAgeMap.get(part.ageGroup) ?? 0) + 1);
      ageCountsByGov.set(part.governorateSlug, govAgeMap);
    }
  }

  const daily14d: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const key = new Date(now - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    daily14d.push({ date: key, count: dailyMap.get(key) ?? 0 });
  }

  const postsByGov = new Map<string, { total: number; latestAt: number | null }>();
  const catsByGov = new Map<string, Map<string, number>>();
  for (const p of posts.values()) {
    if (p.moderationStatus !== 'safe' || !p.governorateSlug) continue;
    const prev = postsByGov.get(p.governorateSlug) ?? { total: 0, latestAt: null };
    prev.total += 1;
    const ct = p.createdAt.getTime();
    if (prev.latestAt === null || ct > prev.latestAt) prev.latestAt = ct;
    postsByGov.set(p.governorateSlug, prev);

    const catCounts = catsByGov.get(p.governorateSlug) ?? new Map<string, number>();
    catCounts.set(p.categorySlug, (catCounts.get(p.categorySlug) ?? 0) + 1);
    catsByGov.set(p.governorateSlug, catCounts);
  }

  let totalRecordedParticipants = 0;
  let activeGovernoratesCount = 0;
  const macroMap = new Map<
    string,
    { rawParticipants: number; totalPosts: number; governorateCount: number }
  >();

  const enrichedGovs: RegionalGovernorateStats[] = GOVERNORATES.map((gov) => {
    const part = partByGov.get(gov.slug);
    const rawParticipants = part?.total ?? 0;
    const postInfo = postsByGov.get(gov.slug);
    const postCount = postInfo?.total ?? 0;

    totalRecordedParticipants += rawParticipants;
    if (rawParticipants > 0) activeGovernoratesCount += 1;

    const belowThreshold = rawParticipants > 0 && rawParticipants < MIN_DISPLAY_THRESHOLD;
    const latestMax = Math.max(part?.latestAt ?? 0, postInfo?.latestAt ?? 0);

    const macroEntry = macroMap.get(gov.region) ?? {
      rawParticipants: 0,
      totalPosts: 0,
      governorateCount: 0,
    };
    macroEntry.rawParticipants += rawParticipants;
    macroEntry.totalPosts += postCount;
    macroEntry.governorateCount += 1;
    macroMap.set(gov.region, macroEntry);

    const catMap = catsByGov.get(gov.slug);
    const popularCategories = catMap
      ? Array.from(catMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([slug, cnt]) => {
            const c = catBySlug.get(slug)!;
            return {
              slug,
              nameEn: c.name.en,
              nameFr: c.name.fr,
              nameAr: c.name.ar,
              nameTn: c.name.tn,
              count: cnt,
            };
          })
      : [];

    return {
      id: gov.id,
      slug: gov.slug,
      isoCode: gov.isoCode,
      region: gov.region,
      nameEn: gov.name.en,
      nameFr: gov.name.fr,
      nameAr: gov.name.ar,
      nameTn: gov.name.tn,
      minDisplayThreshold: MIN_DISPLAY_THRESHOLD,
      participantCount: belowThreshold ? null : rawParticipants,
      belowThreshold,
      hasParticipants: rawParticipants > 0,
      intensityLevel: computeIntensityLevel(rawParticipants, MIN_DISPLAY_THRESHOLD),
      postCount,
      popularCategories,
      ageBreakdown: buildAgeBreakdown(
        ageCountsByGov.get(gov.slug) ?? new Map<AgeGroup, number>(),
        MIN_DISPLAY_THRESHOLD
      ),
      lastActivityAt: latestMax > 0 ? new Date(latestMax).toISOString() : null,
    };
  });

  const macroRegions = Array.from(macroMap.entries()).map(([region, info]) => {
    const below = info.rawParticipants > 0 && info.rawParticipants < MIN_DISPLAY_THRESHOLD;
    return {
      region,
      totalParticipants: below ? null : info.rawParticipants,
      belowThreshold: below,
      totalPosts: info.totalPosts,
      governorateCount: info.governorateCount,
    };
  });

  const recentAggregatedActivity = enrichedGovs
    .filter((g) => g.lastActivityAt !== null)
    .sort(
      (a, b) =>
        new Date(b.lastActivityAt as string).getTime() -
        new Date(a.lastActivityAt as string).getTime()
    )
    .slice(0, 8)
    .map((g) => ({
      governorateSlug: g.slug,
      nameEn: g.nameEn,
      nameFr: g.nameFr,
      nameAr: g.nameAr,
      nameTn: g.nameTn,
      participantCount: g.participantCount,
      belowThreshold: g.belowThreshold,
      postCount: g.postCount,
      latestAt: g.lastActivityAt as string,
    }));

  const snapshotIso = new Date(now).toISOString();
  return {
    totalRecordedParticipants,
    activeGovernoratesCount,
    minThresholdDefault: MIN_DISPLAY_THRESHOLD,
    batchInfo: {
      intervalSeconds: 120,
      snapshotUpdatedAt: snapshotIso,
      nextRefreshAt: new Date(now + 120_000).toISOString(),
      pendingUpdates: 0,
    },
    ageBreakdown: buildAgeBreakdown(globalAgeCounts, MIN_DISPLAY_THRESHOLD),
    trends: { last24h, last7d, last30d, daily14d },
    macroRegions,
    recentAggregatedActivity,
    governorates: enrichedGovs,
  };
}

export async function memPublishPostWithModeration(input: {
  identityId: string;
  categorySlug: string;
  governorateSlug: string | null;
  mediaType: 'video' | 'photo';
  title: string;
  description: string;
  storageKey: string;
  thumbnailKey: string | null;
  mimeType: string;
  fileSizeBytes: number;
  durationSec: number | null;
  tags: string[];
  moderation: ModerationVerdict;
}): Promise<{ postId: string; moderationStatus: 'safe' | 'review' | 'critical' }> {
  if (!catBySlug.has(input.categorySlug)) throw new Error('Invalid or inactive category.');
  if (input.governorateSlug && !govBySlug.has(input.governorateSlug)) {
    throw new Error('Invalid governorate.');
  }

  const moderationStatus: 'safe' | 'review' | 'critical' =
    input.moderation.outcome === 'SAFE'
      ? 'safe'
      : input.moderation.outcome === 'REVIEW'
      ? 'review'
      : 'critical';

  const now = new Date();
  const postId = crypto.randomUUID();
  const cleanTags = Array.from(
    new Set(
      input.tags
        .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
        .filter((t) => t.length >= 2 && t.length <= 32 && /^[a-z0-9_\u0600-\u06ff-]+$/i.test(t))
    )
  ).slice(0, 8);

  posts.set(postId, {
    id: postId,
    identityId: input.identityId,
    categorySlug: input.categorySlug,
    governorateSlug: input.governorateSlug,
    mediaType: input.mediaType,
    title: input.title,
    description: input.description,
    moderationStatus,
    viewCount: 0,
    commentCount: 0,
    tags: cleanTags,
    createdAt: now,
    updatedAt: now,
  });

  const mediaId = crypto.randomUUID();
  const media: MemMedia = {
    id: mediaId,
    postId,
    mediaType: input.mediaType,
    storageKey: input.storageKey,
    thumbnailKey: input.thumbnailKey,
    mimeType: input.mimeType,
    fileSizeBytes: input.fileSizeBytes,
    durationSec: input.durationSec,
    exifStripped: true,
    processingStatus: input.moderation.outcome === 'CRITICAL' ? 'quarantined' : 'ready',
    createdAt: now,
  };
  postMediaByPostId.set(postId, media);
  postMediaById.set(mediaId, media);

  moderationEvents.push({
    id: crypto.randomUUID(),
    targetType: 'post',
    targetId: postId,
    provider: input.moderation.provider,
    outcome: input.moderation.outcome,
    rationale: input.moderation.rationale,
    createdAt: now,
  });

  if (input.moderation.outcome === 'REVIEW' || input.moderation.outcome === 'CRITICAL') {
    const qId = crypto.randomUUID();
    const reasonSummary =
      input.moderation.categories.length > 0
        ? input.moderation.categories.join(', ')
        : input.moderation.rationale;
    moderationQueue.set(qId, {
      id: qId,
      targetType: 'post',
      targetId: postId,
      status: 'pending',
      severity: input.moderation.outcome === 'CRITICAL' ? 'critical' : 'review',
      reason: reasonSummary.slice(0, 240),
      appealText: null,
      appealStatus: null,
      createdAt: now,
      resolvedAt: null,
    });
  }

  return { postId, moderationStatus };
}

function computeTrendingScore(p: MemPost): number {
  const uniqueDiscussants = new Set(
    Array.from(comments.values())
      .filter((c) => c.postId === p.id && c.moderationStatus === 'safe')
      .map((c) => c.identityId)
  ).size;
  const ageHours = Math.max((Date.now() - p.createdAt.getTime()) / 3600000, 0);
  const raw = (p.viewCount + 6 * uniqueDiscussants) / Math.pow(ageHours + 2, 1.25);
  return Math.round(raw * 100) / 100;
}

export async function memListPublicPosts(filters: {
  mediaType?: 'video' | 'photo';
  categorySlug?: string;
  governorateSlug?: string;
  tag?: string;
  q?: string;
  date?: 'today' | 'week' | 'any';
  sort?: 'latest' | 'views' | 'discussed' | 'trending';
  limit?: number;
  offset?: number;
}): Promise<PublicPostSummary[]> {
  const now = Date.now();
  const cleanTag = filters.tag?.trim().toLowerCase().replace(/^#/, '');
  const qLower = filters.q?.trim().slice(0, 80).toLowerCase();

  const matching = Array.from(posts.values()).filter((p) => {
    if (p.moderationStatus !== 'safe') return false;
    if (filters.mediaType && p.mediaType !== filters.mediaType) return false;
    if (filters.categorySlug && p.categorySlug !== filters.categorySlug) return false;
    if (filters.governorateSlug && p.governorateSlug !== filters.governorateSlug) return false;
    if (cleanTag && !p.tags.includes(cleanTag)) return false;
    if (filters.date === 'today' && p.createdAt.getTime() < now - 24 * 60 * 60 * 1000) return false;
    if (filters.date === 'week' && p.createdAt.getTime() < now - 7 * 24 * 60 * 60 * 1000) return false;
    if (
      qLower &&
      !p.title.toLowerCase().includes(qLower) &&
      !p.description.toLowerCase().includes(qLower)
    ) {
      return false;
    }
    return true;
  });

  matching.sort((a, b) => {
    if (filters.sort === 'trending') {
      const diff = computeTrendingScore(b) - computeTrendingScore(a);
      if (diff !== 0) return diff;
    } else if (filters.sort === 'views') {
      if (b.viewCount !== a.viewCount) return b.viewCount - a.viewCount;
    } else if (filters.sort === 'discussed') {
      if (b.commentCount !== a.commentCount) return b.commentCount - a.commentCount;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const limitVal = Math.min(Math.max(filters.limit ?? 24, 1), 50);
  const offsetVal = Math.max(filters.offset ?? 0, 0);
  return matching
    .slice(offsetVal, offsetVal + limitVal)
    .map(toPublicPostSummary)
    .filter((x): x is PublicPostSummary => x !== null);
}

export async function memGetPublicPostDetail(postId: string): Promise<{
  post: PublicPostSummary;
  comments: PublicCommentNode[];
} | null> {
  const p = posts.get(postId);
  if (!p || p.moderationStatus !== 'safe') return null;
  const summary = toPublicPostSummary(p);
  if (!summary) return null;

  const commentRows = Array.from(comments.values())
    .filter((c) => c.postId === postId && c.moderationStatus === 'safe')
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const nodeMap = new Map<string, PublicCommentNode>();
  const roots: PublicCommentNode[] = [];

  for (const c of commentRows) {
    const ident = identities.get(c.identityId);
    nodeMap.set(c.id, {
      id: c.id,
      postId: c.postId,
      parentCommentId: c.parentCommentId,
      pseudonym: ident?.pseudonym ?? 'anon',
      body: c.body,
      createdAt: c.createdAt.toISOString(),
      replies: [],
    });
  }
  for (const c of commentRows) {
    const node = nodeMap.get(c.id)!;
    if (c.parentCommentId && nodeMap.has(c.parentCommentId)) {
      nodeMap.get(c.parentCommentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }
  return { post: summary, comments: roots };
}

export async function memGetMediaRecordForDelivery(mediaId: string) {
  const m = postMediaById.get(mediaId);
  if (!m) return null;
  const p = posts.get(m.postId);
  if (!p || p.moderationStatus !== 'safe') return null;
  return { storageKey: m.storageKey, thumbnailKey: m.thumbnailKey, mimeType: m.mimeType };
}

export async function memGetCategoryPostCounts(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const c of CATEGORIES) out[c.slug] = 0;
  for (const p of posts.values()) {
    if (p.moderationStatus === 'safe') {
      out[p.categorySlug] = (out[p.categorySlug] ?? 0) + 1;
    }
  }
  return out;
}

export async function memCreateComment(input: {
  postId: string;
  identityId: string;
  parentCommentId: string | null;
  body: string;
  moderation: {
    provider: string;
    outcome: 'SAFE' | 'REVIEW' | 'CRITICAL';
    categories: string[];
    rationale: string;
  };
}): Promise<{ commentId: string; moderationStatus: 'safe' | 'review' | 'critical' }> {
  const p = posts.get(input.postId);
  if (!p || p.moderationStatus !== 'safe') throw new Error('Post not found or unavailable.');

  const moderationStatus: 'safe' | 'review' | 'critical' =
    input.moderation.outcome === 'SAFE'
      ? 'safe'
      : input.moderation.outcome === 'REVIEW'
      ? 'review'
      : 'critical';

  const now = new Date();
  const commentId = crypto.randomUUID();
  comments.set(commentId, {
    id: commentId,
    postId: input.postId,
    identityId: input.identityId,
    parentCommentId: input.parentCommentId,
    body: input.body,
    moderationStatus,
    createdAt: now,
  });

  if (moderationStatus === 'safe') {
    p.commentCount += 1;
    p.updatedAt = now;
  }

  moderationEvents.push({
    id: crypto.randomUUID(),
    targetType: 'comment',
    targetId: commentId,
    provider: input.moderation.provider,
    outcome: input.moderation.outcome,
    rationale: input.moderation.rationale,
    createdAt: now,
  });

  if (input.moderation.outcome === 'REVIEW' || input.moderation.outcome === 'CRITICAL') {
    const qId = crypto.randomUUID();
    const reasonSummary =
      input.moderation.categories.length > 0
        ? input.moderation.categories.join(', ')
        : input.moderation.rationale;
    moderationQueue.set(qId, {
      id: qId,
      targetType: 'comment',
      targetId: commentId,
      status: 'pending',
      severity: input.moderation.outcome === 'CRITICAL' ? 'critical' : 'review',
      reason: reasonSummary.slice(0, 240),
      appealText: null,
      appealStatus: null,
      createdAt: now,
      resolvedAt: null,
    });
  }

  return { commentId, moderationStatus };
}

export async function memIncrementPostView(
  postId: string,
  viewerSessionDigest: string
): Promise<{ counted: boolean }> {
  const viewedDate = new Date().toISOString().slice(0, 10);
  const key = `${postId}:${viewerSessionDigest}:${viewedDate}`;
  if (postViewDigests.has(key)) return { counted: false };
  postViewDigests.add(key);
  const p = posts.get(postId);
  if (p) p.viewCount += 1;
  return { counted: true };
}

export async function memCreateReport(input: {
  targetType: 'post' | 'comment';
  targetId: string;
  reporterIdentityId: string | null;
  reason: string;
  details: string;
}): Promise<{ reportId: string }> {
  const now = new Date();
  const reportId = crypto.randomUUID();
  reports.set(reportId, {
    id: reportId,
    targetType: input.targetType,
    targetId: input.targetId,
    reporterIdentityId: input.reporterIdentityId,
    reason: input.reason,
    details: input.details,
    status: 'open',
    createdAt: now,
  });
  const qId = crypto.randomUUID();
  moderationQueue.set(qId, {
    id: qId,
    targetType: input.targetType,
    targetId: input.targetId,
    status: 'pending',
    severity: 'review',
    reason: input.reason,
    appealText: null,
    appealStatus: null,
    createdAt: now,
    resolvedAt: null,
  });
  return { reportId };
}

export async function memGetDiscoveryAnalytics(): Promise<DiscoveryAnalyticsData> {
  const safePostsList = Array.from(posts.values()).filter((p) => p.moderationStatus === 'safe');
  let totalViews = 0;
  let totalComments = 0;
  let videoCount = 0;
  let photoCount = 0;

  const tagAgg = new Map<string, { postCount: number; totalViews: number }>();
  const catAgg = new Map<string, { postCount: number; totalViews: number; totalComments: number }>();
  const now = Date.now();
  const d7d = now - 6 * 24 * 60 * 60 * 1000;
  const dailyMap = new Map<string, { videos: number; photos: number }>();

  for (const p of safePostsList) {
    totalViews += p.viewCount;
    totalComments += p.commentCount;
    if (p.mediaType === 'video') videoCount += 1;
    else photoCount += 1;

    for (const t of p.tags) {
      const prev = tagAgg.get(t) ?? { postCount: 0, totalViews: 0 };
      prev.postCount += 1;
      prev.totalViews += p.viewCount;
      tagAgg.set(t, prev);
    }

    const cPrev = catAgg.get(p.categorySlug) ?? { postCount: 0, totalViews: 0, totalComments: 0 };
    cPrev.postCount += 1;
    cPrev.totalViews += p.viewCount;
    cPrev.totalComments += p.commentCount;
    catAgg.set(p.categorySlug, cPrev);

    if (p.createdAt.getTime() >= d7d) {
      const key = p.createdAt.toISOString().slice(0, 10);
      const d = dailyMap.get(key) ?? { videos: 0, photos: 0 };
      if (p.mediaType === 'video') d.videos += 1;
      else d.photos += 1;
      dailyMap.set(key, d);
    }
  }

  const trendingTags = Array.from(tagAgg.entries())
    .sort((a, b) => b[1].postCount - a[1].postCount || b[1].totalViews - a[1].totalViews)
    .slice(0, 12)
    .map(([tag, info]) => ({ tag, ...info }));

  const categoryBreakdown = CATEGORIES.map((c) => {
    const info = catAgg.get(c.slug) ?? { postCount: 0, totalViews: 0, totalComments: 0 };
    return {
      slug: c.slug,
      nameEn: c.name.en,
      nameFr: c.name.fr,
      nameAr: c.name.ar,
      nameTn: c.name.tn,
      ...info,
    };
  });

  const dailyPublishing7d: { date: string; videos: number; photos: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const key = new Date(now - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const val = dailyMap.get(key) ?? { videos: 0, photos: 0 };
    dailyPublishing7d.push({ date: key, ...val });
  }

  const topRankedPosts = [...safePostsList]
    .sort(
      (a, b) =>
        computeTrendingScore(b) - computeTrendingScore(a) ||
        b.createdAt.getTime() - a.createdAt.getTime()
    )
    .slice(0, 5)
    .map((p) => {
      const uniqueDiscussants = new Set(
        Array.from(comments.values())
          .filter((c) => c.postId === p.id && c.moderationStatus === 'safe')
          .map((c) => c.identityId)
      ).size;
      return {
        id: p.id,
        title: p.title,
        mediaType: p.mediaType,
        viewCount: p.viewCount,
        commentCount: p.commentCount,
        uniqueDiscussants,
        trendingScore: computeTrendingScore(p),
        categorySlug: p.categorySlug,
        governorateSlug: p.governorateSlug,
        createdAt: p.createdAt.toISOString(),
      };
    });

  return {
    totals: {
      safePosts: safePostsList.length,
      totalViews,
      totalComments,
      activeTagsCount: trendingTags.length,
      videoCount,
      photoCount,
    },
    trendingTags,
    categoryBreakdown,
    dailyPublishing7d,
    topRankedPosts,
  };
}

export async function memIsPublicPostAvailable(postId: string): Promise<boolean> {
  const p = posts.get(postId);
  return Boolean(p && p.moderationStatus === 'safe');
}

export async function memGetPublicModerationStats(): Promise<PublicModerationStats> {
  let safeCount = 0;
  let reviewCount = 0;
  let criticalCount = 0;
  for (const ev of moderationEvents) {
    if (ev.outcome === 'SAFE') safeCount += 1;
    else if (ev.outcome === 'REVIEW') reviewCount += 1;
    else if (ev.outcome === 'CRITICAL') criticalCount += 1;
  }
  let pendingQueueCount = 0;
  let appealsSubmittedCount = 0;
  let appealsPendingCount = 0;
  for (const q of moderationQueue.values()) {
    if (q.status === 'pending') pendingQueueCount += 1;
    if (q.appealText !== null) appealsSubmittedCount += 1;
    if (q.appealStatus === 'pending') appealsPendingCount += 1;
  }
  return {
    totalEvaluated: safeCount + reviewCount + criticalCount,
    safeCount,
    reviewCount,
    criticalCount,
    pendingQueueCount,
    appealsSubmittedCount,
    appealsPendingCount,
  };
}

export async function memListAnonymousAuthorFlaggedItems(
  identityId: string
): Promise<AuthorFlaggedItem[]> {
  const flaggedPosts = Array.from(posts.values())
    .filter(
      (p) =>
        p.identityId === identityId &&
        (p.moderationStatus === 'review' || p.moderationStatus === 'critical')
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 20);

  const flaggedComments = Array.from(comments.values())
    .filter(
      (c) =>
        c.identityId === identityId &&
        (c.moderationStatus === 'review' || c.moderationStatus === 'critical')
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 20);

  const latestQueue = (targetType: 'post' | 'comment', targetId: string) =>
    Array.from(moderationQueue.values())
      .filter((q) => q.targetType === targetType && q.targetId === targetId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

  const latestEvent = (targetType: 'post' | 'comment', targetId: string) =>
    moderationEvents
      .filter((e) => e.targetType === targetType && e.targetId === targetId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

  const items: AuthorFlaggedItem[] = [];
  for (const p of flaggedPosts) {
    const q = latestQueue('post', p.id);
    const ev = latestEvent('post', p.id);
    items.push({
      targetType: 'post',
      targetId: p.id,
      postId: p.id,
      titleOrSnippet: p.title,
      moderationStatus: p.moderationStatus as 'review' | 'critical',
      queueStatus: q?.status ?? 'pending',
      reason: q?.reason || 'Automated policy evaluation',
      rationale: ev?.rationale || q?.reason || 'Held for moderation review.',
      appealText: q?.appealText ?? null,
      appealStatus: q?.appealStatus ?? null,
      createdAt: p.createdAt.toISOString(),
    });
  }
  for (const c of flaggedComments) {
    const q = latestQueue('comment', c.id);
    const ev = latestEvent('comment', c.id);
    items.push({
      targetType: 'comment',
      targetId: c.id,
      postId: c.postId,
      titleOrSnippet: c.body.length > 120 ? `${c.body.slice(0, 120)}...` : c.body,
      moderationStatus: c.moderationStatus as 'review' | 'critical',
      queueStatus: q?.status ?? 'pending',
      reason: q?.reason || 'Automated policy evaluation',
      rationale: ev?.rationale || q?.reason || 'Held for moderation review.',
      appealText: q?.appealText ?? null,
      appealStatus: q?.appealStatus ?? null,
      createdAt: c.createdAt.toISOString(),
    });
  }
  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return items;
}

export async function memSubmitAnonymousAppeal(input: {
  identityId: string;
  targetType: 'post' | 'comment';
  targetId: string;
  appealText: string;
}): Promise<{ submitted: boolean }> {
  let currentStatus: string | null = null;
  if (input.targetType === 'post') {
    const p = posts.get(input.targetId);
    if (p && p.identityId === input.identityId) currentStatus = p.moderationStatus;
  } else {
    const c = comments.get(input.targetId);
    if (c && c.identityId === input.identityId) currentStatus = c.moderationStatus;
  }
  if (!currentStatus) throw new Error('Item not found for this anonymous identity.');
  if (currentStatus !== 'review' && currentStatus !== 'critical') {
    throw new Error('This item is not eligible for an appeal.');
  }

  const q = Array.from(moderationQueue.values())
    .filter((item) => item.targetType === input.targetType && item.targetId === input.targetId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

  if (q) {
    if (q.appealText && q.appealStatus) {
      throw new Error('An appeal has already been submitted for this item.');
    }
    q.appealText = input.appealText;
    q.appealStatus = 'pending';
    q.status = 'pending';
  } else {
    const qId = crypto.randomUUID();
    moderationQueue.set(qId, {
      id: qId,
      targetType: input.targetType,
      targetId: input.targetId,
      status: 'pending',
      severity: currentStatus === 'critical' ? 'critical' : 'review',
      reason: 'Author requested review',
      appealText: input.appealText,
      appealStatus: 'pending',
      createdAt: new Date(),
      resolvedAt: null,
    });
  }

  moderationEvents.push({
    id: crypto.randomUUID(),
    targetType: input.targetType,
    targetId: input.targetId,
    provider: 'author_appeal',
    outcome: currentStatus === 'critical' ? 'CRITICAL' : 'REVIEW',
    rationale: 'Anonymous author submitted an appeal for moderator evaluation.',
    createdAt: new Date(),
  });

  return { submitted: true };
}

export async function memAuthorizeAdminUser(uid: string, email: string) {
  const existing = adminUsersByUid.get(uid);
  if (existing) {
    if (!existing.isActive) return null;
    existing.email = email;
    existing.lastLoginAt = new Date();
    return existing;
  }
  const envAdminEmail = process.env['TGZ_ADMIN_EMAIL']?.trim().toLowerCase();
  if (adminUsersByUid.size === 0 || (envAdminEmail && email.toLowerCase() === envAdminEmail)) {
    const created: MemAdminUser = {
      id: nextAdminId++,
      uid,
      email,
      role: 'super_admin',
      isActive: true,
      lastLoginAt: new Date(),
    };
    adminUsersByUid.set(uid, created);
    adminUsersById.set(created.id, created);
    return created;
  }
  return null;
}

export async function memGetExpandedAdminOverview(): Promise<ExpandedAdminOverview> {
  const idStats = await memIdentityStore.getAggregateStats();
  let safePosts = 0;
  let reviewPosts = 0;
  let criticalPosts = 0;
  let removedPosts = 0;
  for (const p of posts.values()) {
    if (p.moderationStatus === 'safe') safePosts += 1;
    else if (p.moderationStatus === 'review') reviewPosts += 1;
    else if (p.moderationStatus === 'critical') criticalPosts += 1;
    else if (p.moderationStatus === 'removed') removedPosts += 1;
  }
  const safeComments = Array.from(comments.values()).filter((c) => c.moderationStatus === 'safe').length;
  const activeGovs = new Set(Array.from(participationByDigest.values()).map((r) => r.governorateSlug)).size;
  let pendingModeration = 0;
  let pendingAppeals = 0;
  let totalAppeals = 0;
  for (const q of moderationQueue.values()) {
    if (q.status === 'pending') pendingModeration += 1;
    if (q.appealStatus === 'pending') pendingAppeals += 1;
    if (q.appealText !== null) totalAppeals += 1;
  }
  const openReports = Array.from(reports.values()).filter((r) => r.status === 'open').length;
  let mediaStorageBytes = 0;
  let estimatedBandwidthBytes = 0;
  for (const m of postMediaById.values()) {
    mediaStorageBytes += m.fileSizeBytes;
    const p = posts.get(m.postId);
    if (p) estimatedBandwidthBytes += p.viewCount * m.fileSizeBytes;
  }

  const catCounts = new Map<string, { postCount: number; totalViews: number }>();
  for (const p of posts.values()) {
    if (p.moderationStatus !== 'safe') continue;
    const prev = catCounts.get(p.categorySlug) ?? { postCount: 0, totalViews: 0 };
    prev.postCount += 1;
    prev.totalViews += p.viewCount;
    catCounts.set(p.categorySlug, prev);
  }
  const trendingCategories = CATEGORIES.map((c) => {
    const info = catCounts.get(c.slug) ?? { postCount: 0, totalViews: 0 };
    return {
      slug: c.slug,
      nameEn: c.name.en,
      nameFr: c.name.fr,
      nameAr: c.name.ar,
      nameTn: c.name.tn,
      postCount: info.postCount,
      totalViews: info.totalViews,
    };
  })
    .sort((a, b) => b.postCount - a.postCount || b.totalViews - a.totalViews)
    .slice(0, 5);

  return {
    ...idStats,
    totalPosts: posts.size,
    safePosts,
    reviewPosts,
    criticalPosts,
    removedPosts,
    totalComments: comments.size,
    safeComments,
    totalViews: postViewDigests.size,
    regionalParticipants: participationByDigest.size,
    activeGovernorates: activeGovs,
    trendingCategories,
    pendingModeration,
    openReports,
    pendingAppeals,
    totalAppeals,
    mediaStorageBytes,
    mediaAssetCount: postMediaById.size,
    estimatedBandwidthBytes,
    moderationEventCount: moderationEvents.length,
    adminActionCount: adminActions.length,
    dbHealthy: true,
  };
}

export async function memListModerationQueueForAdmin(
  filter: 'pending' | 'appeals' | 'all' = 'pending'
): Promise<AdminQueueItemView[]> {
  return Array.from(moderationQueue.values())
    .filter((q) => {
      if (filter === 'pending') return q.status === 'pending';
      if (filter === 'appeals') return q.appealText !== null;
      return true;
    })
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 50)
    .map((r) => {
      const latestEv = moderationEvents
        .filter((e) => e.targetType === r.targetType && e.targetId === r.targetId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

      if (r.targetType === 'post') {
        const p = posts.get(r.targetId);
        const ident = p ? identities.get(p.identityId) : undefined;
        const m = p ? postMediaByPostId.get(p.id) : undefined;
        return {
          queueId: r.id,
          targetType: 'post',
          targetId: r.targetId,
          status: r.status,
          severity: r.severity,
          reason: r.reason,
          appealText: r.appealText,
          appealStatus: r.appealStatus,
          createdAt: r.createdAt.toISOString(),
          resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
          pseudonym: ident?.pseudonym ?? 'deleted_author',
          titleOrSnippet: p?.title ?? '(Removed publication)',
          bodyText: p?.description ?? '',
          currentModerationStatus: p?.moderationStatus ?? 'removed',
          mediaType: p?.mediaType ?? null,
          mediaId: m?.id ?? null,
          hasThumbnail: Boolean(m?.thumbnailKey),
          categorySlug: p?.categorySlug ?? null,
          governorateSlug: p?.governorateSlug ?? null,
          latestAiRationale: latestEv?.rationale ?? null,
        };
      }

      const c = comments.get(r.targetId);
      const ident = c ? identities.get(c.identityId) : undefined;
      return {
        queueId: r.id,
        targetType: 'comment',
        targetId: r.targetId,
        status: r.status,
        severity: r.severity,
        reason: r.reason,
        appealText: r.appealText,
        appealStatus: r.appealStatus,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
        pseudonym: ident?.pseudonym ?? 'deleted_author',
        titleOrSnippet: c?.body
          ? c.body.length > 100
            ? `${c.body.slice(0, 100)}...`
            : c.body
          : '(Removed comment)',
        bodyText: c?.body ?? '',
        currentModerationStatus: c?.moderationStatus ?? 'removed',
        mediaType: null,
        mediaId: null,
        hasThumbnail: false,
        categorySlug: null,
        governorateSlug: null,
        latestAiRationale: latestEv?.rationale ?? null,
      };
    });
}

export async function memResolveModerationQueueItem(input: {
  adminUserId: number;
  queueId: string;
  decision: 'approve_safe' | 'hold_review' | 'restrict_critical' | 'remove';
  notes: string;
}): Promise<{ resolved: boolean; nextModerationStatus: string }> {
  const q = moderationQueue.get(input.queueId);
  if (!q) throw new Error('Moderation queue entry not found.');

  const nextModStatus =
    input.decision === 'approve_safe'
      ? 'safe'
      : input.decision === 'hold_review'
      ? 'review'
      : input.decision === 'restrict_critical'
      ? 'critical'
      : 'removed';
  const eventOutcome: 'SAFE' | 'REVIEW' | 'CRITICAL' =
    input.decision === 'approve_safe'
      ? 'SAFE'
      : input.decision === 'hold_review'
      ? 'REVIEW'
      : 'CRITICAL';
  const nextQueueStatus =
    input.decision === 'approve_safe'
      ? 'approved'
      : input.decision === 'hold_review'
      ? 'pending'
      : 'rejected';

  const now = new Date();
  if (q.targetType === 'post') {
    const p = posts.get(q.targetId);
    if (p) {
      p.moderationStatus = nextModStatus;
      p.updatedAt = now;
      const m = postMediaByPostId.get(p.id);
      if (m) {
        if (nextModStatus === 'safe') m.processingStatus = 'ready';
        else if (nextModStatus === 'critical' || nextModStatus === 'removed') {
          m.processingStatus = 'quarantined';
        }
      }
    }
  } else {
    const c = comments.get(q.targetId);
    if (c) {
      c.moderationStatus = nextModStatus;
      const p = posts.get(c.postId);
      if (p) {
        p.commentCount = Array.from(comments.values()).filter(
          (x) => x.postId === p.id && x.moderationStatus === 'safe'
        ).length;
        p.updatedAt = now;
      }
    }
  }

  q.status = nextQueueStatus;
  if (q.appealText) {
    q.appealStatus =
      input.decision === 'approve_safe'
        ? 'approved'
        : input.decision === 'hold_review'
        ? 'pending'
        : 'rejected';
  }
  q.resolvedAt = nextQueueStatus === 'pending' ? null : now;

  moderationEvents.push({
    id: crypto.randomUUID(),
    targetType: q.targetType,
    targetId: q.targetId,
    provider: 'human_admin',
    outcome: eventOutcome,
    rationale: input.notes || `Admin decision: ${input.decision}`,
    createdAt: now,
  });

  adminActions.push({
    id: crypto.randomUUID(),
    adminUserId: input.adminUserId,
    actionType: `moderation_${input.decision}`,
    targetType: q.targetType,
    targetId: q.targetId,
    notes: input.notes,
    createdAt: now,
  });

  return { resolved: true, nextModerationStatus: nextModStatus };
}

export async function memListReportsForAdmin(
  statusFilter: 'open' | 'all' = 'open'
): Promise<AdminReportItemView[]> {
  return Array.from(reports.values())
    .filter((r) => (statusFilter === 'open' ? r.status === 'open' : true))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 50)
    .map((r) => {
      if (r.targetType === 'post') {
        const p = posts.get(r.targetId);
        const ident = p ? identities.get(p.identityId) : undefined;
        return {
          reportId: r.id,
          targetType: 'post',
          targetId: r.targetId,
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          targetTitleOrSnippet: p?.title ?? '(Removed publication)',
          targetPseudonym: ident?.pseudonym ?? 'deleted_author',
          targetModerationStatus: p?.moderationStatus ?? 'removed',
        };
      }
      const c = comments.get(r.targetId);
      const ident = c ? identities.get(c.identityId) : undefined;
      return {
        reportId: r.id,
        targetType: 'comment',
        targetId: r.targetId,
        reason: r.reason,
        details: r.details,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        targetTitleOrSnippet: c?.body
          ? c.body.length > 100
            ? `${c.body.slice(0, 100)}...`
            : c.body
          : '(Removed comment)',
        targetPseudonym: ident?.pseudonym ?? 'deleted_author',
        targetModerationStatus: c?.moderationStatus ?? 'removed',
      };
    });
}

export async function memResolveUserReport(input: {
  adminUserId: number;
  reportId: string;
  action: 'dismiss' | 'hold_review' | 'remove_content';
  notes: string;
}): Promise<{ resolved: boolean }> {
  const rep = reports.get(input.reportId);
  if (!rep) throw new Error('Report not found.');

  const now = new Date();
  rep.status = input.action === 'dismiss' ? 'dismissed' : 'reviewed';

  if (input.action === 'hold_review' || input.action === 'remove_content') {
    const nextModStatus = input.action === 'hold_review' ? 'review' : 'removed';
    if (rep.targetType === 'post') {
      const p = posts.get(rep.targetId);
      if (p) {
        p.moderationStatus = nextModStatus;
        p.updatedAt = now;
      }
    } else {
      const c = comments.get(rep.targetId);
      if (c) {
        c.moderationStatus = nextModStatus;
        const p = posts.get(c.postId);
        if (p) {
          p.commentCount = Array.from(comments.values()).filter(
            (x) => x.postId === p.id && x.moderationStatus === 'safe'
          ).length;
          p.updatedAt = now;
        }
      }
    }
    moderationEvents.push({
      id: crypto.randomUUID(),
      targetType: rep.targetType,
      targetId: rep.targetId,
      provider: 'human_admin',
      outcome: input.action === 'hold_review' ? 'REVIEW' : 'CRITICAL',
      rationale: input.notes || `Report resolution: ${input.action}`,
      createdAt: now,
    });
  }

  adminActions.push({
    id: crypto.randomUUID(),
    adminUserId: input.adminUserId,
    actionType: `report_${input.action}`,
    targetType: rep.targetType,
    targetId: rep.targetId,
    notes: input.notes,
    createdAt: now,
  });

  return { resolved: true };
}

export async function memListAdminAuditLog(limit = 30): Promise<AdminAuditLogEntry[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  return [...adminActions]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, safeLimit)
    .map((r) => {
      const admin = adminUsersById.get(r.adminUserId);
      return {
        id: r.id,
        adminEmail: admin?.email ?? 'unknown',
        adminRole: admin?.role ?? 'super_admin',
        actionType: r.actionType,
        targetType: r.targetType,
        targetId: r.targetId,
        notes: r.notes,
        createdAt: r.createdAt.toISOString(),
      };
    });
}

export async function memGetAdminMediaRecord(mediaId: string) {
  const m = postMediaById.get(mediaId);
  if (!m) return null;
  return { storageKey: m.storageKey, thumbnailKey: m.thumbnailKey, mimeType: m.mimeType };
}

export async function memGetPublicProfileByPseudonym(
  pseudonymInput: string
): Promise<PublicUserProfile | null> {
  const target = pseudonymInput.trim().toLowerCase();
  if (!target) return null;

  const ident = Array.from(identities.values()).find(
    (i) => i.pseudonym.toLowerCase() === target
  );
  if (!ident) return null;

  const safeUserPosts = Array.from(posts.values())
    .filter((p) => p.identityId === ident.id && p.moderationStatus === 'safe')
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const commentCount = Array.from(comments.values()).filter(
    (c) => c.identityId === ident.id && c.moderationStatus === 'safe'
  ).length;

  return {
    pseudonym: ident.pseudonym,
    mode: ident.mode,
    telegramUsername: ident.telegramUsername,
    createdAt: ident.createdAt.toISOString(),
    postCount: safeUserPosts.length,
    commentCount,
    posts: safeUserPosts
      .slice(0, 24)
      .map(toPublicPostSummary)
      .filter((x): x is PublicPostSummary => x !== null),
  };
}
