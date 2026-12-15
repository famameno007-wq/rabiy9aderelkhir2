import crypto from 'node:crypto';
import { and, count, eq, gt, isNull, sql } from 'drizzle-orm';
import { db, isPostgresConfigured } from '../src/db/index.ts';
import { anonymousIdentities, anonymousSessions } from '../src/db/schema.ts';
import { memIdentityStore } from './memoryFallbackDb.ts';
import {
  createSignedSessionToken,
  digestSessionToken,
  generateRandomPseudonym,
  generateRecoverySecret,
  hashRecoverySecret,
  verifyRecoverySecret,
  verifySignedSessionToken,
} from './identityCrypto.ts';

export type IdentityMode = 'temporary' | 'persistent';

export interface PublicIdentityView {
  id: string;
  pseudonym: string;
  mode: IdentityMode;
  telegramUsername: string | null;
  createdAt: string;
  sessionExpiresAt: string;
}

const TELEGRAM_USERNAME_REGEX = /^[a-zA-Z0-9_]{5,32}$/;

export function normalizeTelegramUsername(input: unknown): { valid: boolean; value: string | null } {
  if (input === null || input === undefined) {
    return { valid: true, value: null };
  }
  if (typeof input !== 'string') {
    return { valid: false, value: null };
  }
  let cleaned = input.trim();
  if (cleaned === '') {
    return { valid: true, value: null };
  }
  cleaned = cleaned.replace(/^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me)\//i, '');
  cleaned = cleaned.replace(/^(?:t\.me|telegram\.me)\//i, '');
  cleaned = cleaned.replace(/^@+/, '');
  cleaned = cleaned.split(/[/?#]/)[0]?.trim() ?? '';
  if (!TELEGRAM_USERNAME_REGEX.test(cleaned)) {
    return { valid: false, value: null };
  }
  return { valid: true, value: cleaned };
}

const TEMP_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const PERSISTENT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function wrapDbError(context: string, error: unknown): Error {
  console.error(`${context}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

class PostgresIdentityStore {
  private async allocateUniquePseudonym(): Promise<string> {
    for (let attempt = 0; attempt < 16; attempt++) {
      const candidate = generateRandomPseudonym();
      const existing = await db
        .select({ id: anonymousIdentities.id })
        .from(anonymousIdentities)
        .where(sql`LOWER(${anonymousIdentities.pseudonym}) = LOWER(${candidate})`)
        .limit(1);
      if (existing.length === 0) {
        return candidate;
      }
    }
    return `anon_${crypto.randomBytes(4).toString('hex')}`;
  }

  public async createTemporaryIdentity(): Promise<{ token: string; identity: PublicIdentityView }> {
    if (!isPostgresConfigured) return memIdentityStore.createTemporaryIdentity();
    try {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + TEMP_SESSION_TTL_MS);
      const pseudonym = await this.allocateUniquePseudonym();
      const sessionId = crypto.randomUUID();
      const token = createSignedSessionToken(sessionId);
      const tokenDigest = digestSessionToken(token);

      const createdIdentity = await db.transaction(async (tx) => {
        const [identityRow] = await tx
          .insert(anonymousIdentities)
          .values({
            pseudonym,
            mode: 'temporary',
            recoverySecretHash: null,
          })
          .returning();

        await tx.insert(anonymousSessions).values({
          id: sessionId,
          identityId: identityRow.id,
          mode: 'temporary',
          tokenDigest,
          expiresAt,
        });

        return identityRow;
      });

      return {
        token,
        identity: {
          id: createdIdentity.id,
          pseudonym: createdIdentity.pseudonym,
          mode: 'temporary',
          telegramUsername: createdIdentity.telegramUsername ?? null,
          createdAt: createdIdentity.createdAt.toISOString(),
          sessionExpiresAt: expiresAt.toISOString(),
        },
      };
    } catch (error) {
      throw wrapDbError('createTemporaryIdentity failed', error);
    }
  }

  public async createPersistentIdentity(): Promise<{
    token: string;
    identity: PublicIdentityView;
    recoverySecret: string;
  }> {
    if (!isPostgresConfigured) return memIdentityStore.createPersistentIdentity();
    try {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + PERSISTENT_SESSION_TTL_MS);
      const pseudonym = await this.allocateUniquePseudonym();
      const recoverySecret = generateRecoverySecret();
      const recoverySecretHash = await hashRecoverySecret(recoverySecret);
      const sessionId = crypto.randomUUID();
      const token = createSignedSessionToken(sessionId);
      const tokenDigest = digestSessionToken(token);

      const createdIdentity = await db.transaction(async (tx) => {
        const [identityRow] = await tx
          .insert(anonymousIdentities)
          .values({
            pseudonym,
            mode: 'persistent',
            recoverySecretHash,
          })
          .returning();

        await tx.insert(anonymousSessions).values({
          id: sessionId,
          identityId: identityRow.id,
          mode: 'persistent',
          tokenDigest,
          expiresAt,
        });

        return identityRow;
      });

      return {
        token,
        recoverySecret,
        identity: {
          id: createdIdentity.id,
          pseudonym: createdIdentity.pseudonym,
          mode: 'persistent',
          telegramUsername: createdIdentity.telegramUsername ?? null,
          createdAt: createdIdentity.createdAt.toISOString(),
          sessionExpiresAt: expiresAt.toISOString(),
        },
      };
    } catch (error) {
      throw wrapDbError('createPersistentIdentity failed', error);
    }
  }

  public async authenticateBearer(token: string): Promise<{
    session: { id: string; identityId: string; mode: IdentityMode };
    identity: PublicIdentityView;
  } | null> {
    if (!isPostgresConfigured) return memIdentityStore.authenticateBearer(token);
    try {
      const sessionId = verifySignedSessionToken(token);
      if (!sessionId) {
        return null;
      }
      const tokenDigest = digestSessionToken(token);
      const now = new Date();

      const rows = await db
        .select({
          sessionId: anonymousSessions.id,
          sessionIdentityId: anonymousSessions.identityId,
          sessionMode: anonymousSessions.mode,
          sessionDigest: anonymousSessions.tokenDigest,
          sessionExpiresAt: anonymousSessions.expiresAt,
          sessionRevokedAt: anonymousSessions.revokedAt,
          identityId: anonymousIdentities.id,
          pseudonym: anonymousIdentities.pseudonym,
          identityMode: anonymousIdentities.mode,
          telegramUsername: anonymousIdentities.telegramUsername,
          identityCreatedAt: anonymousIdentities.createdAt,
        })
        .from(anonymousSessions)
        .innerJoin(anonymousIdentities, eq(anonymousSessions.identityId, anonymousIdentities.id))
        .where(eq(anonymousSessions.id, sessionId))
        .limit(1);

      const row = rows[0];
      if (!row || row.sessionRevokedAt !== null || row.sessionExpiresAt <= now) {
        return null;
      }

      const a = Buffer.from(row.sessionDigest, 'hex');
      const b = Buffer.from(tokenDigest, 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return null;
      }

      return {
        session: {
          id: row.sessionId,
          identityId: row.sessionIdentityId,
          mode: row.sessionMode as IdentityMode,
        },
        identity: {
          id: row.identityId,
          pseudonym: row.pseudonym,
          mode: row.identityMode as IdentityMode,
          telegramUsername: row.telegramUsername ?? null,
          createdAt: row.identityCreatedAt.toISOString(),
          sessionExpiresAt: row.sessionExpiresAt.toISOString(),
        },
      };
    } catch (error) {
      throw wrapDbError('authenticateBearer failed', error);
    }
  }

  public async recoverPersistentIdentity(
    pseudonymInput: string,
    recoverySecretInput: string
  ): Promise<{ token: string; identity: PublicIdentityView } | null> {
    if (!isPostgresConfigured) return memIdentityStore.recoverPersistentIdentity(pseudonymInput, recoverySecretInput);
    try {
      const targetPseudonym = pseudonymInput.trim().toLowerCase();
      const rows = await db
        .select()
        .from(anonymousIdentities)
        .where(
          and(
            eq(anonymousIdentities.mode, 'persistent'),
            sql`LOWER(${anonymousIdentities.pseudonym}) = ${targetPseudonym}`
          )
        )
        .limit(1);

      const candidate = rows[0];
      if (!candidate || !candidate.recoverySecretHash) {
        await verifyRecoverySecret(
          recoverySecretInput,
          'scrypt$00000000000000000000000000000000$000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'
        );
        return null;
      }

      const valid = await verifyRecoverySecret(recoverySecretInput, candidate.recoverySecretHash);
      if (!valid) {
        return null;
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + PERSISTENT_SESSION_TTL_MS);
      const sessionId = crypto.randomUUID();
      const token = createSignedSessionToken(sessionId);
      const tokenDigest = digestSessionToken(token);

      await db.transaction(async (tx) => {
        await tx
          .update(anonymousIdentities)
          .set({ lastActiveAt: now })
          .where(eq(anonymousIdentities.id, candidate.id));

        await tx.insert(anonymousSessions).values({
          id: sessionId,
          identityId: candidate.id,
          mode: 'persistent',
          tokenDigest,
          expiresAt,
        });
      });

      return {
        token,
        identity: {
          id: candidate.id,
          pseudonym: candidate.pseudonym,
          mode: 'persistent',
          telegramUsername: candidate.telegramUsername ?? null,
          createdAt: candidate.createdAt.toISOString(),
          sessionExpiresAt: expiresAt.toISOString(),
        },
      };
    } catch (error) {
      throw wrapDbError('recoverPersistentIdentity failed', error);
    }
  }

  public async rotateRecoverySecret(
    identityId: string,
    currentSessionId: string,
    currentSecretInput: string,
    revokeOtherSessions: boolean
  ): Promise<{ recoverySecret: string } | { error: 'invalid_secret' | 'not_persistent' }> {
    if (!isPostgresConfigured) {
      return memIdentityStore.rotateRecoverySecret(identityId, currentSessionId, currentSecretInput, revokeOtherSessions);
    }
    try {
      const rows = await db
        .select()
        .from(anonymousIdentities)
        .where(eq(anonymousIdentities.id, identityId))
        .limit(1);

      const target = rows[0];
      if (!target || target.mode !== 'persistent' || !target.recoverySecretHash) {
        return { error: 'not_persistent' };
      }

      const valid = await verifyRecoverySecret(currentSecretInput, target.recoverySecretHash);
      if (!valid) {
        return { error: 'invalid_secret' };
      }

      const nextSecret = generateRecoverySecret();
      const nextHash = await hashRecoverySecret(nextSecret);
      const now = new Date();

      await db.transaction(async (tx) => {
        await tx
          .update(anonymousIdentities)
          .set({ recoverySecretHash: nextHash, lastActiveAt: now })
          .where(eq(anonymousIdentities.id, identityId));

        if (revokeOtherSessions) {
          await tx
            .update(anonymousSessions)
            .set({ revokedAt: now })
            .where(
              and(
                eq(anonymousSessions.identityId, identityId),
                sql`${anonymousSessions.id} <> ${currentSessionId}`,
                isNull(anonymousSessions.revokedAt)
              )
            );
        }
      });

      return { recoverySecret: nextSecret };
    } catch (error) {
      throw wrapDbError('rotateRecoverySecret failed', error);
    }
  }

  public async revokeSession(sessionId: string): Promise<boolean> {
    if (!isPostgresConfigured) return memIdentityStore.revokeSession(sessionId);
    try {
      const updated = await db
        .update(anonymousSessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(anonymousSessions.id, sessionId), isNull(anonymousSessions.revokedAt)))
        .returning({ id: anonymousSessions.id });
      return updated.length > 0;
    } catch (error) {
      throw wrapDbError('revokeSession failed', error);
    }
  }

  public async getAggregateStats(): Promise<{
    totalIdentities: number;
    temporaryIdentities: number;
    persistentIdentities: number;
    activeSessions: number;
  }> {
    if (!isPostgresConfigured) return memIdentityStore.getAggregateStats();
    try {
      const now = new Date();
      const [totalRow] = await db.select({ value: count() }).from(anonymousIdentities);
      const [tempRow] = await db
        .select({ value: count() })
        .from(anonymousIdentities)
        .where(eq(anonymousIdentities.mode, 'temporary'));
      const [persRow] = await db
        .select({ value: count() })
        .from(anonymousIdentities)
        .where(eq(anonymousIdentities.mode, 'persistent'));
      const [activeRow] = await db
        .select({ value: count() })
        .from(anonymousSessions)
        .where(and(isNull(anonymousSessions.revokedAt), gt(anonymousSessions.expiresAt, now)));

      return {
        totalIdentities: Number(totalRow?.value ?? 0),
        temporaryIdentities: Number(tempRow?.value ?? 0),
        persistentIdentities: Number(persRow?.value ?? 0),
        activeSessions: Number(activeRow?.value ?? 0),
      };
    } catch (error) {
      throw wrapDbError('getAggregateStats failed', error);
    }
  }

  public async updateTelegramUsername(
    identityId: string,
    telegramUsername: string | null
  ): Promise<{ telegramUsername: string | null } | null> {
    if (!isPostgresConfigured) return memIdentityStore.updateTelegramUsername(identityId, telegramUsername);
    try {
      const updated = await db
        .update(anonymousIdentities)
        .set({ telegramUsername, lastActiveAt: new Date() })
        .where(eq(anonymousIdentities.id, identityId))
        .returning({ telegramUsername: anonymousIdentities.telegramUsername });
      if (!updated[0]) return null;
      return { telegramUsername: updated[0].telegramUsername ?? null };
    } catch (error) {
      throw wrapDbError('updateTelegramUsername failed', error);
    }
  }
}

export const identityStore = new PostgresIdentityStore();
