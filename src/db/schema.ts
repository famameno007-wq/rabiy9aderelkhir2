import { relations, sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  check,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// 1. Anonymous Identities (no PII, no IP, no email/phone)
export const anonymousIdentities = pgTable(
  'anonymous_identities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pseudonym: text('pseudonym').notNull().unique(),
    mode: text('mode').notNull(), // 'temporary' | 'persistent'
    recoverySecretHash: text('recovery_secret_hash'),
    telegramUsername: text('telegram_username'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('anonymous_identities_mode_chk', sql`${table.mode} IN ('temporary', 'persistent')`),
    index('idx_anonymous_identities_mode').on(table.mode),
  ]
);

// 2. Anonymous Sessions (hashed token digest only; never stores IP)
export const anonymousSessions = pgTable(
  'anonymous_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    identityId: uuid('identity_id')
      .notNull()
      .references(() => anonymousIdentities.id, { onDelete: 'cascade' }),
    mode: text('mode').notNull(),
    tokenDigest: text('token_digest').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [
    check('anonymous_sessions_mode_chk', sql`${table.mode} IN ('temporary', 'persistent')`),
    index('idx_anonymous_sessions_identity_id').on(table.identityId),
    index('idx_anonymous_sessions_expires_at').on(table.expiresAt),
  ]
);

// 3. Tunisia 24 Governorates
export const governorates = pgTable('governorates', {
  id: integer('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  isoCode: text('iso_code').notNull().unique(),
  region: text('region').notNull(),
  nameEn: text('name_en').notNull(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
  nameTn: text('name_tn').notNull(),
  minDisplayThreshold: integer('min_display_threshold').default(5).notNull(),
});

// 4. Content Categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
  nameTn: text('name_tn').notNull(),
  descriptionEn: text('description_en').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 5. Publications (Video & Photo posts only)
export const posts = pgTable(
  'posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    identityId: uuid('identity_id')
      .notNull()
      .references(() => anonymousIdentities.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id),
    governorateId: integer('governorate_id').references(() => governorates.id),
    mediaType: text('media_type').notNull(), // 'video' | 'photo'
    title: text('title').notNull(),
    description: text('description').default('').notNull(),
    moderationStatus: text('moderation_status').default('pending').notNull(),
    viewCount: integer('view_count').default(0).notNull(),
    commentCount: integer('comment_count').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('posts_media_type_chk', sql`${table.mediaType} IN ('video', 'photo')`),
    check(
      'posts_moderation_status_chk',
      sql`${table.moderationStatus} IN ('pending', 'safe', 'review', 'critical', 'removed')`
    ),
    check('posts_view_count_chk', sql`${table.viewCount} >= 0`),
    check('posts_comment_count_chk', sql`${table.commentCount} >= 0`),
    index('idx_posts_status_created').on(table.moderationStatus, table.createdAt),
    index('idx_posts_category_status').on(table.categoryId, table.moderationStatus),
    index('idx_posts_governorate_status').on(table.governorateId, table.moderationStatus),
  ]
);

// 6. Post Media Assets
export const postMedia = pgTable(
  'post_media',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    mediaType: text('media_type').notNull(),
    storageKey: text('storage_key').notNull(),
    thumbnailKey: text('thumbnail_key'),
    mimeType: text('mime_type').notNull(),
    fileSizeBytes: integer('file_size_bytes').notNull(),
    durationSec: integer('duration_sec'),
    exifStripped: boolean('exif_stripped').default(true).notNull(),
    processingStatus: text('processing_status').default('ready').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('post_media_type_chk', sql`${table.mediaType} IN ('video', 'photo')`),
    check('post_media_size_chk', sql`${table.fileSizeBytes} > 0`),
    index('idx_post_media_post_id').on(table.postId),
  ]
);

// 7. Public Comments (with nested replies support)
export const comments = pgTable(
  'comments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    identityId: uuid('identity_id')
      .notNull()
      .references(() => anonymousIdentities.id, { onDelete: 'cascade' }),
    parentCommentId: uuid('parent_comment_id'),
    body: text('body').notNull(),
    moderationStatus: text('moderation_status').default('safe').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'comments_moderation_status_chk',
      sql`${table.moderationStatus} IN ('pending', 'safe', 'review', 'critical', 'removed')`
    ),
    index('idx_comments_post_created').on(table.postId, table.createdAt),
    index('idx_comments_parent_id').on(table.parentCommentId),
  ]
);

// 8. Deduplicated Post Views (anti-manipulation daily digest)
export const postViews = pgTable(
  'post_views',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    viewerSessionDigest: text('viewer_session_digest').notNull(),
    viewedDate: text('viewed_date').notNull(), // YYYY-MM-DD
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_post_views_daily_session').on(
      table.postId,
      table.viewerSessionDigest,
      table.viewedDate
    ),
    index('idx_post_views_post_id').on(table.postId),
  ]
);

