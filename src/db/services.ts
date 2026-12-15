import { and, count, eq, gt, isNull, sql } from 'drizzle-orm';
import {
  memAuthorizeAdminUser,
  memCreateComment,
  memCreateReport,
  memIncrementPostView,
  memRecordAnonymousParticipation,
} from '../../server/memoryFallbackDb.ts';
import type { AgeGroup } from '../types/tgz.ts';
import { db, isPostgresConfigured } from './index.ts';
import { noteParticipationBatchQueued } from './mapServices.ts';
import {
  adminActions,
  adminUsers,
  anonymousIdentities,
  anonymousSessions,
  categories,
  comments,
  contentTags,
  governorates,
  moderationEvents,
  moderationQueue,
  postMedia,
  postViews,
  posts,
  regionalParticipation,
  reports,
} from './schema.ts';

function dbError(label: string, error: unknown): Error {
  console.error(`${label}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

// 1. Secure Anonymous Regional Participation (never links governorate to real identity or IP)
export async function recordAnonymousParticipation(
  governorateSlug: string,
  sessionDigest: string,
  ageGroup: AgeGroup | null = null
): Promise<{ governorateSlug: string; ageGroup: AgeGroup | null; recorded: boolean }> {
  if (!isPostgresConfigured) {
    const res = await memRecordAnonymousParticipation(governorateSlug, sessionDigest, ageGroup);
    noteParticipationBatchQueued();
    return res;
  }
  try {
    const res = await db.transaction(async (tx) => {
      const govRows = await tx
        .select({ id: governorates.id, slug: governorates.slug })
        .from(governorates)
        .where(eq(governorates.slug, governorateSlug))
        .limit(1);

      const gov = govRows[0];
      if (!gov) {
        throw new Error('Governorate not found.');
      }

      await tx
        .insert(regionalParticipation)
        .values({
          governorateId: gov.id,
          sessionDigest,
          ageGroup,
        })
        .onConflictDoUpdate({
          target: regionalParticipation.sessionDigest,
          set: {
            governorateId: gov.id,
            ageGroup,
            updatedAt: new Date(),
          },
        });

      return { governorateSlug: gov.slug, ageGroup, recorded: true };
    });
    noteParticipationBatchQueued();
    return res;
  } catch (error) {
    if (error instanceof Error && error.message === 'Governorate not found.') {
      throw error;
    }
    throw dbError('recordAnonymousParticipation failed', error);
  }
}

// 2. Secure Transactional Publication Creation
export async function createPublication(input: {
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
}): Promise<{ postId: string }> {
  try {
    return await db.transaction(async (tx) => {
      const catRows = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(and(eq(categories.slug, input.categorySlug), eq(categories.isActive, true)))
        .limit(1);

      if (!catRows[0]) {
        throw new Error('Invalid or inactive category.');
      }

      let governorateId: number | null = null;
      if (input.governorateSlug) {
        const govRows = await tx
          .select({ id: governorates.id })
          .from(governorates)
          .where(eq(governorates.slug, input.governorateSlug))
          .limit(1);
        if (!govRows[0]) {
          throw new Error('Invalid governorate.');
        }
        governorateId = govRows[0].id;
      }

      const [createdPost] = await tx
        .insert(posts)
        .values({
          identityId: input.identityId,
          categoryId: catRows[0].id,
          governorateId,
          mediaType: input.mediaType,
          title: input.title,
          description: input.description,
          moderationStatus: 'pending',
        })
        .returning({ id: posts.id });

      await tx.insert(postMedia).values({
        postId: createdPost.id,
        mediaType: input.mediaType,
        storageKey: input.storageKey,
        thumbnailKey: input.thumbnailKey,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileSizeBytes,
        durationSec: input.durationSec,
        exifStripped: input.mediaType === 'photo',
        processingStatus: input.mediaType === 'video' ? 'processing' : 'ready',
      });

      const cleanTags = Array.from(
        new Set(
          input.tags
            .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
            .filter((t) => t.length >= 2 && t.length <= 32)
        )
      ).slice(0, 8);

      if (cleanTags.length > 0) {
        await tx
          .insert(contentTags)
          .values(cleanTags.map((tag) => ({ postId: createdPost.id, tag })))
          .onConflictDoNothing();
      }

      return { postId: createdPost.id };
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Invalid or inactive category.' || error.message === 'Invalid governorate.')
    ) {
      throw error;
    }
    throw dbError('createPublication failed', error);
  }
}

// 3. Secure Comment Creation with AI Moderation & Atomic Counter Update
export async function createComment(input: {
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
  if (!isPostgresConfigured) return memCreateComment(input);
  const moderationStatus: 'safe' | 'review' | 'critical' =
    input.moderation.outcome === 'SAFE'
      ? 'safe'
      : input.moderation.outcome === 'REVIEW'
      ? 'review'
      : 'critical';

  try {
    return await db.transaction(async (tx) => {
      const existingPost = await tx
        .select({ id: posts.id })
        .from(posts)
        .where(and(eq(posts.id, input.postId), eq(posts.moderationStatus, 'safe')))
        .limit(1);

      if (!existingPost[0]) {
        throw new Error('Post not found or unavailable.');
      }

      const [created] = await tx
        .insert(comments)
        .values({
          postId: input.postId,
          identityId: input.identityId,
          parentCommentId: input.parentCommentId,
          body: input.body,
          moderationStatus,
        })
        .returning({ id: comments.id });

      if (moderationStatus === 'safe') {
        await tx
          .update(posts)
          .set({ commentCount: sql`${posts.commentCount} + 1`, updatedAt: new Date() })
          .where(eq(posts.id, input.postId));
      }

      await tx.insert(moderationEvents).values({
        targetType: 'comment',
        targetId: created.id,
        provider: input.moderation.provider,
        outcome: input.moderation.outcome,
        rationale: input.moderation.rationale,
      });

      if (input.moderation.outcome === 'REVIEW' || input.moderation.outcome === 'CRITICAL') {
        const reasonSummary =
          input.moderation.categories.length > 0
            ? input.moderation.categories.join(', ')
            : input.moderation.rationale;
        await tx.insert(moderationQueue).values({
          targetType: 'comment',
          targetId: created.id,
          status: 'pending',
          severity: input.moderation.outcome === 'CRITICAL' ? 'critical' : 'review',
          reason: reasonSummary.slice(0, 240),
        });
      }

      return { commentId: created.id, moderationStatus };
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Post not found or unavailable.') {
      throw error;
    }
    throw dbError('createComment failed', error);
  }
}

// 4. Deduplicated Anti-Manipulation View Counter
export async function incrementPostView(
  postId: string,
  viewerSessionDigest: string
): Promise<{ counted: boolean }> {
  if (!isPostgresConfigured) return memIncrementPostView(postId, viewerSessionDigest);
  const viewedDate = new Date().toISOString().slice(0, 10);
  try {
    return await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(postViews)
        .values({
          postId,
          viewerSessionDigest,
          viewedDate,
        })
        .onConflictDoNothing()
        .returning({ id: postViews.id });

      if (inserted.length === 0) {
        return { counted: false };
      }

      await tx
        .update(posts)
        .set({ viewCount: sql`${posts.viewCount} + 1` })
        .where(eq(posts.id, postId));

      return { counted: true };
    });
  } catch (error) {
    throw dbError('incrementPostView failed', error);
  }
}

// 5. Secure Reporting & Moderation Queue Escalation
export async function createReport(input: {
  targetType: 'post' | 'comment';
  targetId: string;
  reporterIdentityId: string | null;
  reason: string;
  details: string;
}): Promise<{ reportId: string }> {
  if (!isPostgresConfigured) return memCreateReport(input);
  try {
    return await db.transaction(async (tx) => {
      const [createdReport] = await tx
        .insert(reports)
        .values({
          targetType: input.targetType,
          targetId: input.targetId,
          reporterIdentityId: input.reporterIdentityId,
          reason: input.reason,
          details: input.details,
          status: 'open',
        })
        .returning({ id: reports.id });

      await tx.insert(moderationQueue).values({
        targetType: input.targetType,
        targetId: input.targetId,
        status: 'pending',
        severity: 'review',
        reason: input.reason,
      });

      return { reportId: createdReport.id };
    });
  } catch (error) {
    throw dbError('createReport failed', error);
  }
}

// 6. Audited Moderation Status Update (Admin Only)
export async function updateModerationStatus(input: {
  adminUserId: number;
  targetType: 'post' | 'comment';
  targetId: string;
  outcome: 'SAFE' | 'REVIEW' | 'CRITICAL';
  notes: string;
}): Promise<{ updated: boolean }> {
  const nextStatus =
    input.outcome === 'SAFE' ? 'safe' : input.outcome === 'REVIEW' ? 'review' : 'critical';

  try {
    return await db.transaction(async (tx) => {
      if (input.targetType === 'post') {
        await tx
          .update(posts)
          .set({ moderationStatus: nextStatus, updatedAt: new Date() })
          .where(eq(posts.id, input.targetId));
      } else {
        const updatedRows = await tx
          .update(comments)
          .set({ moderationStatus: nextStatus })
          .where(eq(comments.id, input.targetId))
          .returning({ postId: comments.postId });
        if (updatedRows[0]) {
          const postId = updatedRows[0].postId;
          await tx
            .update(posts)
            .set({
              commentCount: sql`(SELECT COUNT(*)::int FROM comments WHERE post_id = ${postId} AND moderation_status = 'safe')`,
              updatedAt: new Date(),
            })
            .where(eq(posts.id, postId));
        }
      }

      await tx
        .update(moderationQueue)
        .set({
          status: input.outcome === 'SAFE' ? 'approved' : 'rejected',
          resolvedAt: new Date(),
        })
        .where(and(eq(moderationQueue.targetType, input.targetType), eq(moderationQueue.targetId, input.targetId)));

      await tx.insert(moderationEvents).values({
        targetType: input.targetType,
        targetId: input.targetId,
        provider: 'human_admin',
        outcome: input.outcome,
        rationale: input.notes,
      });

      await tx.insert(adminActions).values({
        adminUserId: input.adminUserId,
        actionType: `moderation_${nextStatus}`,
        targetType: input.targetType,
        targetId: input.targetId,
        notes: input.notes,
      });

      return { updated: true };
    });
  } catch (error) {
    throw dbError('updateModerationStatus failed', error);
  }
}

// 7. Firebase Admin Verification & Atomic First-Run Claim
export async function authorizeAdminUser(uid: string, email: string): Promise<{
  id: number;
  uid: string;
  email: string;
  role: string;
} | null> {
  if (!isPostgresConfigured) return memAuthorizeAdminUser(uid, email);
  try {
    return await db.transaction(async (tx) => {
      const existingByUid = await tx
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.uid, uid))
        .limit(1);

      if (existingByUid[0]) {
        if (!existingByUid[0].isActive) return null;
        await tx
          .update(adminUsers)
          .set({ email, lastLoginAt: new Date() })
          .where(eq(adminUsers.id, existingByUid[0].id));
        return existingByUid[0];
      }

      const [totalAdmins] = await tx.select({ value: count() }).from(adminUsers);
      const envAdminEmail = process.env['TGZ_ADMIN_EMAIL']?.trim().toLowerCase();

      if (Number(totalAdmins?.value ?? 0) === 0 || (envAdminEmail && email.toLowerCase() === envAdminEmail)) {
        const [claimed] = await tx
          .insert(adminUsers)
          .values({
            uid,
            email,
            role: 'super_admin',
            isActive: true,
          })
          .onConflictDoUpdate({
            target: adminUsers.uid,
            set: { email, lastLoginAt: new Date() },
          })
          .returning();
        return claimed;
      }

      return null;
    });
  } catch (error) {
    throw dbError('authorizeAdminUser failed', error);
  }
}

// 8. Aggregate-Only Platform Overview (Strictly zero PII or recovery secrets)
export async function getAdminAggregateOverview(): Promise<{
  totalIdentities: number;
  activeSessions: number;
  totalPosts: number;
  totalComments: number;
  totalViews: number;
  regionalParticipants: number;
  openReports: number;
  pendingModeration: number;
}> {
  try {
    const now = new Date();
    const [identitiesCount] = await db.select({ value: count() }).from(anonymousIdentities);
    const [sessionsCount] = await db
      .select({ value: count() })
      .from(anonymousSessions)
      .where(and(isNull(anonymousSessions.revokedAt), gt(anonymousSessions.expiresAt, now)));
    const [postsCount] = await db.select({ value: count() }).from(posts);
    const [commentsCount] = await db.select({ value: count() }).from(comments);
    const [viewsCount] = await db.select({ value: count() }).from(postViews);
    const [regionalCount] = await db.select({ value: count() }).from(regionalParticipation);
    const [reportsCount] = await db
      .select({ value: count() })
      .from(reports)
      .where(eq(reports.status, 'open'));
    const [queueCount] = await db
      .select({ value: count() })
      .from(moderationQueue)
      .where(eq(moderationQueue.status, 'pending'));

    return {
      totalIdentities: Number(identitiesCount?.value ?? 0),
      activeSessions: Number(sessionsCount?.value ?? 0),
      totalPosts: Number(postsCount?.value ?? 0),
      totalComments: Number(commentsCount?.value ?? 0),
      totalViews: Number(viewsCount?.value ?? 0),
      regionalParticipants: Number(regionalCount?.value ?? 0),
      openReports: Number(reportsCount?.value ?? 0),
      pendingModeration: Number(queueCount?.value ?? 0),
    };
  } catch (error) {
    throw dbError('getAdminAggregateOverview failed', error);
  }
}
