import { and, count, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';
import {
  memClearAnonymousParticipation,
  memGetParticipationPreferenceByDigest,
  memGetRegionalPulseOverview,
} from '../../server/memoryFallbackDb.ts';
import type {
  AgeGroup,
  AgeGroupBreakdownItem,
  BatchSyncInfo,
  RegionalGovernorateStats,
  RegionalPulseOverviewData,
} from '../types/tgz.ts';
import { db, isPostgresConfigured } from './index.ts';
import {
  categories,
  governorates,
  posts,
  regionalParticipation,
} from './schema.ts';

export type GovernorateOverviewRow = RegionalGovernorateStats;
export type RegionalPulseOverview = RegionalPulseOverviewData;

const AGE_GROUPS: AgeGroup[] = ['18-24', '25-34', '35-44', '45+'];
const BATCH_INTERVAL_MS = 120 * 1000; // 2-minute periodic batching to protect timing privacy

let cachedSnapshot: RegionalPulseOverview | null = null;
let cachedAtMs = 0;
let pendingBufferedChanges = 0;

export function noteParticipationBatchQueued(): void {
  pendingBufferedChanges += 1;
}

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

function computeIntensityLevel(rawCount: number, threshold: number): 0 | 1 | 2 | 3 | 4 {
  if (rawCount <= 0) return 0;
  if (rawCount < threshold) return 1;
  if (rawCount < 20) return 2;
  if (rawCount < 50) return 3;
  return 4;
}

async function computeFreshRegionalPulseOverview(): Promise<RegionalPulseOverview> {
  if (!isPostgresConfigured) return memGetRegionalPulseOverview();

  const allGovs = await db
    .select()
    .from(governorates)
    .orderBy(governorates.id);

  const participationAgg = await db
    .select({
      governorateId: regionalParticipation.governorateId,
      total: count(),
      latestAt: sql<string>`MAX(${regionalParticipation.updatedAt})`,
    })
    .from(regionalParticipation)
    .groupBy(regionalParticipation.governorateId);

  const ageAggRows = await db
    .select({
      governorateId: regionalParticipation.governorateId,
      ageGroup: regionalParticipation.ageGroup,
      total: count(),
    })
    .from(regionalParticipation)
    .where(isNotNull(regionalParticipation.ageGroup))
    .groupBy(regionalParticipation.governorateId, regionalParticipation.ageGroup);

  const postAgg = await db
    .select({
      governorateId: posts.governorateId,
      total: count(),
      latestAt: sql<string>`MAX(${posts.createdAt})`,
    })
    .from(posts)
    .where(eq(posts.moderationStatus, 'safe'))
    .groupBy(posts.governorateId);

  const govCategoryAgg = await db
    .select({
      governorateId: posts.governorateId,
      slug: categories.slug,
      nameEn: categories.nameEn,
      nameFr: categories.nameFr,
      nameAr: categories.nameAr,
      nameTn: categories.nameTn,
      total: count(),
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .where(eq(posts.moderationStatus, 'safe'))
    .groupBy(
      posts.governorateId,
      categories.slug,
      categories.nameEn,
      categories.nameFr,
      categories.nameAr,
      categories.nameTn
    )
    .orderBy(desc(count()));

  const now = Date.now();
  const d24h = new Date(now - 24 * 60 * 60 * 1000);
  const d7d = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const d30d = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const d14d = new Date(now - 13 * 24 * 60 * 60 * 1000);

  const [trend24hRow] = await db
    .select({ total: count() })
    .from(regionalParticipation)
    .where(gte(regionalParticipation.participatedAt, d24h));
  const [trend7dRow] = await db
    .select({ total: count() })
    .from(regionalParticipation)
    .where(gte(regionalParticipation.participatedAt, d7d));
  const [trend30dRow] = await db
    .select({ total: count() })
    .from(regionalParticipation)
    .where(gte(regionalParticipation.participatedAt, d30d));

  const dailyRows = await db
    .select({
      day: sql<string>`TO_CHAR(DATE_TRUNC('day', ${regionalParticipation.participatedAt}), 'YYYY-MM-DD')`,
      total: count(),
    })
    .from(regionalParticipation)
    .where(gte(regionalParticipation.participatedAt, d14d))
    .groupBy(sql`DATE_TRUNC('day', ${regionalParticipation.participatedAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${regionalParticipation.participatedAt})`);

  const dailyMap = new Map<string, number>();
  for (const r of dailyRows) {
    dailyMap.set(r.day, Number(r.total ?? 0));
  }

  const daily14d: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const dt = new Date(now - i * 24 * 60 * 60 * 1000);
    const key = dt.toISOString().slice(0, 10);
    daily14d.push({ date: key, count: dailyMap.get(key) ?? 0 });
  }

  const partByGov = new Map<number, { total: number; latestAt: string | null }>();
  for (const row of participationAgg) {
    partByGov.set(row.governorateId, {
      total: Number(row.total ?? 0),
      latestAt: row.latestAt ? new Date(row.latestAt).toISOString() : null,
    });
  }

  const globalAgeCounts = new Map<AgeGroup, number>();
  const ageCountsByGov = new Map<number, Map<AgeGroup, number>>();
  for (const row of ageAggRows) {
    const ag = row.ageGroup as AgeGroup | null;
    if (!ag || !AGE_GROUPS.includes(ag)) continue;
    const total = Number(row.total ?? 0);
    globalAgeCounts.set(ag, (globalAgeCounts.get(ag) ?? 0) + total);
    const govMap = ageCountsByGov.get(row.governorateId) ?? new Map<AgeGroup, number>();
    govMap.set(ag, (govMap.get(ag) ?? 0) + total);
    ageCountsByGov.set(row.governorateId, govMap);
  }

  const postsByGov = new Map<number, { total: number; latestAt: string | null }>();
  for (const row of postAgg) {
    if (row.governorateId !== null) {
      postsByGov.set(row.governorateId, {
        total: Number(row.total ?? 0),
        latestAt: row.latestAt ? new Date(row.latestAt).toISOString() : null,
      });
    }
  }

  const catsByGov = new Map<number, GovernorateOverviewRow['popularCategories']>();
  for (const row of govCategoryAgg) {
    if (row.governorateId === null) continue;
    const list = catsByGov.get(row.governorateId) ?? [];
    if (list.length < 4) {
      list.push({
        slug: row.slug,
        nameEn: row.nameEn,
        nameFr: row.nameFr,
        nameAr: row.nameAr,
        nameTn: row.nameTn,
        count: Number(row.total ?? 0),
      });
      catsByGov.set(row.governorateId, list);
    }
  }

  let totalRecordedParticipants = 0;
  let activeGovernoratesCount = 0;
  const macroMap = new Map<
    string,
    { rawParticipants: number; totalPosts: number; governorateCount: number }
  >();

  const enrichedGovs: GovernorateOverviewRow[] = allGovs.map((gov) => {
    const part = partByGov.get(gov.id);
    const rawParticipants = part?.total ?? 0;
    const postInfo = postsByGov.get(gov.id);
    const postCount = postInfo?.total ?? 0;

    totalRecordedParticipants += rawParticipants;
    if (rawParticipants > 0) {
      activeGovernoratesCount += 1;
    }

    const belowThreshold =
      rawParticipants > 0 && rawParticipants < gov.minDisplayThreshold;

    const latestPart = part?.latestAt ? new Date(part.latestAt).getTime() : 0;
    const latestPost = postInfo?.latestAt ? new Date(postInfo.latestAt).getTime() : 0;
    const latestMax = Math.max(latestPart, latestPost);

    const macroEntry = macroMap.get(gov.region) ?? {
      rawParticipants: 0,
      totalPosts: 0,
      governorateCount: 0,
    };
    macroEntry.rawParticipants += rawParticipants;
    macroEntry.totalPosts += postCount;
    macroEntry.governorateCount += 1;
    macroMap.set(gov.region, macroEntry);

    return {
      id: gov.id,
      slug: gov.slug,
      isoCode: gov.isoCode,
      region: gov.region,
      nameEn: gov.nameEn,
      nameFr: gov.nameFr,
      nameAr: gov.nameAr,
      nameTn: gov.nameTn,
      minDisplayThreshold: gov.minDisplayThreshold,
      participantCount: belowThreshold ? null : rawParticipants,
      belowThreshold,
      hasParticipants: rawParticipants > 0,
      intensityLevel: computeIntensityLevel(rawParticipants, gov.minDisplayThreshold),
      postCount,
      popularCategories: catsByGov.get(gov.id) ?? [],
      ageBreakdown: buildAgeBreakdown(
        ageCountsByGov.get(gov.id) ?? new Map<AgeGroup, number>(),
        gov.minDisplayThreshold
      ),
      lastActivityAt: latestMax > 0 ? new Date(latestMax).toISOString() : null,
    };
  });

  const minThresholdDefault = allGovs[0]?.minDisplayThreshold ?? 5;

  const macroRegions = Array.from(macroMap.entries()).map(([region, info]) => {
    const below =
      info.rawParticipants > 0 && info.rawParticipants < minThresholdDefault;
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
    .sort((a, b) => {
      const ta = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
      const tb = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
      return tb - ta;
    })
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
    minThresholdDefault,
    batchInfo: {
      intervalSeconds: Math.round(BATCH_INTERVAL_MS / 1000),
      snapshotUpdatedAt: snapshotIso,
      nextRefreshAt: new Date(now + BATCH_INTERVAL_MS).toISOString(),
      pendingUpdates: 0,
    },
    ageBreakdown: buildAgeBreakdown(globalAgeCounts, minThresholdDefault),
    trends: {
      last24h: Number(trend24hRow?.total ?? 0),
      last7d: Number(trend7dRow?.total ?? 0),
      last30d: Number(trend30dRow?.total ?? 0),
      daily14d,
    },
    macroRegions,
    recentAggregatedActivity,
    governorates: enrichedGovs,
  };
}

export async function getRegionalPulseOverview(): Promise<RegionalPulseOverview> {
  const now = Date.now();
  if (!cachedSnapshot || now - cachedAtMs >= BATCH_INTERVAL_MS) {
    cachedSnapshot = await computeFreshRegionalPulseOverview();
    cachedAtMs = now;
    pendingBufferedChanges = 0;
  }

  // Mask small pending update counts (< 5) to avoid single-click timing side-channels
  const batchInfo: BatchSyncInfo = {
    intervalSeconds: Math.round(BATCH_INTERVAL_MS / 1000),
    snapshotUpdatedAt: new Date(cachedAtMs).toISOString(),
    nextRefreshAt: new Date(cachedAtMs + BATCH_INTERVAL_MS).toISOString(),
    pendingUpdates: pendingBufferedChanges >= 5 ? pendingBufferedChanges : 0,
  };

  return {
    ...cachedSnapshot,
    batchInfo,
  };
}

export async function getParticipationPreferenceByDigest(
  sessionDigest: string
): Promise<{ governorateSlug: string; ageGroup: AgeGroup | null } | null> {
  if (!isPostgresConfigured) return memGetParticipationPreferenceByDigest(sessionDigest);
  const rows = await db
    .select({
      slug: governorates.slug,
      ageGroup: regionalParticipation.ageGroup,
    })
    .from(regionalParticipation)
    .innerJoin(governorates, eq(regionalParticipation.governorateId, governorates.id))
    .where(eq(regionalParticipation.sessionDigest, sessionDigest))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  const ag = row.ageGroup as AgeGroup | null;
  return {
    governorateSlug: row.slug,
    ageGroup: ag && AGE_GROUPS.includes(ag) ? ag : null,
  };
}

export async function clearAnonymousParticipation(
  sessionDigest: string
): Promise<{ cleared: boolean }> {
  if (!isPostgresConfigured) {
    const res = await memClearAnonymousParticipation(sessionDigest);
    if (res.cleared) noteParticipationBatchQueued();
    return res;
  }
  const deleted = await db
    .delete(regionalParticipation)
    .where(and(eq(regionalParticipation.sessionDigest, sessionDigest)))
    .returning({ id: regionalParticipation.id });

  if (deleted.length > 0) noteParticipationBatchQueued();
  return { cleared: deleted.length > 0 };
}
