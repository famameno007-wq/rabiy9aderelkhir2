export type LocaleCode = 'en' | 'fr' | 'ar' | 'tn';

export type TextDirection = 'ltr' | 'rtl';

export type SectionId =
  | 'home'
  | 'map'
  | 'explore'
  | 'trending'
  | 'videos'
  | 'photos'
  | 'categories'
  | 'create'
  | 'post-detail'
  | 'comments'
  | 'identity'
  | 'profile'
  | 'privacy'
  | 'guidelines'
  | 'admin';

export type RegionGroup =
  | 'north-east'
  | 'north-west'
  | 'sahel'
  | 'center-west'
  | 'south-east'
  | 'south-west';

export interface LocalizedText {
  en: string;
  fr: string;
  ar: string;
  tn: string;
}

export interface Governorate {
  id: number;
  slug: string;
  isoCode: string;
  region: RegionGroup;
  name: LocalizedText;
  svgPath: string;
  labelX: number;
  labelY: number;
  popularTags: string[];
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
}

export interface EditorialPreviewItem {
  id: string;
  mediaType: 'video' | 'photo';
  title: LocalizedText;
  summary: LocalizedText;
  pseudonym: string;
  categorySlug: string;
  governorateSlug: string;
  imageSrc: string;
  durationLabel?: string;
}

export type IdentityMode = 'temporary' | 'persistent';

export interface ActiveIdentityView {
  id: string;
  pseudonym: string;
  mode: IdentityMode;
  telegramUsername: string | null;
  createdAt: string;
  sessionExpiresAt: string;
}

export interface PublicUserProfile {
  pseudonym: string;
  mode: IdentityMode;
  telegramUsername: string | null;
  createdAt: string;
  postCount: number;
  commentCount: number;
  posts: PublicPostSummary[];
}

export interface IdentityAggregateStats {
  totalIdentities: number;
  temporaryIdentities: number;
  persistentIdentities: number;
  activeSessions: number;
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

export type AgeGroup = '18-24' | '25-34' | '35-44' | '45+';

export interface AgeGroupBreakdownItem {
  ageGroup: AgeGroup;
  count: number | null;
  belowThreshold: boolean;
}

export interface BatchSyncInfo {
  intervalSeconds: number;
  snapshotUpdatedAt: string;
  nextRefreshAt: string;
  pendingUpdates: number;
}

export interface RegionalGovernorateStats {
  id: number;
  slug: string;
  isoCode: string;
  region: string;
  nameEn: string;
  nameFr: string;
  nameAr: string;
  nameTn: string;
  minDisplayThreshold: number;
  participantCount: number | null;
  belowThreshold: boolean;
  hasParticipants: boolean;
  intensityLevel: 0 | 1 | 2 | 3 | 4;
  postCount: number;
  popularCategories: {
    slug: string;
    nameEn: string;
    nameFr: string;
    nameAr: string;
    nameTn: string;
    count: number;
  }[];
  ageBreakdown: AgeGroupBreakdownItem[];
  lastActivityAt: string | null;
}

export interface RegionalPulseOverviewData {
  totalRecordedParticipants: number;
  activeGovernoratesCount: number;
  minThresholdDefault: number;
  batchInfo: BatchSyncInfo;
  ageBreakdown: AgeGroupBreakdownItem[];
  trends: {
    last24h: number;
    last7d: number;
    last30d: number;
    daily14d: { date: string; count: number }[];
  };
  macroRegions: {
    region: string;
    totalParticipants: number | null;
    belowThreshold: boolean;
    totalPosts: number;
    governorateCount: number;
  }[];
  recentAggregatedActivity: {
    governorateSlug: string;
    nameEn: string;
    nameFr: string;
    nameAr: string;
    nameTn: string;
    participantCount: number | null;
    belowThreshold: boolean;
    postCount: number;
    latestAt: string;
  }[];
  governorates: RegionalGovernorateStats[];
}

export interface DiscoveryAnalyticsData {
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

export type ModerationOutcome = 'SAFE' | 'REVIEW' | 'CRITICAL';

export interface ModerationDecisionPayload {
  outcome: ModerationOutcome;
  rationale: string;
  categories: string[];
  languageDetected?: string;
  provider?: string;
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



