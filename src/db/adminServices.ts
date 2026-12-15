import { and, count, desc, eq, gt, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import {
  memGetAdminMediaRecord,
  memGetExpandedAdminOverview,
  memListAdminAuditLog,
  memListModerationQueueForAdmin,
  memListReportsForAdmin,
  memResolveModerationQueueItem,
  memResolveUserReport,
} from '../../server/memoryFallbackDb.ts';
import { db, isPostgresConfigured } from './index.ts';
import {
  adminActions,
  adminUsers,
  anonymousIdentities,
  anonymousSessions,
  categories,
  comments,
  governorates,
  moderationEvents,
  moderationQueue,
  postMedia,
  postViews,
  posts,
  regionalParticipation,
  reports,
} from './schema.ts';

function wrapAdminDbError(label: string, error: unknown): Error {
  console.error(`${label}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

export interface ExpandedAdminOverview {
  totalIdentities: number;
  temporaryIdentities: number;
  persistentIdentities: number;
  activeSessions: number;
  totalPosts: number;
  safePosts: number;
  reviewPosts: number;
  criticalPosts: number;
  removedPosts: number;
  totalComments: number;
  safeComments: number;
  totalViews: number;
  regionalParticipants: number;
  activeGovernorates: number;
  trendingCategories: {
    slug: string;
    nameEn: string;
    nameFr: string;
    nameAr: string;
    nameTn: string;
    postCount: number;
    totalViews: number;
  }[];
  pendingModeration: number;
  openReports: number;
  pendingAppeals: number;
  totalAppeals: number;
  mediaStorageBytes: number;
  mediaAssetCount: number;
  estimatedBandwidthBytes: number;
  moderationEventCount: number;
  adminActionCount: number;
  dbHealthy: boolean;
}

export interface AdminQueueItemView {
  queueId: string;
  targetType: 'post' | 'comment';
  targetId: string;
  status: 'pending' | 'approved' | 'rejected';
  severity: 'review' | 'critical';
  reason: string;
  appealText: string | null;
  appealStatus: string | null;
  createdAt: string;
  resolvedAt: string | null;
  pseudonym: string;
  titleOrSnippet: string;
  bodyText: string;
  currentModerationStatus: string;
  mediaType: 'video' | 'photo' | null;
  mediaId: string | null;
  hasThumbnail: boolean;
  categorySlug: string | null;
  governorateSlug: string | null;
  latestAiRationale: string | null;
}

export interface AdminReportItemView {
  reportId: string;
  targetType: 'post' | 'comment';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt: string;
  targetTitleOrSnippet: string;
  targetPseudonym: string;
  targetModerationStatus: string;
}

export interface AdminAuditLogEntry {
  id: string;
  adminEmail: string;
  adminRole: string;
  actionType: string;
  targetType: string;
  targetId: string;
  notes: string;
  createdAt: string;
}

export async function getExpandedAdminOverview(): Promise<ExpandedAdminOverview> {
  if (!isPostgresConfigured) return memGetExpandedAdminOverview();
  try {
    const now = new Date();

    const [idRows, sessRows, postRows, commentRows, viewsRows, regionalRows, reportRows, queueRows, mediaRows, bwRows, eventRows, actionRows, catRows] =
      await Promise.all([
        db
          .select({
            total: count(),
            temp: sql<number>`COUNT(*) FILTER (WHERE ${anonymousIdentities.mode} = 'temporary')::int`,
            pers: sql<number>`COUNT(*) FILTER (WHERE ${anonymousIdentities.mode} = 'persistent')::int`,
          })
          .from(anonymousIdentities),
        db
          .select({ value: count() })
          .from(anonymousSessions)
          .where(and(isNull(anonymousSessions.revokedAt), gt(anonymousSessions.expiresAt, now))),
        db
          .select({
            total: count(),
            safe: sql<number>`COUNT(*) FILTER (WHERE ${posts.moderationStatus} = 'safe')::int`,
            review: sql<number>`COUNT(*) FILTER (WHERE ${posts.moderationStatus} = 'review')::int`,
            critical: sql<number>`COUNT(*) FILTER (WHERE ${posts.moderationStatus} = 'critical')::int`,
            removed: sql<number>`COUNT(*) FILTER (WHERE ${posts.moderationStatus} = 'removed')::int`,
          })
          .from(posts),
        db
          .select({
            total: count(),
            safe: sql<number>`COUNT(*) FILTER (WHERE ${comments.moderationStatus} = 'safe')::int`,
          })
          .from(comments),
        db.select({ value: count() }).from(postViews),
        db
          .select({
            total: count(),
            activeGovs: sql<number>`COUNT(DISTINCT ${regionalParticipation.governorateId})::int`,
          })
          .from(regionalParticipation),
        db
          .select({ value: count() })
          .from(reports)
          .where(eq(reports.status, 'open')),
        db
          .select({
            pendingMod: sql<number>`COUNT(*) FILTER (WHERE ${moderationQueue.status} = 'pending')::int`,
            pendingAppeals: sql<number>`COUNT(*) FILTER (WHERE ${moderationQueue.appealStatus} = 'pending')::int`,
            totalAppeals: sql<number>`COUNT(*) FILTER (WHERE ${moderationQueue.appealText} IS NOT NULL)::int`,
          })
          .from(moderationQueue),
        db
          .select({
            totalBytes: sql<number>`COALESCE(SUM(${postMedia.fileSizeBytes}), 0)::bigint`,
            assetCount: count(),
          })
          .from(postMedia),
        db
          .select({
            estBytes: sql<number>`COALESCE(SUM(${posts.viewCount}::bigint * ${postMedia.fileSizeBytes}::bigint), 0)::bigint`,
          })
          .from(postMedia)
          .innerJoin(posts, eq(postMedia.postId, posts.id)),
        db.select({ value: count() }).from(moderationEvents),
        db.select({ value: count() }).from(adminActions),
        db
          .select({
            slug: categories.slug,
            nameEn: categories.nameEn,
            nameFr: categories.nameFr,
            nameAr: categories.nameAr,
            nameTn: categories.nameTn,
            postCount: sql<number>`COUNT(${posts.id})::int`,
            totalViews: sql<number>`COALESCE(SUM(${posts.viewCount}), 0)::int`,
          })
          .from(categories)
          .leftJoin(posts, and(eq(posts.categoryId, categories.id), eq(posts.moderationStatus, 'safe')))
          .groupBy(categories.id)
          .orderBy(desc(sql`COUNT(${posts.id})`), desc(sql`COALESCE(SUM(${posts.viewCount}), 0)`))
          .limit(5),
      ]);

    return {
      totalIdentities: Number(idRows[0]?.total ?? 0),
      temporaryIdentities: Number(idRows[0]?.temp ?? 0),
      persistentIdentities: Number(idRows[0]?.pers ?? 0),
      activeSessions: Number(sessRows[0]?.value ?? 0),
      totalPosts: Number(postRows[0]?.total ?? 0),
      safePosts: Number(postRows[0]?.safe ?? 0),
      reviewPosts: Number(postRows[0]?.review ?? 0),
      criticalPosts: Number(postRows[0]?.critical ?? 0),
      removedPosts: Number(postRows[0]?.removed ?? 0),
      totalComments: Number(commentRows[0]?.total ?? 0),
      safeComments: Number(commentRows[0]?.safe ?? 0),
      totalViews: Number(viewsRows[0]?.value ?? 0),
      regionalParticipants: Number(regionalRows[0]?.total ?? 0),
      activeGovernorates: Number(regionalRows[0]?.activeGovs ?? 0),
      trendingCategories: catRows.map((c) => ({
        slug: c.slug,
        nameEn: c.nameEn,
        nameFr: c.nameFr,
        nameAr: c.nameAr,
        nameTn: c.nameTn,
        postCount: Number(c.postCount ?? 0),
        totalViews: Number(c.totalViews ?? 0),
      })),
      pendingModeration: Number(queueRows[0]?.pendingMod ?? 0),
      openReports: Number(reportRows[0]?.value ?? 0),
      pendingAppeals: Number(queueRows[0]?.pendingAppeals ?? 0),
      totalAppeals: Number(queueRows[0]?.totalAppeals ?? 0),
      mediaStorageBytes: Number(mediaRows[0]?.totalBytes ?? 0),
      mediaAssetCount: Number(mediaRows[0]?.assetCount ?? 0),
      estimatedBandwidthBytes: Number(bwRows[0]?.estBytes ?? 0),
      moderationEventCount: Number(eventRows[0]?.value ?? 0),
      adminActionCount: Number(actionRows[0]?.value ?? 0),
      dbHealthy: true,
    };
  } catch (error) {
    throw wrapAdminDbError('getExpandedAdminOverview failed', error);
  }
}

export async function listModerationQueueForAdmin(
  filter: 'pending' | 'appeals' | 'all' = 'pending'
): Promise<AdminQueueItemView[]> {
  if (!isPostgresConfigured) return memListModerationQueueForAdmin(filter);
  try {
    const condition =
      filter === 'pending'
        ? eq(moderationQueue.status, 'pending')
        : filter === 'appeals'
        ? isNotNull(moderationQueue.appealText)
        : undefined;

    const rows = await db
      .select()
      .from(moderationQueue)
      .where(condition)
      .orderBy(desc(moderationQueue.createdAt))
      .limit(50);

    if (rows.length === 0) return [];

    const postIds = rows.filter((r) => r.targetType === 'post').map((r) => r.targetId);
    const commentIds = rows.filter((r) => r.targetType === 'comment').map((r) => r.targetId);
    const allTargetIds = rows.map((r) => r.targetId);

    const [postRows, commentRows, eventRows] = await Promise.all([
      postIds.length > 0
        ? db
            .select({
              id: posts.id,
              title: posts.title,
              description: posts.description,
              mediaType: posts.mediaType,
              moderationStatus: posts.moderationStatus,
              pseudonym: anonymousIdentities.pseudonym,
              catSlug: categories.slug,
              govSlug: governorates.slug,
              mediaId: postMedia.id,
              thumbnailKey: postMedia.thumbnailKey,
            })
            .from(posts)
            .innerJoin(anonymousIdentities, eq(posts.identityId, anonymousIdentities.id))
            .innerJoin(categories, eq(posts.categoryId, categories.id))
            .leftJoin(governorates, eq(posts.governorateId, governorates.id))
            .leftJoin(postMedia, eq(postMedia.postId, posts.id))
            .where(inArray(posts.id, postIds))
        : Promise.resolve([]),
      commentIds.length > 0
        ? db
            .select({
              id: comments.id,
              body: comments.body,
              moderationStatus: comments.moderationStatus,
              pseudonym: anonymousIdentities.pseudonym,
            })
            .from(comments)
            .innerJoin(anonymousIdentities, eq(comments.identityId, anonymousIdentities.id))
            .where(inArray(comments.id, commentIds))
        : Promise.resolve([]),
      db
        .select()
        .from(moderationEvents)
        .where(inArray(moderationEvents.targetId, allTargetIds))
        .orderBy(desc(moderationEvents.createdAt)),
    ]);

    const postMap = new Map(postRows.map((p) => [p.id, p]));
    const commentMap = new Map(commentRows.map((c) => [c.id, c]));
    const rationaleMap = new Map<string, string>();
    for (const ev of eventRows) {
      const k = `${ev.targetType}:${ev.targetId}`;
      if (!rationaleMap.has(k) && ev.rationale) {
        rationaleMap.set(k, ev.rationale);
      }
    }

    return rows.map((r) => {
      if (r.targetType === 'post') {
        const p = postMap.get(r.targetId);
        return {
          queueId: r.id,
          targetType: 'post',
          targetId: r.targetId,
          status: r.status as 'pending' | 'approved' | 'rejected',
          severity: r.severity as 'review' | 'critical',
          reason: r.reason,
          appealText: r.appealText,
          appealStatus: r.appealStatus,
          createdAt: r.createdAt.toISOString(),
          resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
          pseudonym: p?.pseudonym ?? 'deleted_author',
          titleOrSnippet: p?.title ?? '(Removed publication)',
          bodyText: p?.description ?? '',
          currentModerationStatus: p?.moderationStatus ?? 'removed',
          mediaType: (p?.mediaType as 'video' | 'photo' | undefined) ?? null,
          mediaId: p?.mediaId ?? null,
          hasThumbnail: Boolean(p?.thumbnailKey),
          categorySlug: p?.catSlug ?? null,
          governorateSlug: p?.govSlug ?? null,
          latestAiRationale: rationaleMap.get(`post:${r.targetId}`) ?? null,
        };
      }

      const c = commentMap.get(r.targetId);
      return {
        queueId: r.id,
        targetType: 'comment',
        targetId: r.targetId,
        status: r.status as 'pending' | 'approved' | 'rejected',
        severity: r.severity as 'review' | 'critical',
        reason: r.reason,
        appealText: r.appealText,
        appealStatus: r.appealStatus,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
        pseudonym: c?.pseudonym ?? 'deleted_author',
        titleOrSnippet: c?.body ? (c.body.length > 100 ? `${c.body.slice(0, 100)}...` : c.body) : '(Removed comment)',
        bodyText: c?.body ?? '',
        currentModerationStatus: c?.moderationStatus ?? 'removed',
        mediaType: null,
        mediaId: null,
        hasThumbnail: false,
        categorySlug: null,
        governorateSlug: null,
        latestAiRationale: rationaleMap.get(`comment:${r.targetId}`) ?? null,
      };
    });
  } catch (error) {
    throw wrapAdminDbError('listModerationQueueForAdmin failed', error);
  }
}

export async function resolveModerationQueueItem(input: {
  adminUserId: number;
  queueId: string;
  decision: 'approve_safe' | 'hold_review' | 'restrict_critical' | 'remove';
  notes: string;
}): Promise<{ resolved: boolean; nextModerationStatus: string }> {
  if (!isPostgresConfigured) return memResolveModerationQueueItem(input);
  try {
    return await db.transaction(async (tx) => {
      const qRows = await tx
        .select()
        .from(moderationQueue)
        .where(eq(moderationQueue.id, input.queueId))
        .limit(1);

      const q = qRows[0];
      if (!q) {
        throw new Error('Moderation queue entry not found.');
      }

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

      if (q.targetType === 'post') {
        await tx
          .update(posts)
          .set({ moderationStatus: nextModStatus, updatedAt: new Date() })
          .where(eq(posts.id, q.targetId));

        if (nextModStatus === 'safe') {
          await tx
            .update(postMedia)
            .set({ processingStatus: 'ready' })
            .where(eq(postMedia.postId, q.targetId));
        } else if (nextModStatus === 'critical' || nextModStatus === 'removed') {
          await tx
            .update(postMedia)
            .set({ processingStatus: 'quarantined' })
            .where(eq(postMedia.postId, q.targetId));
        }
      } else {
        const updatedComments = await tx
          .update(comments)
          .set({ moderationStatus: nextModStatus })
          .where(eq(comments.id, q.targetId))
          .returning({ postId: comments.postId });

        if (updatedComments[0]) {
          const postId = updatedComments[0].postId;
          await tx
            .update(posts)
            .set({
              commentCount: sql`(SELECT COUNT(*)::int FROM comments WHERE post_id = ${postId} AND moderation_status = 'safe')`,
              updatedAt: new Date(),
            })
            .where(eq(posts.id, postId));
        }
      }

      const nextAppealStatus = q.appealText
        ? input.decision === 'approve_safe'
          ? 'approved'
          : input.decision === 'hold_review'
          ? 'pending'
          : 'rejected'
        : q.appealStatus;

      await tx
        .update(moderationQueue)
        .set({
          status: nextQueueStatus,
          appealStatus: nextAppealStatus,
          resolvedAt: nextQueueStatus === 'pending' ? null : new Date(),
        })
        .where(eq(moderationQueue.id, q.id));

      await tx.insert(moderationEvents).values({
        targetType: q.targetType,
        targetId: q.targetId,
        provider: 'human_admin',
        outcome: eventOutcome,
        rationale: input.notes || `Admin decision: ${input.decision}`,
      });

      await tx.insert(adminActions).values({
        adminUserId: input.adminUserId,
        actionType: `moderation_${input.decision}`,
        targetType: q.targetType,
        targetId: q.targetId,
        notes: input.notes,
      });

      return { resolved: true, nextModerationStatus: nextModStatus };
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Moderation queue entry not found.') {
      throw error;
    }
    throw wrapAdminDbError('resolveModerationQueueItem failed', error);
  }
}

export async function listReportsForAdmin(
  statusFilter: 'open' | 'all' = 'open'
): Promise<AdminReportItemView[]> {
  if (!isPostgresConfigured) return memListReportsForAdmin(statusFilter);
  try {
    const condition = statusFilter === 'open' ? eq(reports.status, 'open') : undefined;
    const rows = await db
      .select()
      .from(reports)
      .where(condition)
      .orderBy(desc(reports.createdAt))
      .limit(50);

    if (rows.length === 0) return [];

    const postIds = rows.filter((r) => r.targetType === 'post').map((r) => r.targetId);
    const commentIds = rows.filter((r) => r.targetType === 'comment').map((r) => r.targetId);

    const [postRows, commentRows] = await Promise.all([
      postIds.length > 0
        ? db
            .select({
              id: posts.id,
              title: posts.title,
              moderationStatus: posts.moderationStatus,
              pseudonym: anonymousIdentities.pseudonym,
            })
            .from(posts)
            .innerJoin(anonymousIdentities, eq(posts.identityId, anonymousIdentities.id))
            .where(inArray(posts.id, postIds))
        : Promise.resolve([]),
      commentIds.length > 0
        ? db
            .select({
              id: comments.id,
              body: comments.body,
              moderationStatus: comments.moderationStatus,
              pseudonym: anonymousIdentities.pseudonym,
            })
            .from(comments)
            .innerJoin(anonymousIdentities, eq(comments.identityId, anonymousIdentities.id))
            .where(inArray(comments.id, commentIds))
        : Promise.resolve([]),
    ]);

    const postMap = new Map(postRows.map((p) => [p.id, p]));
    const commentMap = new Map(commentRows.map((c) => [c.id, c]));

    return rows.map((r) => {
      if (r.targetType === 'post') {
        const p = postMap.get(r.targetId);
        return {
          reportId: r.id,
          targetType: 'post',
          targetId: r.targetId,
          reason: r.reason,
          details: r.details,
          status: r.status as 'open' | 'reviewed' | 'dismissed',
          createdAt: r.createdAt.toISOString(),
          targetTitleOrSnippet: p?.title ?? '(Removed publication)',
          targetPseudonym: p?.pseudonym ?? 'deleted_author',
          targetModerationStatus: p?.moderationStatus ?? 'removed',
        };
      }
      const c = commentMap.get(r.targetId);
      return {
        reportId: r.id,
        targetType: 'comment',
        targetId: r.targetId,
        reason: r.reason,
        details: r.details,
        status: r.status as 'open' | 'reviewed' | 'dismissed',
        createdAt: r.createdAt.toISOString(),
        targetTitleOrSnippet: c?.body ? (c.body.length > 100 ? `${c.body.slice(0, 100)}...` : c.body) : '(Removed comment)',
        targetPseudonym: c?.pseudonym ?? 'deleted_author',
        targetModerationStatus: c?.moderationStatus ?? 'removed',
      };
    });
  } catch (error) {
    throw wrapAdminDbError('listReportsForAdmin failed', error);
  }
}

export async function resolveUserReport(input: {
  adminUserId: number;
  reportId: string;
  action: 'dismiss' | 'hold_review' | 'remove_content';
  notes: string;
}): Promise<{ resolved: boolean }> {
  if (!isPostgresConfigured) return memResolveUserReport(input);
  try {
    return await db.transaction(async (tx) => {
      const rRows = await tx
        .select()
        .from(reports)
        .where(eq(reports.id, input.reportId))
        .limit(1);

      const rep = rRows[0];
      if (!rep) {
        throw new Error('Report not found.');
      }

      const nextReportStatus = input.action === 'dismiss' ? 'dismissed' : 'reviewed';
      await tx
        .update(reports)
        .set({ status: nextReportStatus })
        .where(eq(reports.id, rep.id));

      if (input.action === 'hold_review' || input.action === 'remove_content') {
        const nextModStatus = input.action === 'hold_review' ? 'review' : 'removed';
        if (rep.targetType === 'post') {
          await tx
            .update(posts)
            .set({ moderationStatus: nextModStatus, updatedAt: new Date() })
            .where(eq(posts.id, rep.targetId));
        } else {
          const updatedComments = await tx
            .update(comments)
            .set({ moderationStatus: nextModStatus })
            .where(eq(comments.id, rep.targetId))
            .returning({ postId: comments.postId });

          if (updatedComments[0]) {
            const postId = updatedComments[0].postId;
            await tx
              .update(posts)
              .set({
                commentCount: sql`(SELECT COUNT(*)::int FROM comments WHERE post_id = ${postId} AND moderation_status = 'safe')`,
                updatedAt: new Date(),
              })
              .where(eq(posts.id, postId));
          }
        }

        await tx.insert(moderationEvents).values({
          targetType: rep.targetType,
          targetId: rep.targetId,
          provider: 'human_admin',
          outcome: input.action === 'hold_review' ? 'REVIEW' : 'CRITICAL',
          rationale: input.notes || `Report resolution: ${input.action}`,
        });
      }

      await tx.insert(adminActions).values({
        adminUserId: input.adminUserId,
        actionType: `report_${input.action}`,
        targetType: rep.targetType,
        targetId: rep.targetId,
        notes: input.notes,
      });

      return { resolved: true };
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Report not found.') {
      throw error;
    }
    throw wrapAdminDbError('resolveUserReport failed', error);
  }
}

export async function listAdminAuditLog(limit = 30): Promise<AdminAuditLogEntry[]> {
  if (!isPostgresConfigured) return memListAdminAuditLog(limit);
  try {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const rows = await db
      .select({
        id: adminActions.id,
        actionType: adminActions.actionType,
        targetType: adminActions.targetType,
        targetId: adminActions.targetId,
        notes: adminActions.notes,
        createdAt: adminActions.createdAt,
        adminEmail: adminUsers.email,
        adminRole: adminUsers.role,
      })
      .from(adminActions)
      .innerJoin(adminUsers, eq(adminActions.adminUserId, adminUsers.id))
      .orderBy(desc(adminActions.createdAt))
      .limit(safeLimit);

    return rows.map((r) => ({
      id: r.id,
      adminEmail: r.adminEmail,
      adminRole: r.adminRole,
      actionType: r.actionType,
      targetType: r.targetType,
      targetId: r.targetId,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    throw wrapAdminDbError('listAdminAuditLog failed', error);
  }
}

export async function getAdminMediaRecord(mediaId: string): Promise<{
  storageKey: string;
  thumbnailKey: string | null;
  mimeType: string;
} | null> {
  if (!isPostgresConfigured) return memGetAdminMediaRecord(mediaId);
  try {
    const rows = await db
      .select({
        storageKey: postMedia.storageKey,
        thumbnailKey: postMedia.thumbnailKey,
        mimeType: postMedia.mimeType,
      })
      .from(postMedia)
      .where(eq(postMedia.id, mediaId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    throw wrapAdminDbError('getAdminMediaRecord failed', error);
  }
}
