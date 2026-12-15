import { and, count, desc, eq, gte, sql } from 'drizzle-orm';
import { memGetDiscoveryAnalytics } from '../../server/memoryFallbackDb.ts';
import { db, isPostgresConfigured } from './index.ts';
import {
  categories,
  comments,
  contentTags,
  governorates,
  posts,
} from './schema.ts';

export interface DiscoveryAnalyticsOverview {
  totals: {
    safePosts: number;
    totalViews: number;
    totalComments: number;
    activeTagsCount: number;
    videoCount: number;
    photoCount: number;
  };
  trendingTags: {
    tag: string;
    postCount: number;
    totalViews: number;
  }[];
  categoryBreakdown: {
    slug: string;
    nameEn: string;
    nameFr: string;
    nameAr: string;
    nameTn: string;
    postCount: number;
    totalViews: number;
    totalComments: number;
  }[];
  dailyPublishing7d: {
    date: string;
    videos: number;
    photos: number;
  }[];
  topRankedPosts: {
    id: string;
    title: string;
    mediaType: 'video' | 'photo';
    viewCount: number;
    commentCount: number;
    uniqueDiscussants: number;
    trendingScore: number;
    categorySlug: string;
    governorateSlug: string | null;
    createdAt: string;
  }[];
}

export async function getDiscoveryAnalytics(): Promise<DiscoveryAnalyticsOverview> {
  if (!isPostgresConfigured) return memGetDiscoveryAnalytics();
  const [totalsRow] = await db
    .select({
      safePosts: count(),
      totalViews: sql<number>`COALESCE(SUM(${posts.viewCount}), 0)::int`,
      totalComments: sql<number>`COALESCE(SUM(${posts.commentCount}), 0)::int`,
      videoCount: sql<number>`COUNT(*) FILTER (WHERE ${posts.mediaType} = 'video')::int`,
      photoCount: sql<number>`COUNT(*) FILTER (WHERE ${posts.mediaType} = 'photo')::int`,
    })
    .from(posts)
    .where(eq(posts.moderationStatus, 'safe'));

  const tagRows = await db
    .select({
      tag: contentTags.tag,
      postCount: count(),
      totalViews: sql<number>`COALESCE(SUM(${posts.viewCount}), 0)::int`,
    })
    .from(contentTags)
    .innerJoin(posts, eq(contentTags.postId, posts.id))
    .where(eq(posts.moderationStatus, 'safe'))
    .groupBy(contentTags.tag)
    .orderBy(desc(count()), desc(sql`COALESCE(SUM(${posts.viewCount}), 0)`))
    .limit(12);

  const catRows = await db
    .select({
      slug: categories.slug,
      nameEn: categories.nameEn,
      nameFr: categories.nameFr,
      nameAr: categories.nameAr,
      nameTn: categories.nameTn,
      sortOrder: categories.sortOrder,
      postCount: sql<number>`COUNT(${posts.id})::int`,
      totalViews: sql<number>`COALESCE(SUM(${posts.viewCount}), 0)::int`,
      totalComments: sql<number>`COALESCE(SUM(${posts.commentCount}), 0)::int`,
    })
    .from(categories)
    .leftJoin(posts, and(eq(posts.categoryId, categories.id), eq(posts.moderationStatus, 'safe')))
    .where(eq(categories.isActive, true))
    .groupBy(
      categories.id,
      categories.slug,
      categories.nameEn,
      categories.nameFr,
      categories.nameAr,
      categories.nameTn,
      categories.sortOrder
    )
    .orderBy(categories.sortOrder);

  const now = Date.now();
  const d7d = new Date(now - 6 * 24 * 60 * 60 * 1000);
  const dailyRows = await db
    .select({
      day: sql<string>`TO_CHAR(DATE_TRUNC('day', ${posts.createdAt}), 'YYYY-MM-DD')`,
      videos: sql<number>`COUNT(*) FILTER (WHERE ${posts.mediaType} = 'video')::int`,
      photos: sql<number>`COUNT(*) FILTER (WHERE ${posts.mediaType} = 'photo')::int`,
    })
    .from(posts)
    .where(and(eq(posts.moderationStatus, 'safe'), gte(posts.createdAt, d7d)))
    .groupBy(sql`DATE_TRUNC('day', ${posts.createdAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${posts.createdAt})`);

  const dailyMap = new Map<string, { videos: number; photos: number }>();
  for (const r of dailyRows) {
    dailyMap.set(r.day, { videos: Number(r.videos ?? 0), photos: Number(r.photos ?? 0) });
  }
  const dailyPublishing7d: { date: string; videos: number; photos: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(now - i * 24 * 60 * 60 * 1000);
    const key = dt.toISOString().slice(0, 10);
    const val = dailyMap.get(key) ?? { videos: 0, photos: 0 };
    dailyPublishing7d.push({ date: key, videos: val.videos, photos: val.photos });
  }

  // Transparent anti-manipulation scoring: unique discussants weighted over raw comment spam + recency decay
  const scoreExpr = sql<number>`
    ROUND(
      (
        (${posts.viewCount}::numeric + (6.0 * COUNT(DISTINCT ${comments.identityId})::numeric))
        / POWER(GREATEST(EXTRACT(EPOCH FROM (NOW() - ${posts.createdAt})) / 3600.0, 0.0) + 2.0, 1.25)
      )::numeric,
      2
    )::float
  `;

  const topRows = await db
    .select({
      id: posts.id,
      title: posts.title,
      mediaType: posts.mediaType,
      viewCount: posts.viewCount,
      commentCount: posts.commentCount,
      uniqueDiscussants: sql<number>`COUNT(DISTINCT ${comments.identityId})::int`,
      trendingScore: scoreExpr,
      categorySlug: categories.slug,
      governorateSlug: governorates.slug,
      createdAt: posts.createdAt,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(governorates, eq(posts.governorateId, governorates.id))
    .leftJoin(comments, and(eq(comments.postId, posts.id), eq(comments.moderationStatus, 'safe')))
    .where(eq(posts.moderationStatus, 'safe'))
    .groupBy(posts.id, categories.slug, governorates.slug)
    .orderBy(desc(scoreExpr), desc(posts.createdAt))
    .limit(5);

  return {
    totals: {
      safePosts: Number(totalsRow?.safePosts ?? 0),
      totalViews: Number(totalsRow?.totalViews ?? 0),
      totalComments: Number(totalsRow?.totalComments ?? 0),
      activeTagsCount: tagRows.length,
      videoCount: Number(totalsRow?.videoCount ?? 0),
      photoCount: Number(totalsRow?.photoCount ?? 0),
    },
    trendingTags: tagRows.map((r) => ({
      tag: r.tag,
      postCount: Number(r.postCount ?? 0),
      totalViews: Number(r.totalViews ?? 0),
    })),
    categoryBreakdown: catRows.map((c) => ({
      slug: c.slug,
      nameEn: c.nameEn,
      nameFr: c.nameFr,
      nameAr: c.nameAr,
      nameTn: c.nameTn,
      postCount: Number(c.postCount ?? 0),
      totalViews: Number(c.totalViews ?? 0),
      totalComments: Number(c.totalComments ?? 0),
    })),
    dailyPublishing7d,
    topRankedPosts: topRows.map((p) => ({
      id: p.id,
      title: p.title,
      mediaType: p.mediaType as 'video' | 'photo',
      viewCount: p.viewCount,
      commentCount: p.commentCount,
      uniqueDiscussants: Number(p.uniqueDiscussants ?? 0),
      trendingScore: Number(p.trendingScore ?? 0),
      categorySlug: p.categorySlug,
      governorateSlug: p.governorateSlug ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}
