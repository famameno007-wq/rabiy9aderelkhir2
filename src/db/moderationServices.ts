import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  memGetPublicModerationStats,
  memIsPublicPostAvailable,
  memListAnonymousAuthorFlaggedItems,
  memSubmitAnonymousAppeal,
} from '../../server/memoryFallbackDb.ts';
import { db, isPostgresConfigured } from './index.ts';
import {
  comments,
  moderationEvents,
  moderationQueue,
  posts,
} from './schema.ts';

function wrapModDbError(label: string, error: unknown): Error {
  console.error(`${label}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

export interface PublicModerationStats {
  totalEvaluated: number;
  safeCount: number;
  reviewCount: number;
  criticalCount: number;
  pendingQueueCount: number;
  appealsSubmittedCount: number;
  appealsPendingCount: number;
}

export interface AuthorFlaggedItem {
  targetType: 'post' | 'comment';
  targetId: string;
  postId: string;
  titleOrSnippet: string;
  moderationStatus: 'review' | 'critical';
  queueStatus: 'pending' | 'approved' | 'rejected';
  reason: string;
  rationale: string;
  appealText: string | null;
  appealStatus: string | null;
  createdAt: string;
}

export async function isPublicPostAvailable(postId: string): Promise<boolean> {
  if (!isPostgresConfigured) return memIsPublicPostAvailable(postId);
  try {
    const rows = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.moderationStatus, 'safe')))
      .limit(1);
    return Boolean(rows[0]);
  } catch (error) {
    throw wrapModDbError('isPublicPostAvailable failed', error);
  }
}

export async function getPublicModerationStats(): Promise<PublicModerationStats> {
  if (!isPostgresConfigured) return memGetPublicModerationStats();
  try {
    const eventRows = await db
      .select({
        outcome: moderationEvents.outcome,
        cnt: sql<number>`COUNT(*)::int`,
      })
      .from(moderationEvents)
      .groupBy(moderationEvents.outcome);

    let safeCount = 0;
    let reviewCount = 0;
    let criticalCount = 0;

    for (const row of eventRows) {
      const cnt = Number(row.cnt ?? 0);
      if (row.outcome === 'SAFE') safeCount = cnt;
      else if (row.outcome === 'REVIEW') reviewCount = cnt;
      else if (row.outcome === 'CRITICAL') criticalCount = cnt;
    }

    const [queueStats] = await db
      .select({
        pendingQueueCount: sql<number>`COUNT(*) FILTER (WHERE ${moderationQueue.status} = 'pending')::int`,
        appealsSubmittedCount: sql<number>`COUNT(*) FILTER (WHERE ${moderationQueue.appealText} IS NOT NULL)::int`,
        appealsPendingCount: sql<number>`COUNT(*) FILTER (WHERE ${moderationQueue.appealStatus} = 'pending')::int`,
      })
      .from(moderationQueue);

    return {
      totalEvaluated: safeCount + reviewCount + criticalCount,
      safeCount,
      reviewCount,
      criticalCount,
      pendingQueueCount: Number(queueStats?.pendingQueueCount ?? 0),
      appealsSubmittedCount: Number(queueStats?.appealsSubmittedCount ?? 0),
      appealsPendingCount: Number(queueStats?.appealsPendingCount ?? 0),
    };
  } catch (error) {
    throw wrapModDbError('getPublicModerationStats failed', error);
  }
}

export async function listAnonymousAuthorFlaggedItems(
  identityId: string
): Promise<AuthorFlaggedItem[]> {
  if (!isPostgresConfigured) return memListAnonymousAuthorFlaggedItems(identityId);
  try {
    const flaggedPosts = await db
      .select({
        id: posts.id,
        title: posts.title,
        moderationStatus: posts.moderationStatus,
        createdAt: posts.createdAt,
      })
      .from(posts)
      .where(
        and(
          eq(posts.identityId, identityId),
          inArray(posts.moderationStatus, ['review', 'critical'])
        )
      )
      .orderBy(desc(posts.createdAt))
      .limit(20);

    const flaggedComments = await db
      .select({
        id: comments.id,
        postId: comments.postId,
        body: comments.body,
        moderationStatus: comments.moderationStatus,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .where(
        and(
          eq(comments.identityId, identityId),
          inArray(comments.moderationStatus, ['review', 'critical'])
        )
      )
      .orderBy(desc(comments.createdAt))
      .limit(20);

    const targetIds = [
      ...flaggedPosts.map((p) => p.id),
      ...flaggedComments.map((c) => c.id),
    ];

    if (targetIds.length === 0) return [];

    const queueRows = await db
      .select()
      .from(moderationQueue)
      .where(inArray(moderationQueue.targetId, targetIds))
      .orderBy(desc(moderationQueue.createdAt));

    const eventRows = await db
      .select()
      .from(moderationEvents)
      .where(inArray(moderationEvents.targetId, targetIds))
      .orderBy(desc(moderationEvents.createdAt));

    const queueByTarget = new Map<string, (typeof queueRows)[number]>();
    for (const q of queueRows) {
      const k = `${q.targetType}:${q.targetId}`;
      if (!queueByTarget.has(k)) queueByTarget.set(k, q);
    }

    const eventByTarget = new Map<string, (typeof eventRows)[number]>();
    for (const ev of eventRows) {
      const k = `${ev.targetType}:${ev.targetId}`;
      if (!eventByTarget.has(k)) eventByTarget.set(k, ev);
    }

    const items: AuthorFlaggedItem[] = [];

    for (const p of flaggedPosts) {
      const q = queueByTarget.get(`post:${p.id}`);
      const ev = eventByTarget.get(`post:${p.id}`);
      items.push({
        targetType: 'post',
        targetId: p.id,
        postId: p.id,
        titleOrSnippet: p.title,
        moderationStatus: p.moderationStatus as 'review' | 'critical',
        queueStatus: (q?.status ?? 'pending') as 'pending' | 'approved' | 'rejected',
        reason: q?.reason || 'Automated policy evaluation',
        rationale: ev?.rationale || q?.reason || 'Held for moderation review.',
        appealText: q?.appealText ?? null,
        appealStatus: q?.appealStatus ?? null,
        createdAt: p.createdAt.toISOString(),
      });
    }

    for (const c of flaggedComments) {
      const q = queueByTarget.get(`comment:${c.id}`);
      const ev = eventByTarget.get(`comment:${c.id}`);
      items.push({
        targetType: 'comment',
        targetId: c.id,
        postId: c.postId,
        titleOrSnippet: c.body.length > 120 ? `${c.body.slice(0, 120)}...` : c.body,
        moderationStatus: c.moderationStatus as 'review' | 'critical',
        queueStatus: (q?.status ?? 'pending') as 'pending' | 'approved' | 'rejected',
        reason: q?.reason || 'Automated policy evaluation',
        rationale: ev?.rationale || q?.reason || 'Held for moderation review.',
        appealText: q?.appealText ?? null,
        appealStatus: q?.appealStatus ?? null,
        createdAt: c.createdAt.toISOString(),
      });
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return items;
  } catch (error) {
    throw wrapModDbError('listAnonymousAuthorFlaggedItems failed', error);
  }
}

export async function submitAnonymousAppeal(input: {
  identityId: string;
  targetType: 'post' | 'comment';
  targetId: string;
  appealText: string;
}): Promise<{ submitted: boolean }> {
  if (!isPostgresConfigured) return memSubmitAnonymousAppeal(input);
  try {
    return await db.transaction(async (tx) => {
      let currentStatus: string | null = null;

      if (input.targetType === 'post') {
        const rows = await tx
          .select({ moderationStatus: posts.moderationStatus })
          .from(posts)
          .where(and(eq(posts.id, input.targetId), eq(posts.identityId, input.identityId)))
          .limit(1);
        currentStatus = rows[0]?.moderationStatus ?? null;
      } else {
        const rows = await tx
          .select({ moderationStatus: comments.moderationStatus })
          .from(comments)
          .where(and(eq(comments.id, input.targetId), eq(comments.identityId, input.identityId)))
          .limit(1);
        currentStatus = rows[0]?.moderationStatus ?? null;
      }

      if (!currentStatus) {
        throw new Error('Item not found for this anonymous identity.');
      }

      if (currentStatus !== 'review' && currentStatus !== 'critical') {
        throw new Error('This item is not eligible for an appeal.');
      }

      const existingQueue = await tx
        .select()
        .from(moderationQueue)
        .where(
          and(
            eq(moderationQueue.targetType, input.targetType),
            eq(moderationQueue.targetId, input.targetId)
          )
        )
        .orderBy(desc(moderationQueue.createdAt))
        .limit(1);

      const q = existingQueue[0];
      if (q) {
        if (q.appealText && q.appealStatus) {
          throw new Error('An appeal has already been submitted for this item.');
        }
        await tx
          .update(moderationQueue)
          .set({
            appealText: input.appealText,
            appealStatus: 'pending',
            status: 'pending',
          })
          .where(eq(moderationQueue.id, q.id));
      } else {
        await tx.insert(moderationQueue).values({
          targetType: input.targetType,
          targetId: input.targetId,
          status: 'pending',
          severity: currentStatus === 'critical' ? 'critical' : 'review',
          reason: 'Author requested review',
          appealText: input.appealText,
          appealStatus: 'pending',
        });
      }

      await tx.insert(moderationEvents).values({
        targetType: input.targetType,
        targetId: input.targetId,
        provider: 'author_appeal',
        outcome: currentStatus === 'critical' ? 'CRITICAL' : 'REVIEW',
        rationale: 'Anonymous author submitted an appeal for moderator evaluation.',
      });

      return { submitted: true };
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Item not found for this anonymous identity.' ||
        error.message === 'This item is not eligible for an appeal.' ||
        error.message === 'An appeal has already been submitted for this item.')
    ) {
      throw error;
    }
    throw wrapModDbError('submitAnonymousAppeal failed', error);
  }
}
