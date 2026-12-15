import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from 'drizzle-orm';
import { signMediaUrl } from '../../server/mediaStorage.ts';
import type { ModerationVerdict } from '../../server/moderationProvider.ts';
import {
  memGetCategoryPostCounts,
  memGetMediaRecordForDelivery,
  memGetPublicPostDetail,
  memGetPublicProfileByPseudonym,
  memListPublicPosts,
  memPublishPostWithModeration,
} from '../../server/memoryFallbackDb.ts';
import type { PublicUserProfile } from '../types/tgz.ts';
import { db, isPostgresConfigured } from './index.ts';
import {
  anonymousIdentities,
  categories,
  comments,
  contentTags,
  governorates,
  moderationEvents,
  moderationQueue,
  postMedia,
  posts,
} from './schema.ts';

function wrapFeedDbError(label: string, error: unknown): Error {
  console.error(`${label}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

export interface PublicPostSummary {
  id: string;
  mediaType: 'video' | 'photo';
  title: string;
  description: string;
  pseudonym: string;
  category: {
    slug: string;
    nameEn: string;
    nameFr: string;
    nameAr: string;
    nameTn: string;
  };
  governorate: {
    slug: string;
    nameEn: string;
    nameFr: string;
    nameAr: string;
    nameTn: string;
  } | null;
  media: {
    id: string;
    mimeType: string;
    fileSizeBytes: number;
    durationSec: number | null;
    exifStripped: boolean;
    processingStatus: string;
    mediaUrl: string;
    thumbnailUrl: string | null;
  };
  tags: string[];
  viewCount: number;
  commentCount: number;
  createdAt: string;
}

export interface PublicCommentNode {
  id: string;
  postId: string;
  parentCommentId: string | null;
  pseudonym: string;
  body: string;
  createdAt: string;
  replies: PublicCommentNode[];
}

export async function publishPostWithModeration(input: {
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
  if (!isPostgresConfigured) return memPublishPostWithModeration(input);
  const moderationStatus: 'safe' | 'review' | 'critical' =
    input.moderation.outcome === 'SAFE'
      ? 'safe'
      : input.moderation.outcome === 'REVIEW'
      ? 'review'
      : 'critical';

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
          moderationStatus,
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
        exifStripped: true,
        processingStatus: input.moderation.outcome === 'CRITICAL' ? 'quarantined' : 'ready',
      });

      const cleanTags = Array.from(
        new Set(
          input.tags
            .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
            .filter((t) => t.length >= 2 && t.length <= 32 && /^[a-z0-9_\u0600-\u06ff-]+$/i.test(t))
        )
      ).slice(0, 8);

      if (cleanTags.length > 0) {
        await tx
          .insert(contentTags)
          .values(cleanTags.map((tag) => ({ postId: createdPost.id, tag })))
          .onConflictDoNothing();
      }

      await tx.insert(moderationEvents).values({
        targetType: 'post',
        targetId: createdPost.id,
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
          targetType: 'post',
          targetId: createdPost.id,
          status: 'pending',
          severity: input.moderation.outcome === 'CRITICAL' ? 'critical' : 'review',
          reason: reasonSummary.slice(0, 240),
        });
      }

      return { postId: createdPost.id, moderationStatus };
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Invalid or inactive category.' || error.message === 'Invalid governorate.')
    ) {
      throw error;
    }
    throw wrapFeedDbError('publishPostWithModeration failed', error);
  }
}

export async function listPublicPosts(filters: {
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
  if (!isPostgresConfigured) return memListPublicPosts(filters);
  try {
    const conditions = [eq(posts.moderationStatus, 'safe')];

    if (filters.mediaType === 'video' || filters.mediaType === 'photo') {
      conditions.push(eq(posts.mediaType, filters.mediaType));
    }

    if (filters.categorySlug) {
      conditions.push(eq(categories.slug, filters.categorySlug));
    }

    if (filters.governorateSlug) {
      conditions.push(eq(governorates.slug, filters.governorateSlug));
    }

    if (filters.tag && filters.tag.trim().length > 0) {
      const cleanTag = filters.tag.trim().toLowerCase().replace(/^#/, '');
      conditions.push(
        sql`EXISTS (SELECT 1 FROM content_tags ct WHERE ct.post_id = ${posts.id} AND ct.tag = ${cleanTag})`
      );
    }

    if (filters.date === 'today') {
      conditions.push(gte(posts.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));
    } else if (filters.date === 'week') {
      conditions.push(gte(posts.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)));
    }

    if (filters.q && filters.q.trim().length > 0) {
      const pattern = `%${filters.q.trim().slice(0, 80)}%`;
      const searchCond = or(ilike(posts.title, pattern), ilike(posts.description, pattern));
      if (searchCond) conditions.push(searchCond);
    }

    const trendingScoreExpr = sql`
      (
        (
          ${posts.viewCount}::numeric
          + (6.0 * (SELECT COUNT(DISTINCT c.identity_id) FROM comments c WHERE c.post_id = ${posts.id} AND c.moderation_status = 'safe')::numeric)
        )
        / POWER(GREATEST(EXTRACT(EPOCH FROM (NOW() - ${posts.createdAt})) / 3600.0, 0.0) + 2.0, 1.25)
      )
    `;

    const orderExpr =
      filters.sort === 'trending'
        ? desc(trendingScoreExpr)
        : filters.sort === 'views'
        ? desc(posts.viewCount)
        : filters.sort === 'discussed'
        ? desc(posts.commentCount)
        : desc(posts.createdAt);

    const limitVal = Math.min(Math.max(filters.limit ?? 24, 1), 50);
    const offsetVal = Math.max(filters.offset ?? 0, 0);

    const rows = await db
      .select({
        id: posts.id,
        mediaType: posts.mediaType,
        title: posts.title,
        description: posts.description,
        viewCount: posts.viewCount,
        commentCount: posts.commentCount,
        createdAt: posts.createdAt,
        pseudonym: anonymousIdentities.pseudonym,
        catSlug: categories.slug,
        catNameEn: categories.nameEn,
        catNameFr: categories.nameFr,
        catNameAr: categories.nameAr,
        catNameTn: categories.nameTn,
        govSlug: governorates.slug,
        govNameEn: governorates.nameEn,
        govNameFr: governorates.nameFr,
        govNameAr: governorates.nameAr,
        govNameTn: governorates.nameTn,
        mediaId: postMedia.id,
        mimeType: postMedia.mimeType,
        fileSizeBytes: postMedia.fileSizeBytes,
        durationSec: postMedia.durationSec,
        exifStripped: postMedia.exifStripped,
        processingStatus: postMedia.processingStatus,
        thumbnailKey: postMedia.thumbnailKey,
      })
      .from(posts)
      .innerJoin(anonymousIdentities, eq(posts.identityId, anonymousIdentities.id))
      .innerJoin(categories, eq(posts.categoryId, categories.id))
      .leftJoin(governorates, eq(posts.governorateId, governorates.id))
      .innerJoin(postMedia, eq(postMedia.postId, posts.id))
      .where(and(...conditions))
      .orderBy(orderExpr, desc(posts.createdAt))
      .limit(limitVal)
      .offset(offsetVal);

    if (rows.length === 0) return [];

    const postIds = rows.map((r) => r.id);
    const tagRows = await db
      .select({ postId: contentTags.postId, tag: contentTags.tag })
      .from(contentTags)
      .where(inArray(contentTags.postId, postIds));

    const tagsByPost = new Map<string, string[]>();
    for (const tr of tagRows) {
      const list = tagsByPost.get(tr.postId) ?? [];
      list.push(tr.tag);
      tagsByPost.set(tr.postId, list);
    }

    return rows.map((r) => ({
      id: r.id,
      mediaType: r.mediaType as 'video' | 'photo',
      title: r.title,
      description: r.description,
      pseudonym: r.pseudonym,
      category: {
        slug: r.catSlug,
        nameEn: r.catNameEn,
        nameFr: r.catNameFr,
        nameAr: r.catNameAr,
        nameTn: r.catNameTn,
      },
      governorate: r.govSlug
        ? {
            slug: r.govSlug,
            nameEn: r.govNameEn ?? '',
            nameFr: r.govNameFr ?? '',
            nameAr: r.govNameAr ?? '',
            nameTn: r.govNameTn ?? '',
          }
        : null,
      media: {
        id: r.mediaId,
        mimeType: r.mimeType,
        fileSizeBytes: r.fileSizeBytes,
        durationSec: r.durationSec,
        exifStripped: r.exifStripped,
        processingStatus: r.processingStatus,
        mediaUrl: signMediaUrl(r.mediaId, 'asset'),
        thumbnailUrl: r.thumbnailKey ? signMediaUrl(r.mediaId, 'thumb') : null,
      },
      tags: tagsByPost.get(r.id) ?? [],
      viewCount: r.viewCount,
      commentCount: r.commentCount,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    throw wrapFeedDbError('listPublicPosts failed', error);
  }
}

export async function getPublicPostDetail(postId: string): Promise<{
  post: PublicPostSummary;
  comments: PublicCommentNode[];
} | null> {
  if (!isPostgresConfigured) return memGetPublicPostDetail(postId);
  try {
    const rows = await db
      .select({
        id: posts.id,
        mediaType: posts.mediaType,
        title: posts.title,
        description: posts.description,
        viewCount: posts.viewCount,
        commentCount: posts.commentCount,
        createdAt: posts.createdAt,
        pseudonym: anonymousIdentities.pseudonym,
        catSlug: categories.slug,
        catNameEn: categories.nameEn,
        catNameFr: categories.nameFr,
        catNameAr: categories.nameAr,
        catNameTn: categories.nameTn,
        govSlug: governorates.slug,
        govNameEn: governorates.nameEn,
        govNameFr: governorates.nameFr,
        govNameAr: governorates.nameAr,
        govNameTn: governorates.nameTn,
        mediaId: postMedia.id,
        mimeType: postMedia.mimeType,
        fileSizeBytes: postMedia.fileSizeBytes,
        durationSec: postMedia.durationSec,
        exifStripped: postMedia.exifStripped,
        processingStatus: postMedia.processingStatus,
        thumbnailKey: postMedia.thumbnailKey,
      })
      .from(posts)
      .innerJoin(anonymousIdentities, eq(posts.identityId, anonymousIdentities.id))
      .innerJoin(categories, eq(posts.categoryId, categories.id))
      .leftJoin(governorates, eq(posts.governorateId, governorates.id))
      .innerJoin(postMedia, eq(postMedia.postId, posts.id))
      .where(and(eq(posts.id, postId), eq(posts.moderationStatus, 'safe')))
      .limit(1);

    const r = rows[0];
    if (!r) return null;

    const tagRows = await db
      .select({ tag: contentTags.tag })
      .from(contentTags)
      .where(eq(contentTags.postId, postId));

    const commentRows = await db
      .select({
        id: comments.id,
        postId: comments.postId,
        parentCommentId: comments.parentCommentId,
        body: comments.body,
        createdAt: comments.createdAt,
        pseudonym: anonymousIdentities.pseudonym,
      })
      .from(comments)
      .innerJoin(anonymousIdentities, eq(comments.identityId, anonymousIdentities.id))
      .where(and(eq(comments.postId, postId), eq(comments.moderationStatus, 'safe')))
      .orderBy(asc(comments.createdAt));

    const nodeMap = new Map<string, PublicCommentNode>();
    const roots: PublicCommentNode[] = [];

    for (const c of commentRows) {
      nodeMap.set(c.id, {
        id: c.id,
        postId: c.postId,
        parentCommentId: c.parentCommentId,
        pseudonym: c.pseudonym,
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

    return {
      post: {
        id: r.id,
        mediaType: r.mediaType as 'video' | 'photo',
        title: r.title,
        description: r.description,
        pseudonym: r.pseudonym,
        category: {
          slug: r.catSlug,
          nameEn: r.catNameEn,
          nameFr: r.catNameFr,
          nameAr: r.catNameAr,
          nameTn: r.catNameTn,
        },
        governorate: r.govSlug
          ? {
              slug: r.govSlug,
              nameEn: r.govNameEn ?? '',
              nameFr: r.govNameFr ?? '',
              nameAr: r.govNameAr ?? '',
              nameTn: r.govNameTn ?? '',
            }
          : null,
        media: {
          id: r.mediaId,
          mimeType: r.mimeType,
          fileSizeBytes: r.fileSizeBytes,
          durationSec: r.durationSec,
          exifStripped: r.exifStripped,
          processingStatus: r.processingStatus,
          mediaUrl: signMediaUrl(r.mediaId, 'asset'),
          thumbnailUrl: r.thumbnailKey ? signMediaUrl(r.mediaId, 'thumb') : null,
        },
        tags: tagRows.map((t) => t.tag),
        viewCount: r.viewCount,
        commentCount: r.commentCount,
        createdAt: r.createdAt.toISOString(),
      },
      comments: roots,
    };
  } catch (error) {
    throw wrapFeedDbError('getPublicPostDetail failed', error);
  }
}

export async function getMediaRecordForDelivery(mediaId: string): Promise<{
  storageKey: string;
  thumbnailKey: string | null;
  mimeType: string;
} | null> {
  if (!isPostgresConfigured) return memGetMediaRecordForDelivery(mediaId);
  try {
    const rows = await db
      .select({
        storageKey: postMedia.storageKey,
        thumbnailKey: postMedia.thumbnailKey,
        mimeType: postMedia.mimeType,
      })
      .from(postMedia)
      .innerJoin(posts, eq(postMedia.postId, posts.id))
      .where(and(eq(postMedia.id, mediaId), eq(posts.moderationStatus, 'safe')))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    throw wrapFeedDbError('getMediaRecordForDelivery failed', error);
  }
}

export async function getCategoryPostCounts(): Promise<Record<string, number>> {
  if (!isPostgresConfigured) return memGetCategoryPostCounts();
  try {
    const rows = await db
      .select({
        slug: categories.slug,
        postCount: sql<number>`COUNT(${posts.id})::int`,
      })
      .from(categories)
      .leftJoin(posts, and(eq(posts.categoryId, categories.id), eq(posts.moderationStatus, 'safe')))
      .groupBy(categories.slug);

    const out: Record<string, number> = {};
    for (const row of rows) {
      out[row.slug] = Number(row.postCount ?? 0);
    }
    return out;
  } catch (error) {
    throw wrapFeedDbError('getCategoryPostCounts failed', error);
  }
}

export async function getPublicProfileByPseudonym(
  pseudonymInput: string
): Promise<PublicUserProfile | null> {
  if (!isPostgresConfigured) return memGetPublicProfileByPseudonym(pseudonymInput);
  try {
    const target = pseudonymInput.trim().toLowerCase();
    if (!target) return null;

    const identRows = await db
      .select({
        id: anonymousIdentities.id,
        pseudonym: anonymousIdentities.pseudonym,
        mode: anonymousIdentities.mode,
        telegramUsername: anonymousIdentities.telegramUsername,
        createdAt: anonymousIdentities.createdAt,
      })
      .from(anonymousIdentities)
      .where(sql`LOWER(${anonymousIdentities.pseudonym}) = ${target}`)
      .limit(1);

    const ident = identRows[0];
    if (!ident) return null;

    const [postCountRow] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(posts)
      .where(and(eq(posts.identityId, ident.id), eq(posts.moderationStatus, 'safe')));

    const [commentCountRow] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(comments)
      .where(and(eq(comments.identityId, ident.id), eq(comments.moderationStatus, 'safe')));

    const rows = await db
      .select({
        id: posts.id,
        mediaType: posts.mediaType,
        title: posts.title,
        description: posts.description,
        viewCount: posts.viewCount,
        commentCount: posts.commentCount,
        createdAt: posts.createdAt,
        pseudonym: anonymousIdentities.pseudonym,
        catSlug: categories.slug,
        catNameEn: categories.nameEn,
        catNameFr: categories.nameFr,
        catNameAr: categories.nameAr,
        catNameTn: categories.nameTn,
        govSlug: governorates.slug,
        govNameEn: governorates.nameEn,
        govNameFr: governorates.nameFr,
        govNameAr: governorates.nameAr,
        govNameTn: governorates.nameTn,
        mediaId: postMedia.id,
        mimeType: postMedia.mimeType,
        fileSizeBytes: postMedia.fileSizeBytes,
        durationSec: postMedia.durationSec,
        exifStripped: postMedia.exifStripped,
        processingStatus: postMedia.processingStatus,
        thumbnailKey: postMedia.thumbnailKey,
      })
      .from(posts)
      .innerJoin(anonymousIdentities, eq(posts.identityId, anonymousIdentities.id))
      .innerJoin(categories, eq(posts.categoryId, categories.id))
      .leftJoin(governorates, eq(posts.governorateId, governorates.id))
      .innerJoin(postMedia, eq(postMedia.postId, posts.id))
      .where(and(eq(posts.identityId, ident.id), eq(posts.moderationStatus, 'safe')))
      .orderBy(desc(posts.createdAt))
      .limit(24);

    const tagsByPost = new Map<string, string[]>();
    if (rows.length > 0) {
      const postIds = rows.map((r) => r.id);
      const tagRows = await db
        .select({ postId: contentTags.postId, tag: contentTags.tag })
        .from(contentTags)
        .where(inArray(contentTags.postId, postIds));

      for (const tr of tagRows) {
        const list = tagsByPost.get(tr.postId) ?? [];
        list.push(tr.tag);
        tagsByPost.set(tr.postId, list);
      }
    }

    return {
      pseudonym: ident.pseudonym,
      mode: ident.mode as 'temporary' | 'persistent',
      telegramUsername: ident.telegramUsername ?? null,
      createdAt: ident.createdAt.toISOString(),
      postCount: Number(postCountRow?.count ?? 0),
      commentCount: Number(commentCountRow?.count ?? 0),
      posts: rows.map((r) => ({
        id: r.id,
        mediaType: r.mediaType as 'video' | 'photo',
        title: r.title,
        description: r.description,
        pseudonym: r.pseudonym,
        category: {
          slug: r.catSlug,
          nameEn: r.catNameEn,
          nameFr: r.catNameFr,
          nameAr: r.catNameAr,
          nameTn: r.catNameTn,
        },
        governorate: r.govSlug
          ? {
              slug: r.govSlug,
              nameEn: r.govNameEn ?? '',
              nameFr: r.govNameFr ?? '',
              nameAr: r.govNameAr ?? '',
              nameTn: r.govNameTn ?? '',
            }
          : null,
        media: {
          id: r.mediaId,
          mimeType: r.mimeType,
          fileSizeBytes: r.fileSizeBytes,
          durationSec: r.durationSec,
          exifStripped: r.exifStripped,
          processingStatus: r.processingStatus,
          mediaUrl: signMediaUrl(r.mediaId, 'asset'),
          thumbnailUrl: r.thumbnailKey ? signMediaUrl(r.mediaId, 'thumb') : null,
        },
        tags: tagsByPost.get(r.id) ?? [],
        viewCount: r.viewCount,
        commentCount: r.commentCount,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    throw wrapFeedDbError('getPublicProfileByPseudonym failed', error);
  }
}