// 9. Voluntary Regional Participation (never linked to real identity or IP)
export const regionalParticipation = pgTable(
  'regional_participation',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    governorateId: integer('governorate_id')
      .notNull()
      .references(() => governorates.id),
    sessionDigest: text('session_digest').notNull().unique(),
    ageGroup: text('age_group'), // optional: '18-24' | '25-34' | '35-44' | '45+'
    participatedAt: timestamp('participated_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'regional_participation_age_group_chk',
      sql`${table.ageGroup} IS NULL OR ${table.ageGroup} IN ('18-24', '25-34', '35-44', '45+')`
    ),
    index('idx_regional_participation_gov_id').on(table.governorateId),
    index('idx_regional_participation_date').on(table.participatedAt),
  ]
);

// 10. Content Tags / Hashtags
export const contentTags = pgTable(
  'content_tags',
  {
    id: serial('id').primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    tag: text('tag').notNull(),
  },
  (table) => [
    uniqueIndex('uq_content_tags_post_tag').on(table.postId, table.tag),
    index('idx_content_tags_tag').on(table.tag),
  ]
);

// 11. User Reports
export const reports = pgTable(
  'reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    targetType: text('target_type').notNull(), // 'post' | 'comment'
    targetId: uuid('target_id').notNull(),
    reporterIdentityId: uuid('reporter_identity_id').references(() => anonymousIdentities.id, {
      onDelete: 'set null',
    }),
    reason: text('reason').notNull(),
    details: text('details').default('').notNull(),
    status: text('status').default('open').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('reports_target_type_chk', sql`${table.targetType} IN ('post', 'comment')`),
    check('reports_status_chk', sql`${table.status} IN ('open', 'reviewed', 'dismissed')`),
    index('idx_reports_status_created').on(table.status, table.createdAt),
  ]
);

// 12. Moderation Queue & Appeals
export const moderationQueue = pgTable(
  'moderation_queue',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    status: text('status').default('pending').notNull(),
    severity: text('severity').default('review').notNull(),
    reason: text('reason').default('').notNull(),
    appealText: text('appeal_text'),
    appealStatus: text('appeal_status'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (table) => [
    check('moderation_queue_target_chk', sql`${table.targetType} IN ('post', 'comment')`),
    check('moderation_queue_status_chk', sql`${table.status} IN ('pending', 'approved', 'rejected')`),
    check('moderation_queue_severity_chk', sql`${table.severity} IN ('review', 'critical')`),
    index('idx_moderation_queue_status').on(table.status, table.createdAt),
  ]
);

// 13. Moderation Events Audit Trail
export const moderationEvents = pgTable(
  'moderation_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    provider: text('provider').notNull(),
    outcome: text('outcome').notNull(), // 'SAFE' | 'REVIEW' | 'CRITICAL'
    rationale: text('rationale').default('').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('moderation_events_outcome_chk', sql`${table.outcome} IN ('SAFE', 'REVIEW', 'CRITICAL')`),
    index('idx_moderation_events_target').on(table.targetType, table.targetId),
  ]
);

// 14. Admin Users (Firebase Auth UID only; zero anonymous identity linkage)
export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  role: text('role').default('moderator').notNull(), // 'super_admin' | 'moderator'
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }).defaultNow().notNull(),
});

// 15. Audited Admin Actions
export const adminActions = pgTable(
  'admin_actions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminUserId: integer('admin_user_id')
      .notNull()
      .references(() => adminUsers.id),
    actionType: text('action_type').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    notes: text('notes').default('').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_admin_actions_admin_created').on(table.adminUserId, table.createdAt)]
);

// Drizzle Relations
export const anonymousIdentitiesRelations = relations(anonymousIdentities, ({ many }) => ({
  sessions: many(anonymousSessions),
  posts: many(posts),
  comments: many(comments),
}));

export const anonymousSessionsRelations = relations(anonymousSessions, ({ one }) => ({
  identity: one(anonymousIdentities, {
    fields: [anonymousSessions.identityId],
    references: [anonymousIdentities.id],
  }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(anonymousIdentities, {
    fields: [posts.identityId],
    references: [anonymousIdentities.id],
  }),
  category: one(categories, {
    fields: [posts.categoryId],
    references: [categories.id],
  }),
  governorate: one(governorates, {
    fields: [posts.governorateId],
    references: [governorates.id],
  }),
  media: many(postMedia),
  comments: many(comments),
  tags: many(contentTags),
}));

export const postMediaRelations = relations(postMedia, ({ one }) => ({
  post: one(posts, {
    fields: [postMedia.postId],
    references: [posts.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  post: one(posts, {
    fields: [comments.postId],
    references: [posts.id],
  }),
  author: one(anonymousIdentities, {
    fields: [comments.identityId],
    references: [anonymousIdentities.id],
  }),
}));

export const regionalParticipationRelations = relations(regionalParticipation, ({ one }) => ({
  governorate: one(governorates, {
    fields: [regionalParticipation.governorateId],
    references: [governorates.id],
  }),
}));

export const adminActionsRelations = relations(adminActions, ({ one }) => ({
  adminUser: one(adminUsers, {
    fields: [adminActions.adminUserId],
    references: [adminUsers.id],
  }),
}));
