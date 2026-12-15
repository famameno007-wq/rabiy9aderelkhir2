import { and, eq, lt, or } from 'drizzle-orm';
import fs from 'node:fs';
import { db, isPostgresConfigured } from '../src/db/index.ts';
import { anonymousSessions, postMedia, posts } from '../src/db/schema.ts';
import { resolveStoragePath } from './mediaStorage.ts';
import { memRunMaintenanceSweep } from './memoryFallbackDb.ts';

export async function runPrivacyMaintenanceSweep(): Promise<{
  purgedSessions: number;
  purgedMediaAssets: number;
}> {
  if (!isPostgresConfigured) {
    return memRunMaintenanceSweep();
  }
  let purgedSessions = 0;
  let purgedMediaAssets = 0;

  try {
    const sessionCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const deletedSessions = await db
      .delete(anonymousSessions)
      .where(
        or(
          lt(anonymousSessions.expiresAt, sessionCutoff),
          lt(anonymousSessions.revokedAt, sessionCutoff)
        )
      )
      .returning({ id: anonymousSessions.id });
    purgedSessions = deletedSessions.length;

    const mediaCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const removedPostsMedia = await db
      .select({
        mediaId: postMedia.id,
        storageKey: postMedia.storageKey,
        thumbnailKey: postMedia.thumbnailKey,
      })
      .from(postMedia)
      .innerJoin(posts, eq(postMedia.postId, posts.id))
      .where(
        and(
          eq(posts.moderationStatus, 'removed'),
          lt(posts.updatedAt, mediaCutoff),
          eq(postMedia.processingStatus, 'quarantined')
        )
      )
      .limit(50);

    for (const item of removedPostsMedia) {
      for (const key of [item.storageKey, item.thumbnailKey]) {
        if (!key) continue;
        try {
          const resolved = resolveStoragePath(key);
          if (fs.existsSync(resolved)) {
            fs.unlinkSync(resolved);
          }
        } catch {
          // Best-effort bounded file cleanup
        }
      }
      await db
        .update(postMedia)
        .set({ processingStatus: 'purged' })
        .where(eq(postMedia.id, item.mediaId));
      purgedMediaAssets += 1;
    }
  } catch (error) {
    console.error('Privacy maintenance sweep skipped:', error);
  }

  return { purgedSessions, purgedMediaAssets };
}

export function startMaintenanceLoop(): NodeJS.Timeout {
  void runPrivacyMaintenanceSweep();
  const timer = setInterval(() => {
    void runPrivacyMaintenanceSweep();
  }, 30 * 60 * 1000);
  timer.unref();
  return timer;
}
