import type { LocaleCode, SectionId, TextDirection } from '../types/tgz';

export const LOCALE_OPTIONS: { code: LocaleCode; label: string; nativeLabel: string; dir: TextDirection }[] = [
  { code: 'tn', label: 'TN', nativeLabel: 'تونسي', dir: 'rtl' },
  { code: 'ar', label: 'AR', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'FR', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'en', label: 'EN', nativeLabel: 'English', dir: 'ltr' },
];

export interface TranslationBundle {
  brandName: string;
  brandShort: string;
  slogan: string;
  phaseBadge: string;
  navGroups: {
    discover: string;
    participate: string;
    trust: string;
  };
  nav: Record<SectionId, string>;
  actions: {
    createPublication: string;
    addMyPresence: string;
    exploreMap: string;
    openFeed: string;
    inspectIdentity: string;
    close: string;
    confirmSelection: string;
    clearFilters: string;
    mapView: string;
    statsView: string;
  };
  home: {
    kicker: string;
    headline: string;
    lead: string;
    heroMetaBadge: string;
    principlesTitle: string;
    principlesLead: string;
    principles: { title: string; detail: string }[];
    roadmapTitle: string;
    roadmapLead: string;
    phasePrefix: string;
    phaseCompletedLabel: string;
    phaseActiveLabel: string;
    phaseQueuedLabel: string;
    phases: { num: string; title: string; status: 'complete' | 'active' | 'queued'; summary: string }[];
    visualSystemTitle: string;
    visualSystemNote: string;
  };
  map: {
    title: string;
    subtitle: string;
    integrityTitle: string;
    integrityBody: string;
    searchPlaceholder: string;
    totalRecordedParticipants: string;
    totalGovernorates: string;
    minThresholdLabel: string;
    leaderboardTitle: string;
    trendsTitle: string;
    activityTitle: string;
    emptyDatabaseNotice: string;
    selectGovernoratePrompt: string;
    presenceModalTitle: string;
    presenceNoGpsNotice: string;
    presenceLocalPreviewNote: string;
    recordedValue: string;
    thresholdValue: string;
    popularCategoriesLabel: string;
    regionalPostsLabel: string;
    activeGovernoratesLabel: string;
    changePresenceAction: string;
    withdrawPresenceAction: string;
    yourCurrentPresenceLabel: string;
    suppressedBelowThreshold: string;
    intensityLegendLabel: string;
    macroRegionsTitle: string;
    notAPollNotice: string;
    recordingPresenceLabel: string;
    presenceUpdatedMsg: string;
    presenceWithdrawnMsg: string;
    noActivityYet: string;
    postsUnit: string;
    regionLabels: Record<string, string>;
    windowLabels: { h24: string; d7: string; d30: string };
    domainWarningTitle: string;
    domainWarningBody: string;
    batchNoticeLabel: string;
    batchUpdatedAtLabel: string;
    batchNextRefreshLabel: string;
    batchIntervalLabel: string;
    presenceQueuedMsg: string;
    ageGroupModalLabel: string;
    ageGroupOptionalHint: string;
    ageGroupPreferNotToSay: string;
    ageBreakdownTitle: string;
    ageBreakdownEmpty: string;
    participationModeTitle: string;
    modeMapOnlyTitle: string;
    modeMapOnlyDesc: string;
    modePseudonymTitle: string;
    modePseudonymDesc: string;
    modeActiveText: string;
    confirmMapOnlyBtn: string;
    createTempAndSaveBtn: string;
    pseudonymCreatedWithPresenceMsg: string;
    faqTitle: string;
    faqSubtitle: string;
    faqItems: { q: string; a: string }[];
  };
  feeds: {
    exploreTitle: string;
    exploreSubtitle: string;
    trendingTitle: string;
    trendingSubtitle: string;
    videosTitle: string;
    videosSubtitle: string;
    photosTitle: string;
    photosSubtitle: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    filterAllGovernorates: string;
    filterAllCategories: string;
    filterAllMedia: string;
    filterMediaVideo: string;
    filterMediaPhoto: string;
    filterDateAny: string;
    filterDateToday: string;
    filterDateWeek: string;
    searchPlaceholder: string;
    sortLatest: string;
    sortViews: string;
    sortDiscussed: string;
    sortTrending: string;
    trendingFormulaLabel: string;
    trendingTagsTitle: string;
    totalPostsMetric: string;
    totalViewsMetric: string;
    totalCommentsMetric: string;
    weeklyVelocityTitle: string;
    activeTagFilterLabel: string;
    noLikesNote: string;
    emptyLiveFeedTitle: string;
    emptyLiveFeedBody: string;
    previewLabel: string;
    exifClearedLabel: string;
    viewsLabel: string;
    commentsLabel: string;
  };
  create: {
    title: string;
    subtitle: string;
    mediaTypeLabel: string;
    videoOption: string;
    photoOption: string;
    fileLabel: string;
    fileHintVideo: string;
    fileHintPhoto: string;
    titleLabel: string;
    titlePlaceholder: string;
    descLabel: string;
    descPlaceholder: string;
    tagsLabel: string;
    tagsPlaceholder: string;
    categoryLabel: string;
    governorateLabel: string;
    optionalGovernorate: string;
    securityChecklistTitle: string;
    securityChecklist: string[];
    publishButton: string;
    uploadingLabel: string;
    sessionRequiredNotice: string;
    quickTempSessionBtn: string;
  };
  postDetail: {
    title: string;
    subtitle: string;
    backToFeed: string;
    commentsTitle: string;
    commentsSubtitle: string;
    commentPlaceholder: string;
    postCommentBtn: string;
    replyPlaceholder: string;
    replyAction: string;
    reportAction: string;
    reportModalTitle: string;
    reportReasonLabel: string;
    reportDetailsLabel: string;
    reportSubmitBtn: string;
    reportSuccess: string;
    viewCounterNote: string;
    emptyComments: string;
    noPostSelected: string;
    reportReasons: { value: string; label: string }[];
  };
  identity: {
    title: string;
    subtitle: string;
    activeSessionTitle: string;
    noSessionTitle: string;
    noSessionBody: string;
    pseudonymLabel: string;
    modeLabel: string;
    expiresLabel: string;
    endSessionAction: string;
    modeATitle: string;
    modeADesc: string;
    startTempAction: string;
    modeBTitle: string;
    modeBDesc: string;
    createPersistentAction: string;
    secretVaultTitle: string;
    secretVaultWarning: string;
    copySecretAction: string;
    copiedLabel: string;
    downloadSecretAction: string;
    dismissSecretAction: string;
    recoverTitle: string;
    recoverSubtitle: string;
    pseudonymPlaceholder: string;
    recoverySecretLabel: string;
    recoverySecretPlaceholder: string;
    recoverAction: string;
    rotateTitle: string;
    rotateSubtitle: string;
    currentSecretLabel: string;
    revokeOthersLabel: string;
    rotateAction: string;
    isolationBanner: string;
    guaranteesTitle: string;
    guarantees: string[];
    sidebarNoSession: string;
  };
  profile: {
    title: string;
    subtitle: string;
    backLabel: string;
    noUserSelected: string;
    memberSinceLabel: string;
    postsCountLabel: string;
    commentsCountLabel: string;
    publicationsTitle: string;
    emptyPosts: string;
    contactTelegramBtn: string;
    telegramNotLinkedBtn: string;
    telegramNotLinkedHint: string;
    telegramLinkedBadge: string;
    viewMyProfileBtn: string;
    linkCardTitle: string;
    linkCardDesc: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    saveTelegramBtn: string;
    unlinkTelegramBtn: string;
    savedSuccess: string;
    unlinkedSuccess: string;
    openTelegramTest: string;
  };
  privacy: {
    title: string;
    subtitle: string;
    honestyBanner: string;
    cards: { title: string; body: string }[];
    postureTitle: string;
    postureBotLabel: string;
    postureBotTurnstile: string;
    postureBotFallback: string;
    postureGpsLabel: string;
    postureExifLabel: string;
    postureIpLabel: string;
    postureRateLimitLabel: string;
    postureModerationLabel: string;
    postureEnabledValue: string;
    postureZeroValue: string;
  };
  guidelines: {
    title: string;
    subtitle: string;
    protectedTitle: string;
    protectedBody: string;
    prohibitedTitle: string;
    prohibitedItems: string[];
    moderationTiersTitle: string;
    tiers: { tier: string; meaning: string }[];
    statsTitle: string;
    totalEvaluatedLabel: string;
    safeLabel: string;
    reviewLabel: string;
    criticalLabel: string;
    appealsLabel: string;
    myFlaggedTitle: string;
    myFlaggedEmpty: string;
    signInHint: string;
    appealBtn: string;
    appealPlaceholder: string;
    submitAppealAction: string;
    appealSubmittedBadge: string;
    reviewBannerTitle: string;
    criticalBannerTitle: string;
    rationaleLabel: string;
  };
  admin: {
    title: string;
    subtitle: string;
    guardrailTitle: string;
    guardrailBody: string;
    signInAction: string;
    signOutAction: string;
    signedInLabel: string;
    signInRequiredHint: string;
    tabQueue: string;
    tabAppeals: string;
    tabReports: string;
    tabAudit: string;
    emptyQueue: string;
    emptyAppeals: string;
    emptyReports: string;
    emptyAudit: string;
    notesPlaceholder: string;
    approveBtn: string;
    holdBtn: string;
    restrictBtn: string;
    removeBtn: string;
    dismissReportBtn: string;
    previewMediaBtn: string;
    healthyLabel: string;
    degradedLabel: string;
    aggregateLabel: string;
    metrics: string[];
  };
  footer: {
    copyright: string;
    noFakeData: string;
  };
}

export const TRANSLATIONS: Record<LocaleCode, TranslationBundle> = {
  en: {
    brandName: 'فكر الأحرار',
    brandShort: 'فكر الأحرار',
    slogan: 'Your Voice. Your Identity. Your Secret.',
    phaseBadge: 'فكر الأحرار · Privacy-First Network',
    navGroups: {
      discover: 'Discover',
      participate: 'Participate',
      trust: 'Trust & Governance',
    },
    nav: {
      home: 'Tunisia Pulse Map',
      map: 'Tunisia Pulse Map',
      explore: 'Explore',
      trending: 'Trending',
      videos: 'Video Feed',
      photos: 'Photo Feed',
      categories: 'Categories',
      create: 'Create Publication',
      'post-detail': 'Post Details',
      comments: 'Comments',
      identity: 'Anonymous Identity',
      profile: 'User Profile',
      privacy: 'Privacy Center',
      guidelines: 'Community Guidelines',
      admin: 'Admin Dashboard',
    },
    actions: {
      createPublication: 'Create Publication',
      addMyPresence: 'Add My Presence',
      exploreMap: 'Open Pulse Map',
      openFeed: 'Explore Discussions',
      inspectIdentity: 'Identity Modes',
      close: 'Close',
      confirmSelection: 'Preview Selection',
      clearFilters: 'Reset Filters',
      mapView: 'Map View',
      statsView: 'Statistics View',
    },
    home: {
      kicker: 'Independent Tunisian Digital Community',
      headline: 'Speak freely across Tunisia’s 24 governorates without surrendering your identity.',
      lead: 'فكر الأحرار (Fikr Al-Ahrar) combines an anonymous video and photo social network with a voluntary regional participation map. Built around privacy by design: no real names, no phone numbers, no GPS tracking, no Likes, and no private messaging.',
      heroMetaBadge: '24 Governorates · 12 Categories · 4 Languages (TN / AR / FR / EN)',
      principlesTitle: 'Core Architecture Principles',
      principlesLead: 'Every technical and design decision protects expression and minimizes personal data exposure.',
      principles: [
        { title: 'Anonymous by Default', detail: 'Browse freely or publish with temporary or persistent cryptographic pseudonyms—no email or phone number.' },
        { title: 'Zero Precise Tracking', detail: 'No GPS permissions and no IP geolocation to assign your governorate. Participation is 100% manual and voluntary.' },
        { title: 'No Likes or Vanity Loops', detail: 'No Likes, Dislikes, Stories, or private messaging. Only videos, photographs, views, and public comments.' },
        { title: 'Responsible AI Moderation', detail: 'Supports Arabic, Tunisian Derja, French, and English while explicitly protecting legitimate political and social criticism.' },
      ],
      roadmapTitle: 'Incremental Build Roadmap',
      roadmapLead: 'All nine architecture milestones are live—from anonymous identity and EXIF-free media to Tunisia Pulse Map, AI moderation, and production hardening.',
      phasePrefix: 'Phase',
      phaseCompletedLabel: 'Completed',
      phaseActiveLabel: 'In Progress',
      phaseQueuedLabel: 'Planned',
      phases: [
        { num: '01', title: 'Foundation, Branding & Navigation', status: 'complete', summary: 'Dark editorial identity, 4-language RTL/LTR shell, 24-governorate registry, and 14 core section scaffolds.' },
        { num: '02', title: 'Anonymous Identity & Recovery', status: 'complete', summary: 'Temporary sessions, persistent pseudonyms, and hashed cryptographic recovery secrets.' },
        { num: '03', title: 'PostgreSQL Schema & Security', status: 'complete', summary: 'Structured tables, strict server-side access enforcement, and transactional database functions.' },
        { num: '04', title: 'Video, Photo & Comment Publishing', status: 'complete', summary: 'MP4/WebM Range streaming, EXIF-stripped photos, view counters, reporting, and nested discussions.' },
        { num: '05', title: 'Live Tunisia Pulse Map & Presence', status: 'complete', summary: 'Database-backed regional counts, minimum aggregation thresholds, and anti-duplicate controls.' },
        { num: '06', title: 'Discovery & Transparent Trending', status: 'complete', summary: 'Anti-manipulation ranking based on views, unique discussion activity, and recency.' },
        { num: '07', title: 'Replaceable AI Content Moderation', status: 'complete', summary: 'Multilingual SAFE / REVIEW / CRITICAL pipeline with appeal workflow and audit logs.' },
        { num: '08', title: 'Protected Super Admin Console', status: 'complete', summary: 'Aggregated health, moderation queue, appeals, and strict zero-identity guardrails.' },
        { num: '09', title: 'Security Hardening & Deployment', status: 'complete', summary: 'Rate limiting, Turnstile verification, bounded memory, automated cleanup, and production hardening.' },
      ],
      visualSystemTitle: 'Editorial Card Design System',
      visualSystemNote: 'These visual frames illustrate فكر الأحرار’s dark editorial video and photo layout alongside live feeds in Explore.',
    },
    map: {
      title: 'Tunisia Pulse Map',
      subtitle: 'Explore voluntary, self-reported regional participation across all 24 governorates. Not a representative opinion poll.',
      integrityTitle: 'Strict Data Integrity & Privacy Rules',
      integrityBody: 'Participation counts come strictly from live anonymous database records. فكر الأحرار never uses GPS, IP geolocation, or fabricated counts, and hides exact small regional counts below k ≥ 5.',
      searchPlaceholder: 'Search any of the 24 governorates...',
      totalRecordedParticipants: 'Unique Voluntary Participants',
      totalGovernorates: 'Governorates Covered',
      minThresholdLabel: 'Display Threshold Policy',
      leaderboardTitle: 'Governorate Directory & Participation',
      trendsTitle: 'Daily, Weekly & Monthly Trends',
      activityTitle: 'Recent Aggregated Regional Activity',
      emptyDatabaseNotice: 'No regional participation records yet. Select your governorate manually via Add My Presence to contribute the first voluntary entry.',
      selectGovernoratePrompt: 'Select any governorate on the map or directory to inspect its regional panel.',
      presenceModalTitle: 'Add My Presence (Manual Selection)',
      presenceNoGpsNotice: 'No GPS permission, IP lookup, or personal identity is requested. You manually choose your governorate.',
      presenceLocalPreviewNote: 'One deduplicated participation slot is kept per anonymous session, and you can change or withdraw it anytime.',
      recordedValue: 'Verified anonymous participation (visits excluded)',
      thresholdValue: 'Small counts (< 5) masked',
      popularCategoriesLabel: 'Regional Discussion Focus',
      regionalPostsLabel: 'Tagged Public Publications',
      activeGovernoratesLabel: 'Active governorates',
      changePresenceAction: 'Change My Governorate',
      withdrawPresenceAction: 'Withdraw Voluntary Presence',
      yourCurrentPresenceLabel: 'Your recorded voluntary governorate',
      suppressedBelowThreshold: '< 5 (Protected)',
      intensityLegendLabel: 'Participation intensity',
      macroRegionsTitle: 'Macro-Region Breakdown',
      notAPollNotice: 'Voluntary self-reported participation only — does not represent a statistical opinion poll of Tunisia.',
      recordingPresenceLabel: 'Recording selection...',
      presenceUpdatedMsg: 'Your voluntary governorate selection has been saved anonymously.',
      presenceWithdrawnMsg: 'Your voluntary participation entry has been withdrawn.',
      noActivityYet: 'No regional participation or tagged posts recorded yet.',
      postsUnit: 'posts',
      regionLabels: {
        'north-east': 'North-East',
        'north-west': 'North-West',
        'center-east': 'Center-East',
        'center-west': 'Center-West',
        'south-east': 'South-East',
        'south-west': 'South-West',
      },
      windowLabels: { h24: '24h', d7: '7d', d30: '30d' },
      domainWarningTitle: 'Verify the official link',
      domainWarningBody: 'Beware of impersonator pages. فكر الأحرار never asks for your phone number, email, password, or GPS permission.',
      batchNoticeLabel: 'Periodic privacy batching active',
      batchUpdatedAtLabel: 'Last snapshot',
      batchNextRefreshLabel: 'Next batch update',
      batchIntervalLabel: 'Updates every 2 min',
      presenceQueuedMsg: 'Your selection was saved privately and will reflect in the next periodic batch window to prevent timing correlation.',
      ageGroupModalLabel: 'Age Bracket (Optional)',
      ageGroupOptionalHint: 'Aggregated anonymously without linking to you. Counts under 5 stay hidden.',
      ageGroupPreferNotToSay: 'Prefer not to say',
      ageBreakdownTitle: 'Age Distribution',
      ageBreakdownEmpty: 'No age brackets above threshold yet.',
      participationModeTitle: 'Choose How to Participate',
      modeMapOnlyTitle: 'Map Check-in Only',
      modeMapOnlyDesc: 'One-click governorate check-in without creating any pseudonym account.',
      modePseudonymTitle: 'Pseudonym Account (Posts & Replies)',
      modePseudonymDesc: 'Get an anonymous pseudonym to publish photos/videos, reply, and manage appeals.',
      modeActiveText: 'Active',
      confirmMapOnlyBtn: 'Save on Map Only',
      createTempAndSaveBtn: 'Create Pseudonym & Save',
      pseudonymCreatedWithPresenceMsg: 'Anonymous pseudonym started and your governorate presence has been saved.',
      faqTitle: 'How We Protect Your Privacy',
      faqSubtitle: 'Direct answers about anonymity, periodic counts, and safety.',
      faqItems: [
        {
          q: 'Do you collect my GPS location, IP address, or phone number?',
          a: 'Never. You pick your governorate manually. فكر الأحرار never requests GPS, never logs IPs in the database, and strips camera EXIF/GPS metadata automatically from every photo upload.',
        },
        {
          q: 'Why don’t map numbers change the exact second I submit?',
          a: 'Public counters update in periodic batches every 2 minutes instead of instantaneously, and small counts under 5 are hidden. This prevents anyone from correlating your click time with a number jump.',
        },
        {
          q: 'Is my optional age group linked to my posts or profile?',
          a: 'No. Age brackets are strictly optional and stored only as anonymous aggregate buckets alongside your regional check-in token.',
        },
        {
          q: 'Can I participate on the map without creating a pseudonym?',
          a: 'Yes. Choose "Map Check-in Only" for instant participation, or switch to a Pseudonym Account anytime if you want to publish media or join discussions.',
        },
      ],
    },
    feeds: {
      exploreTitle: 'Explore Tunisia',
      exploreSubtitle: 'Filter public videos and photographs across governorates, categories, and timeframes.',
      trendingTitle: 'Trending Discussions',
      trendingSubtitle: 'Ranked transparently by recent views, unique comment activity, and recency—never by Likes.',
      videosTitle: 'Video Feed',
      videosSubtitle: 'MP4 and WebM uploads with adaptive streaming and thumbnail previews.',
      photosTitle: 'Photo Feed',
      photosSubtitle: 'JPG, PNG, and WebP photographs with automatic EXIF and GPS metadata removal.',
      categoriesTitle: 'Content Categories',
      categoriesSubtitle: 'Twelve public discussion areas open to civic debate, daily life, culture, and social critique.',
      filterAllGovernorates: 'All 24 Governorates',
      filterAllCategories: 'All 12 Categories',
      filterAllMedia: 'Videos & Photos',
      filterMediaVideo: 'Videos Only',
      filterMediaPhoto: 'Photos Only',
      filterDateAny: 'Any Time',
      filterDateToday: 'Last 24 Hours',
      filterDateWeek: 'Last 7 Days',
      searchPlaceholder: 'Search titles, descriptions, or tags...',
      sortLatest: 'Latest',
      sortViews: 'Most Viewed',
      sortDiscussed: 'Most Discussed',
      sortTrending: 'Trending Score',
      trendingFormulaLabel: 'Transparent formula: (Views + 6 × Unique Discussants) ÷ Time Decay — zero Likes or paid boosts.',
      trendingTagsTitle: 'Trending Topics & Hashtags',
      totalPostsMetric: 'Published Media',
      totalViewsMetric: 'Deduplicated Views',
      totalCommentsMetric: 'Public Comments',
      weeklyVelocityTitle: '7-Day Publishing Velocity',
      activeTagFilterLabel: 'Tag filter',
      noLikesNote: 'No Likes · No Dislikes · Ranked by Views & Discussion',
      emptyLiveFeedTitle: 'No Publications Match Yet',
      emptyLiveFeedBody: 'No posts have been published under these filters yet. Publish an anonymous video or photo to start the conversation.',
      previewLabel: 'Verified Media',
      exifClearedLabel: 'EXIF Cleared',
      viewsLabel: 'views',
      commentsLabel: 'comments',
    },
    create: {
      title: 'Create Publication',
      subtitle: 'Publish an anonymous video or photograph with optional manual governorate tagging.',
      mediaTypeLabel: 'Publication Format',
      videoOption: 'Video (MP4 / WebM · max 50 MB)',
      photoOption: 'Photograph (JPG / PNG / WebP · max 10 MB)',
      fileLabel: 'Media File',
      fileHintVideo: 'Select an MP4 or WebM video. A clean thumbnail is extracted automatically.',
      fileHintPhoto: 'Select a JPG, PNG, or WebP photo. All EXIF and GPS metadata is stripped on upload.',
      titleLabel: 'Title',
      titlePlaceholder: 'Concise, descriptive headline...',
      descLabel: 'Description',
      descPlaceholder: 'Share context, public observations, or questions for discussion...',
      tagsLabel: 'Tags (Optional)',
      tagsPlaceholder: 'e.g. transit, tunis, youth',
      categoryLabel: 'Category',
      governorateLabel: 'Governorate (Optional Manual Tag)',
      optionalGovernorate: 'Do not tag a governorate',
      securityChecklistTitle: 'Privacy & Upload Pipeline',
      securityChecklist: [
        'EXIF & GPS coordinates stripped automatically before storage.',
        'Magic-byte inspection validates MP4, WebM, JPG, PNG, and WebP files.',
        'Published under your active anonymous pseudonym—never linked to real identity.',
        'Delivered via short-lived signed media URLs with Range streaming for video.',
      ],
      publishButton: 'Publish Anonymously',
      uploadingLabel: 'Uploading & Sanitizing...',
      sessionRequiredNotice: 'An active anonymous session is required to publish.',
      quickTempSessionBtn: 'Start Temporary Session',
    },
    postDetail: {
      title: 'Publication Details',
      subtitle: 'Discussion-first viewer with deduplicated view counts and zero reaction buttons.',
      backToFeed: 'Back to Feed',
      commentsTitle: 'Public Discussion & Nested Replies',
      commentsSubtitle: 'Comments support structured replies and anonymous pseudonyms without private messaging.',
      commentPlaceholder: 'Add a constructive public comment...',
      postCommentBtn: 'Post Comment',
      replyPlaceholder: 'Write a reply...',
      replyAction: 'Reply',
      reportAction: 'Report Post',
      reportModalTitle: 'Report Publication',
      reportReasonLabel: 'Reason',
      reportDetailsLabel: 'Additional Context (Optional)',
      reportSubmitBtn: 'Submit Report',
      reportSuccess: 'Report submitted for moderation review.',
      viewCounterNote: 'Views are deduplicated per session per day to prevent artificial inflation.',
      emptyComments: 'No comments yet. Start the discussion below.',
      noPostSelected: 'Select any publication from Explore, Video Feed, or Photo Feed to inspect it.',
      reportReasons: [
        { value: 'Harassment or Targeted Abuse', label: 'Harassment or Targeted Abuse' },
        { value: 'Doxxing / Private Data', label: 'Doxxing / Private Personal Data' },
        { value: 'Threats of Violence', label: 'Threats of Violence' },
        { value: 'Spam or Artificial Manipulation', label: 'Spam or Artificial Manipulation' },
        { value: 'Non-Consensual Content', label: 'Non-Consensual Content' },
        { value: 'Other Violation', label: 'Other Guideline Violation' },
      ],
    },
    identity: {
      title: 'Anonymous Identity Settings',
      subtitle: 'Choose between immediate temporary access or a persistent pseudonym backed by a cryptographic recovery secret.',
      activeSessionTitle: 'Active Anonymous Session',
      noSessionTitle: 'No Active Session Yet',
      noSessionBody: 'Start a temporary session for immediate access, create a persistent identity with a recovery secret, or recover an existing persistent pseudonym.',
      pseudonymLabel: 'Pseudonym',
      modeLabel: 'Mode',
      expiresLabel: 'Session Expires',
      endSessionAction: 'End Session',
      modeATitle: 'Mode A: Temporary Anonymous',
      modeADesc: 'Immediate access without registration. Generates a random pseudonym tied only to a 24-hour temporary session.',
      startTempAction: 'Start Temporary Session',
      modeBTitle: 'Mode B: Persistent Anonymous',
      modeBDesc: 'Generates a permanent random pseudonym paired with a cryptographic recovery secret. Only an scrypt hash is stored server-side.',
      createPersistentAction: 'Create Persistent Identity',
      secretVaultTitle: 'Save Your Recovery Secret Now',
      secretVaultWarning: 'This secret is shown once and never stored in plaintext or accessible to administrators. Without it, this identity cannot be recovered.',
      copySecretAction: 'Copy Secret',
      copiedLabel: 'Copied',
      downloadSecretAction: 'Download Backup (.txt)',
      dismissSecretAction: 'I Have Saved My Secret',
      recoverTitle: 'Recover Persistent Identity',
      recoverSubtitle: 'Sign in from another device using your permanent pseudonym and recovery secret. Protected by rate limiting.',
      pseudonymPlaceholder: 'e.g. carthage_falcon_4f2a',
      recoverySecretLabel: 'Recovery Secret',
      recoverySecretPlaceholder: 'TGZ-XXXX-XXXX-XXXX-XXXX-...',
      recoverAction: 'Recover Identity',
      rotateTitle: 'Rotate Recovery Secret',
      rotateSubtitle: 'Replace your existing recovery secret with a fresh cryptographic key and optionally revoke other active sessions.',
      currentSecretLabel: 'Current Recovery Secret',
      revokeOthersLabel: 'Revoke all other active sessions for this identity',
      rotateAction: 'Generate New Secret',
      isolationBanner: 'Strict Isolation: Switching between Mode A and Mode B creates a brand-new identity and never links temporary history to persistent accounts.',
      guaranteesTitle: 'Identity Isolation Guarantees',
      guarantees: [
        'No real name, email address, or phone number required.',
        'Temporary and persistent identities are never silently linked.',
        'Recovery secrets are hashed with scrypt and never readable by administrators.',
        'Recovery attempts are protected with server-side rate limiting.',
      ],
      sidebarNoSession: 'No active identity',
    },
    profile: {
      title: 'Public Profile',
      subtitle: 'Public pseudonym activity and optional Telegram contact link.',
      backLabel: 'Back',
      noUserSelected: 'Select any pseudonym on a post or comment to view their profile.',
      memberSinceLabel: 'Member since',
      postsCountLabel: 'Public Posts',
      commentsCountLabel: 'Comments',
      publicationsTitle: 'Public Publications',
      emptyPosts: 'This user has not published any public media yet.',
      contactTelegramBtn: 'Contact on Telegram',
      telegramNotLinkedBtn: 'Telegram Not Linked',
      telegramNotLinkedHint: 'This user has not linked a Telegram account, so direct contact is disabled.',
      telegramLinkedBadge: 'Telegram Linked',
      viewMyProfileBtn: 'View My Profile',
      linkCardTitle: 'Link Telegram Account (Optional)',
      linkCardDesc: 'Connect your Telegram @username so other users can reach you from your profile with one click. Leave empty or unlink anytime.',
      usernameLabel: 'Telegram Username',
      usernamePlaceholder: 'e.g. @your_telegram_handle',
      saveTelegramBtn: 'Save Telegram',
      unlinkTelegramBtn: 'Unlink Telegram',
      savedSuccess: 'Telegram account linked to your profile.',
      unlinkedSuccess: 'Telegram link removed from your profile.',
      openTelegramTest: 'Open in Telegram',
    },
    privacy: {
      title: 'Privacy Center',
      subtitle: 'Plain-language transparency on what فكر الأحرار collects, why it exists, and the honest boundaries of anonymity.',
      honestyBanner: 'فكر الأحرار prioritizes privacy by design, but does not promise absolute anonymity. Hosting and edge providers may process technical connection metadata.',
      cards: [
        {
          title: 'What Is Never Collected',
          body: 'Ordinary users are never asked for real names, emails, phone numbers, home addresses, or browser GPS permissions. Application analytics do not store IP addresses.',
        },
        {
          title: 'What Technical State Exists',
          body: 'Anonymous session tokens, hashed recovery secrets (Mode B), voluntary governorate counts (aggregated above minimum thresholds), and public media/comments.',
        },
        {
          title: 'Media Metadata Removal',
          body: 'Every uploaded photograph has EXIF camera identifiers and embedded GPS coordinates stripped before storage and CDN delivery.',
        },
        {
          title: 'Retention & Infrastructure Logs',
          body: 'Deleted publications are purged from active views and queued for storage removal. Infrastructure edge logs are documented transparently and minimized.',
        },
      ],
      postureTitle: 'Verified Runtime Safeguards',
      postureBotLabel: 'Automated Abuse Protection',
      postureBotTurnstile: 'Cloudflare Turnstile + Rate Limiting',
      postureBotFallback: 'Adaptive Sliding Rate Limits Active',
      postureGpsLabel: 'Browser Geolocation & Camera',
      postureExifLabel: 'Automatic EXIF & GPS Stripping',
      postureIpLabel: 'Database IP Persistence',
      postureRateLimitLabel: 'Sliding-Window Rate Limiting',
      postureModerationLabel: 'Multilingual AI Safety Filter',
      postureEnabledValue: 'Enforced',
      postureZeroValue: 'Disabled (Zero Storage)',
    },
    guidelines: {
      title: 'Community Guidelines',
      subtitle: 'Protecting open Tunisian public discourse while preventing targeted harm.',
      protectedTitle: 'Protected Public Expression',
      protectedBody: 'Legitimate political criticism, economic analysis, civic complaints, and social debate in Arabic, Tunisian Derja, French, or English are explicitly protected and never auto-censored.',
      prohibitedTitle: 'Prohibited Harm',
      prohibitedItems: [
        'Credible threats of violence or incitement to physical harm.',
        'Doxxing: publishing private addresses, phone numbers, IDs, or non-public personal details.',
        'Targeted harassment, blackmail, or non-consensual intimate imagery.',
        'Coordinated spam, artificial view manipulation, or illegal material.',
      ],
      moderationTiersTitle: 'Automated Moderation Outcomes & Appeals',
      tiers: [
        { tier: 'SAFE', meaning: 'Content is published immediately to the feed.' },
        { tier: 'REVIEW', meaning: 'Temporarily held for human moderator evaluation with appeal support.' },
        { tier: 'CRITICAL', meaning: 'Immediately restricted to prevent harm and escalated for priority review.' },
      ],
      statsTitle: 'Live Moderation Transparency Log',
      totalEvaluatedLabel: 'Total Evaluated',
      safeLabel: 'Published (SAFE)',
      reviewLabel: 'Held for Review',
      criticalLabel: 'Restricted (CRITICAL)',
      appealsLabel: 'Appeals Pending',
      myFlaggedTitle: 'Your Flagged Items & Appeals',
      myFlaggedEmpty: 'No items from your active anonymous session are held for moderation review.',
      signInHint: 'Start or recover an anonymous session to view held submissions or file an appeal.',
      appealBtn: 'Request Human Review',
      appealPlaceholder: 'Explain why this publication or comment follows community guidelines (min 10 chars)...',
      submitAppealAction: 'Submit Appeal',
      appealSubmittedBadge: 'Appeal Submitted',
      reviewBannerTitle: 'Submission Held for Human Review (REVIEW)',
      criticalBannerTitle: 'Submission Restricted by Safety Guardrails (CRITICAL)',
      rationaleLabel: 'Automated Rationale',
    },
    admin: {
      title: 'Super Admin Dashboard',
      subtitle: 'Protected administrative architecture with strict privacy boundaries and audited actions.',
      guardrailTitle: 'Zero-Identity Administrator Guardrail',
      guardrailBody: 'Administrators can review flagged content, appeals, and aggregate platform health—never real-world identities, recovery secrets, or precise user locations.',
      signInAction: 'Sign In as Administrator',
      signOutAction: 'Sign Out',
      signedInLabel: 'Verified Administrator',
      signInRequiredHint: 'Sign in with an authorized Firebase administrator account to inspect the moderation queue, user reports, appeals, and audit logs.',
      tabQueue: 'Moderation Queue',
      tabAppeals: 'Appeals',
      tabReports: 'User Reports',
      tabAudit: 'Audit Log',
      emptyQueue: 'No pending items in the moderation queue.',
      emptyAppeals: 'No author appeals awaiting review.',
      emptyReports: 'No open user reports.',
      emptyAudit: 'No administrative actions recorded yet.',
      notesPlaceholder: 'Optional audit note explaining this decision...',
      approveBtn: 'Approve (SAFE)',
      holdBtn: 'Keep in Review',
      restrictBtn: 'Restrict (CRITICAL)',
      removeBtn: 'Remove Content',
      dismissReportBtn: 'Dismiss Report',
      previewMediaBtn: 'Inspect Protected Media',
      healthyLabel: 'Healthy',
      degradedLabel: 'Degraded',
      aggregateLabel: 'Aggregate',
      metrics: [
        'Total Anonymous Identities',
        'Active Anonymous Sessions',
        'Total Publications',
        'Total Comments',
        'Aggregate Views',
        'Governorate Participation Stats',
        'Trending Categories',
        'Moderation Queue',
        'User Reports',
        'Appeals',
        'Media Storage Usage',
        'Bandwidth Consumption',
        'Security Events',
        'Platform Health',
      ],
    },
    footer: {
      copyright: 'فكر الأحرار · Privacy-First Community',
      noFakeData: 'Voluntary Participation · Anonymous by Design',
    },
  },
  fr: {
    brandName: 'فكر الأحرار',
    brandShort: 'فكر الأحرار',
    slogan: 'Votre Voix. Votre Identité. Votre Secret.',
    phaseBadge: 'فكر الأحرار · Réseau Privé',
    navGroups: {
      discover: 'Découvrir',
      participate: 'Participer',
      trust: 'Confiance & Gouvernance',
    },
    nav: {
      home: 'Carte Tunisie Pulse',
      map: 'Carte Tunisie Pulse',
      explore: 'Explorer',
      trending: 'Tendances',
      videos: 'Fil Vidéo',
      photos: 'Fil Photo',
      categories: 'Catégories',
      create: 'Publier',
      'post-detail': 'Détail du Post',
      comments: 'Commentaires',
      identity: 'Identité Anonyme',
      profile: 'Profil Utilisateur',
      privacy: 'Centre de Confidentialité',
      guidelines: 'Charte Communautaire',
      admin: 'Console Admin',
    },
    actions: {
      createPublication: 'Créer une Publication',
      addMyPresence: 'Ajouter Ma Présence',
      exploreMap: 'Ouvrir la Carte',
      openFeed: 'Explorer les Débats',
      inspectIdentity: 'Modes d’Identité',
      close: 'Fermer',
      confirmSelection: 'Prévisualiser le Choix',
      clearFilters: 'Réinitialiser',
      mapView: 'Vue Carte',
      statsView: 'Vue Statistiques',
    },
    home: {
      kicker: 'Communauté Numérique Tunisienne Indépendante',
      headline: 'Exprimez-vous librement à travers les 24 gouvernorats de Tunisie sans révéler votre identité.',
      lead: 'فكر الأحرار (Fikr Al-Ahrar) associe un réseau social anonyme vidéo et photo à une carte participative régionale volontaire. Conçu dès l’origine pour la confidentialité : aucun vrai nom, aucun téléphone, aucun GPS, aucun Like et aucune messagerie privée.',
      heroMetaBadge: '24 Gouvernorats · 12 Catégories · 4 Langues (TN / AR / FR / EN)',
      principlesTitle: 'Principes Fondamentaux',
      principlesLead: 'Chaque choix technique protège la liberté d’expression et réduit au minimum les données collectées.',
      principles: [
        { title: 'Anonyme par Défaut', detail: 'Naviguez librement ou publiez via un pseudonyme temporaire ou persistant sans e-mail ni numéro de téléphone.' },
        { title: 'Aucun Pistage Précis', detail: 'Aucune autorisation GPS ni géolocalisation IP pour déterminer votre gouvernorat. Le choix est manuel et volontaire.' },
        { title: 'Zéro Like ni Boucle Addictive', detail: 'Pas de Likes, Dislikes, Stories ou messages privés. Uniquement vidéos, photographies, vues et commentaires.' },
        { title: 'Modération IA Responsable', detail: 'Prend en charge l’arabe, la derja tunisienne, le français et l’anglais tout en protégeant la critique politique légitime.' },
      ],
      roadmapTitle: 'Feuille de Route Incrémentale',
      roadmapLead: 'Les neuf jalons de l’architecture sont en service : identité anonyme, médias nettoyés, carte Tunisie Pulse, modération IA et sécurité renforcée.',
      phasePrefix: 'Phase',
      phaseCompletedLabel: 'Terminé',
      phaseActiveLabel: 'En cours',
      phaseQueuedLabel: 'Prévu',
      phases: [
        { num: '01', title: 'Fondation, Identité & Navigation', status: 'complete', summary: 'Design éditorial sombre, interface 4 langues RTL/LTR, 24 gouvernorats et structure des 14 sections.' },
        { num: '02', title: 'Identité Anonyme & Récupération', status: 'complete', summary: 'Sessions temporaires, pseudonymes persistants et secrets de récupération hachés.' },
        { num: '03', title: 'Base PostgreSQL & Sécurité', status: 'complete', summary: 'Migrations structurées, contrôles serveur stricts et fonctions transactionnelles sécurisées.' },
        { num: '04', title: 'Publications Vidéo, Photo & Commentaires', status: 'complete', summary: 'Streaming MP4/WebM, suppression EXIF, compteurs de vues, signalements et fils imbriqués.' },
        { num: '05', title: 'Carte Tunisie Pulse en Direct', status: 'complete', summary: 'Compteurs issus de la base réelle, seuils d’agrégation et protection anti-doublon.' },
        { num: '06', title: 'Découverte & Tendances Transparentes', status: 'complete', summary: 'Classement transparent par vues récentes, discussions uniques et récence.' },
        { num: '07', title: 'Modération IA Remplaçable', status: 'complete', summary: 'Pipeline multilingue SAFE / REVIEW / CRITICAL avec procédure d’appel.' },
        { num: '08', title: 'Tableau de Bord Super Admin', status: 'complete', summary: 'Métriques agrégées, file de modération et garde-fous stricts sans identité.' },
        { num: '09', title: 'Sécurité & Mise en Production', status: 'complete', summary: 'Limitation de débit, protection anti-bot, purge automatique et durcissement serveur.' },
      ],
      visualSystemTitle: 'Système Graphique Éditorial',
      visualSystemNote: 'Ces cadres illustrent la présentation vidéo et photo éditoriale aux côtés des fils réels.',
    },
    map: {
      title: 'Carte Tunisie Pulse',
      subtitle: 'Découvrez la participation volontaire et auto-déclarée dans les 24 gouvernorats. Ne constitue pas un sondage représentatif.',
      integrityTitle: 'Règles Strictes d’Intégrité des Données',
      integrityBody: 'Les compteurs proviennent uniquement de la base anonyme réelle. فكر الأحرار n’utilise ni GPS ni IP, ne fabrique aucun chiffre et masque les petits totaux sous k ≥ 5.',
      searchPlaceholder: 'Rechercher parmi les 24 gouvernorats...',
      totalRecordedParticipants: 'Participants Uniques Enregistrés',
      totalGovernorates: 'Gouvernorats Couverts',
      minThresholdLabel: 'Seuil d’Agrégation',
      leaderboardTitle: 'Répertoire & Participation Régionale',
      trendsTitle: 'Tendances Quotidiennes, Hebdo & Mensuelles',
      activityTitle: 'Activité Régionale Agrégée Récente',
      emptyDatabaseNotice: 'Aucune participation enregistrée pour le moment. Choisissez votre gouvernorat via Ajouter Ma Présence pour contribuer de manière anonyme.',
      selectGovernoratePrompt: 'Sélectionnez un gouvernorat sur la carte ou la liste pour afficher son panneau régional.',
      presenceModalTitle: 'Ajouter Ma Présence (Sélection Manuelle)',
      presenceNoGpsNotice: 'Aucune permission GPS, aucun repérage IP et aucune identité réelle ne sont demandés.',
      presenceLocalPreviewNote: 'Une seule participation dédupliquée est conservée par session anonyme, modifiable ou révocable à tout moment.',
      recordedValue: 'Participations anonymes vérifiées (visites exclues)',
      thresholdValue: 'Petits totaux (< 5) masqués',
      popularCategoriesLabel: 'Thèmes Régionaux Fréquents',
      regionalPostsLabel: 'Publications Associées',
      activeGovernoratesLabel: 'Gouvernorats actifs',
      changePresenceAction: 'Changer de Gouvernorat',
      withdrawPresenceAction: 'Retirer Ma Présence',
      yourCurrentPresenceLabel: 'Votre gouvernorat enregistré',
      suppressedBelowThreshold: '< 5 (Protégé)',
      intensityLegendLabel: 'Intensité de participation',
      macroRegionsTitle: 'Répartition par Grande Région',
      notAPollNotice: 'Participation volontaire auto-déclarée uniquement — ne constitue pas un sondage statistique représentatif.',
      recordingPresenceLabel: 'Enregistrement...',
      presenceUpdatedMsg: 'Votre gouvernorat volontaire a été enregistré de façon anonyme.',
      presenceWithdrawnMsg: 'Votre participation volontaire a été retirée.',
      noActivityYet: 'Aucune activité régionale enregistrée pour le moment.',
      postsUnit: 'publications',
      regionLabels: {
        'north-east': 'Nord-Est',
        'north-west': 'Nord-Ouest',
        'center-east': 'Centre-Est',
        'center-west': 'Centre-Ouest',
        'south-east': 'Sud-Est',
        'south-west': 'Sud-Ouest',
      },
      windowLabels: { h24: '24h', d7: '7j', d30: '30j' },
      domainWarningTitle: 'Vérifiez le lien officiel',
      domainWarningBody: 'Méfiez-vous des pages imitatrices. فكر الأحرار ne demande jamais votre numéro de téléphone, e-mail, mot de passe ou GPS.',
      batchNoticeLabel: 'Mise à jour périodique confidentielle',
      batchUpdatedAtLabel: 'Dernière capture',
      batchNextRefreshLabel: 'Prochain lot',
      batchIntervalLabel: 'Actualisé toutes les 2 min',
      presenceQueuedMsg: 'Votre choix a été enregistré confidentiellement et apparaîtra au prochain lot périodique pour protéger le timing.',
      ageGroupModalLabel: 'Tranche d’âge (Optionnel)',
      ageGroupOptionalHint: 'Agrégée anonymement sans lien avec vous. Les totaux inférieurs à 5 restent masqués.',
      ageGroupPreferNotToSay: 'Ne pas préciser',
      ageBreakdownTitle: 'Répartition par âge',
      ageBreakdownEmpty: 'Aucune tranche au-dessus du seuil pour le moment.',
      participationModeTitle: 'Choisissez votre mode de participation',
      modeMapOnlyTitle: 'Présence sur la carte uniquement',
      modeMapOnlyDesc: 'Signalement régional en un clic sans créer de compte pseudonyme.',
      modePseudonymTitle: 'Compte Pseudonyme (Publications & Débats)',
      modePseudonymDesc: 'Obtenez un pseudonyme anonyme pour publier des médias, commenter et gérer vos recours.',
      modeActiveText: 'Actif',
      confirmMapOnlyBtn: 'Enregistrer sur la carte',
      createTempAndSaveBtn: 'Créer Pseudonyme & Enregistrer',
      pseudonymCreatedWithPresenceMsg: 'Pseudonyme anonyme créé et présence régionale enregistrée.',
      faqTitle: 'Comment nous protégeons votre vie privée',
      faqSubtitle: 'Réponses claires sur l’anonymat, les lots périodiques et la sécurité.',
      faqItems: [
        {
          q: 'Collectez-vous ma position GPS, mon adresse IP ou mon numéro ?',
          a: 'Jamais. Vous choisissez votre gouvernorat manuellement. فكر الأحرار ne demande aucun accès GPS, ne stocke pas d’IP et supprime automatiquement les métadonnées EXIF/GPS des images.',
        },
        {
          q: 'Pourquoi les compteurs ne bougent-ils pas à la seconde exacte du clic ?',
          a: 'Les compteurs publics s’actualisent par lots toutes les 2 minutes et masquent les totaux sous 5 afin d’empêcher toute corrélation temporelle.',
        },
        {
          q: 'Ma tranche d’âge optionnelle est-elle reliée à mes publications ?',
          a: 'Non. Elle reste facultative et n’alimente que des statistiques régionales agrégées sans lien avec votre pseudonyme.',
        },
        {
          q: 'Puis-je participer à la carte sans créer de pseudonyme ?',
          a: 'Oui. Utilisez « Présence sur la carte uniquement » en un clic, ou créez un pseudonyme plus tard si vous souhaitez publier ou commenter.',
        },
      ],
    },
    feeds: {
      exploreTitle: 'Explorer la Tunisie',
      exploreSubtitle: 'Filtrez les vidéos et photographies publiques par gouvernorat, catégorie et période.',
      trendingTitle: 'Discussions Tendances',
      trendingSubtitle: 'Classées de manière transparente selon les vues récentes, l’activité de discussion et la date—jamais par Likes.',
      videosTitle: 'Fil Vidéo',
      videosSubtitle: 'Vidéos MP4 et WebM avec lecture adaptative et vignettes.',
      photosTitle: 'Fil Photo',
      photosSubtitle: 'Photos JPG, PNG et WebP avec suppression automatique des données EXIF et GPS.',
      categoriesTitle: 'Catégories de Contenu',
      categoriesSubtitle: 'Douze espaces de discussion publics ouverts au débat civique, à la culture et à la vie quotidienne.',
      filterAllGovernorates: 'Les 24 Gouvernorats',
      filterAllCategories: 'Les 12 Catégories',
      filterAllMedia: 'Vidéos & Photos',
      filterMediaVideo: 'Vidéos Uniquement',
      filterMediaPhoto: 'Photos Uniquement',
      filterDateAny: 'Toute Période',
      filterDateToday: 'Dernières 24h',
      filterDateWeek: '7 Derniers Jours',
      searchPlaceholder: 'Rechercher par titre, description ou tag...',
      sortLatest: 'Plus Récents',
      sortViews: 'Plus Vus',
      sortDiscussed: 'Plus Débattus',
      sortTrending: 'Score Tendance',
      trendingFormulaLabel: 'Formule transparente : (Vues + 6 × Participants Uniques) ÷ Décroissance Temporelle — aucun Like ni boost payant.',
      trendingTagsTitle: 'Sujets & Hashtags Tendances',
      totalPostsMetric: 'Médias Publiés',
      totalViewsMetric: 'Vues Dédupliquées',
      totalCommentsMetric: 'Commentaires Publics',
      weeklyVelocityTitle: 'Activité de Publication (7 Jours)',
      activeTagFilterLabel: 'Filtre hashtag',
      noLikesNote: 'Sans Likes · Sans Dislikes · Classé par Vues & Débats',
      emptyLiveFeedTitle: 'Aucune Publication Pour le Moment',
      emptyLiveFeedBody: 'Aucune publication ne correspond encore à ces filtres. Publiez une vidéo ou photo anonyme pour lancer le débat.',
      previewLabel: 'Média Vérifié',
      exifClearedLabel: 'EXIF Supprimé',
      viewsLabel: 'vues',
      commentsLabel: 'commentaires',
    },
    create: {
      title: 'Créer une Publication',
      subtitle: 'Publiez une vidéo ou une photo anonyme avec un choix manuel optionnel du gouvernorat.',
      mediaTypeLabel: 'Format de Publication',
      videoOption: 'Vidéo (MP4 / WebM · max 50 Mo)',
      photoOption: 'Photographie (JPG / PNG / WebP · max 10 Mo)',
      fileLabel: 'Fichier Média',
      fileHintVideo: 'Choisissez une vidéo MP4 ou WebM. Une vignette propre est générée automatiquement.',
      fileHintPhoto: 'Choisissez une photo JPG, PNG ou WebP. Toutes les métadonnées EXIF et GPS sont supprimées.',
      titleLabel: 'Titre',
      titlePlaceholder: 'Titre clair et concis...',
      descLabel: 'Description',
      descPlaceholder: 'Partagez le contexte, vos observations ou questions...',
      tagsLabel: 'Tags (Optionnel)',
      tagsPlaceholder: 'ex. transport, tunis, jeunesse',
      categoryLabel: 'Catégorie',
      governorateLabel: 'Gouvernorat (Optionnel et Manuel)',
      optionalGovernorate: 'Ne pas indiquer de gouvernorat',
      securityChecklistTitle: 'Pipeline Confidentialité & Envoi',
      securityChecklist: [
        'Suppression automatique des métadonnées EXIF et GPS avant stockage.',
        'Validation stricte par signature binaire (MP4, WebM, JPG, PNG, WebP).',
        'Publication liée uniquement à votre pseudonyme anonyme actif.',
        'Diffusion via URL signées à durée limitée et streaming vidéo adaptatif.',
      ],
      publishButton: 'Publier Anonymement',
      uploadingLabel: 'Envoi & Nettoyage...',
      sessionRequiredNotice: 'Une session anonyme active est requise pour publier.',
      quickTempSessionBtn: 'Démarrer Session Temporaire',
    },
    postDetail: {
      title: 'Détail de la Publication',
      subtitle: 'Cadre de lecture épuré avec compteur de vues, signalement et sans bouton de réaction.',
      backToFeed: 'Retour au Fil',
      commentsTitle: 'Discussion Publique & Réponses',
      commentsSubtitle: 'Commentaires imbriqués sous pseudonymes anonymes, sans messagerie privée.',
      commentPlaceholder: 'Ajoutez un commentaire public constructif...',
      postCommentBtn: 'Publier le Commentaire',
      replyPlaceholder: 'Écrire une réponse...',
      replyAction: 'Répondre',
      reportAction: 'Signaler',
      reportModalTitle: 'Signaler la Publication',
      reportReasonLabel: 'Motif',
      reportDetailsLabel: 'Précisions (Optionnel)',
      reportSubmitBtn: 'Envoyer le Signalement',
      reportSuccess: 'Signalement enregistré pour examen.',
      viewCounterNote: 'Les vues sont dédupliquées par session et par jour.',
      emptyComments: 'Aucun commentaire pour le moment. Lancez la discussion.',
      noPostSelected: 'Sélectionnez une publication depuis Explorer, Fil Vidéo ou Fil Photo.',
      reportReasons: [
        { value: 'Harassment or Targeted Abuse', label: 'Harcèlement ou Abus Ciblé' },
        { value: 'Doxxing / Private Data', label: 'Doxxing / Données Personnelles Privées' },
        { value: 'Threats of Violence', label: 'Menaces de Violence' },
        { value: 'Spam or Artificial Manipulation', label: 'Spam ou Manipulation Artificielle' },
        { value: 'Non-Consensual Content', label: 'Contenu Non Consenti' },
        { value: 'Other Violation', label: 'Autre Infraction à la Charte' },
      ],
    },
    identity: {
      title: 'Paramètres d’Identité Anonyme',
      subtitle: 'Choisissez entre l’accès temporaire immédiat ou un pseudonyme persistant protégé par un secret cryptographique.',
      activeSessionTitle: 'Session Anonyme Active',
      noSessionTitle: 'Aucune Session Active',
      noSessionBody: 'Démarrez une session temporaire immédiate, créez un pseudonyme persistant avec secret de récupération, ou restaurez un compte existant.',
      pseudonymLabel: 'Pseudonyme',
      modeLabel: 'Mode',
      expiresLabel: 'Expiration de Session',
      endSessionAction: 'Fermer la Session',
      modeATitle: 'Mode A : Anonyme Temporaire',
      modeADesc: 'Accès immédiat sans inscription. Génère un pseudonyme aléatoire lié uniquement à une session de 24 heures.',
      startTempAction: 'Démarrer Session Temporaire',
      modeBTitle: 'Mode B : Anonyme Persistant',
      modeBDesc: 'Génère un pseudonyme permanent et un secret de récupération cryptographique. Seul un condensat scrypt est stocké.',
      createPersistentAction: 'Créer Identité Persistante',
      secretVaultTitle: 'Enregistrez Votre Secret Maintenant',
      secretVaultWarning: 'Ce secret est affiché une seule fois et n’est jamais lisible par les administrateurs. Sans lui, la récupération est impossible.',
      copySecretAction: 'Copier le Secret',
      copiedLabel: 'Copié',
      downloadSecretAction: 'Télécharger (.txt)',
      dismissSecretAction: 'J’ai Enregistré Mon Secret',
      recoverTitle: 'Récupérer une Identité Persistante',
      recoverSubtitle: 'Connectez-vous depuis un autre appareil avec votre pseudonyme permanent et votre secret de récupération.',
      pseudonymPlaceholder: 'ex. carthage_falcon_4f2a',
      recoverySecretLabel: 'Secret de Récupération',
      recoverySecretPlaceholder: 'TGZ-XXXX-XXXX-XXXX-XXXX-...',
      recoverAction: 'Récupérer l’Identité',
      rotateTitle: 'Renouveler le Secret de Récupération',
      rotateSubtitle: 'Remplacez votre secret actuel par une nouvelle clé cryptographique et révoquez éventuellement les autres sessions.',
      currentSecretLabel: 'Secret Actuel',
      revokeOthersLabel: 'Révoquer toutes les autres sessions actives',
      rotateAction: 'Générer Nouveau Secret',
      isolationBanner: 'Isolation Stricte : Changer de mode crée une nouvelle identité totalement indépendante sans jamais lier l’historique temporaire.',
      guaranteesTitle: 'Garanties d’Isolation',
      guarantees: [
        'Aucun nom réel, e-mail ou numéro de téléphone exigé.',
        'Les identités temporaires et persistantes ne sont jamais reliées silencieusement.',
        'Les secrets de récupération sont hachés via scrypt et invisibles aux administrateurs.',
        'Tentatives de récupération protégées par limitation de débit.',
      ],
      sidebarNoSession: 'Aucune identité active',
    },
    profile: {
      title: 'Profil Public',
      subtitle: 'Activité publique du pseudonyme et lien Telegram optionnel.',
      backLabel: 'Retour',
      noUserSelected: 'Cliquez sur un pseudonyme dans une publication ou un commentaire pour voir son profil.',
      memberSinceLabel: 'Membre depuis',
      postsCountLabel: 'Publications',
      commentsCountLabel: 'Commentaires',
      publicationsTitle: 'Publications Publiques',
      emptyPosts: 'Cet utilisateur n’a encore rien publié publiquement.',
      contactTelegramBtn: 'Contacter sur Telegram',
      telegramNotLinkedBtn: 'Telegram Non Lié',
      telegramNotLinkedHint: 'Cet utilisateur n’a pas lié de compte Telegram ; le bouton est désactivé.',
      telegramLinkedBadge: 'Telegram Lié',
      viewMyProfileBtn: 'Voir Mon Profil',
      linkCardTitle: 'Lier un Compte Telegram (Optionnel)',
      linkCardDesc: 'Ajoutez votre nom d’utilisateur Telegram pour permettre aux autres utilisateurs de vous contacter en un clic depuis votre profil.',
      usernameLabel: 'Nom d’utilisateur Telegram',
      usernamePlaceholder: 'ex. @votre_pseudo_telegram',
      saveTelegramBtn: 'Enregistrer Telegram',
      unlinkTelegramBtn: 'Délier Telegram',
      savedSuccess: 'Compte Telegram lié à votre profil.',
      unlinkedSuccess: 'Lien Telegram retiré de votre profil.',
      openTelegramTest: 'Ouvrir dans Telegram',
    },
    privacy: {
      title: 'Centre de Confidentialité',
      subtitle: 'Transparence complète sur les données traitées par فكر الأحرار et les limites réelles de l’anonymat en ligne.',
      honestyBanner: 'فكر الأحرار applique la confidentialité dès la conception, sans promettre un anonymat absolu : les hébergeurs peuvent traiter des journaux techniques de connexion.',
      cards: [
        {
          title: 'Ce Qui N’est Jamais Collecté',
          body: 'Aucun nom réel, e-mail, téléphone, adresse ni permission GPS. Les statistiques applicatives ne stockent pas les adresses IP.',
        },
        {
          title: 'Données Techniques Nécessaires',
          body: 'Jetons de session anonymes, empreintes hachées de récupération (Mode B), compteurs régionaux agrégés et publications publiques.',
        },
        {
          title: 'Nettoyage des Médias',
          body: 'Chaque photo téléversée est nettoyée de ses balises EXIF et coordonnées GPS avant stockage.',
        },
        {
          title: 'Conservation & Journaux',
          body: 'Les contenus supprimés sont retirés des vues actives et purgés du stockage selon des délais définis.',
        },
      ],
      postureTitle: 'Protections Techniques Vérifiées',
      postureBotLabel: 'Protection Anti-Abus Automatisée',
      postureBotTurnstile: 'Cloudflare Turnstile + Limitation de Débit',
      postureBotFallback: 'Limitation de Débit Adaptative Active',
      postureGpsLabel: 'Géolocalisation & Caméra Navigateur',
      postureExifLabel: 'Suppression Automatique EXIF & GPS',
      postureIpLabel: 'Stockage des IP en Base',
      postureRateLimitLabel: 'Limitation de Débit Fenêtre Glissante',
      postureModerationLabel: 'Filtre de Sûreté IA Multilingue',
      postureEnabledValue: 'Actif',
      postureZeroValue: 'Désactivé (Zéro Stockage)',
    },
    guidelines: {
      title: 'Charte de la Communauté',
      subtitle: 'Protéger la libre expression publique en Tunisie tout en bloquant les atteintes ciblées.',
      protectedTitle: 'Expression Publique Protégée',
      protectedBody: 'La critique politique légitime, les analyses économiques et les débats sociaux en arabe, derja, français ou anglais sont protégés et jamais censurés automatiquement.',
      prohibitedTitle: 'Contenus Interdits',
      prohibitedItems: [
        'Menaces crédibles de violence ou incitation aux atteintes physiques.',
        'Doxxing : divulgation d’adresses privées, téléphones ou documents personnels.',
        'Harcèlement ciblé ou imagerie intime non consentie.',
        'Spam automatisé, manipulation artificielle des vues ou contenus illicites.',
      ],
      moderationTiersTitle: 'Décisions de Modération & Recours',
      tiers: [
        { tier: 'SAFE', meaning: 'Publication mise en ligne immédiatement.' },
        { tier: 'REVIEW', meaning: 'Mise en attente temporaire pour vérification humaine avec droit d’appel.' },
        { tier: 'CRITICAL', meaning: 'Restriction immédiate par sécurité et escalade prioritaire.' },
      ],
      statsTitle: 'Transparence de la Modération Automatique',
      totalEvaluatedLabel: 'Contenus Analysés',
      safeLabel: 'Publiés (SAFE)',
      reviewLabel: 'En Attente (REVIEW)',
      criticalLabel: 'Restreints (CRITICAL)',
      appealsLabel: 'Recours en Attente',
      myFlaggedTitle: 'Vos Contenus Retenus & Recours',
      myFlaggedEmpty: 'Aucun contenu de votre session anonyme active n’est retenu en file d’attente.',
      signInHint: 'Ouvrez ou restaurez une session anonyme pour consulter vos éléments retenus ou faire appel.',
      appealBtn: 'Demander une Révision',
      appealPlaceholder: 'Expliquez pourquoi ce contenu respecte la charte communautaire (10 caractères min)...',
      submitAppealAction: 'Envoyer le Recours',
      appealSubmittedBadge: 'Recours Envoyé',
      reviewBannerTitle: 'Contenu Mis en Attente pour Vérification (REVIEW)',
      criticalBannerTitle: 'Contenu Restreint par Sécurité (CRITICAL)',
      rationaleLabel: 'Motif Automatique',
    },
    admin: {
      title: 'Tableau de Bord Super Admin',
      subtitle: 'Espace d’administration protégé avec garde-fous stricts et journalisation des actions.',
      guardrailTitle: 'Garde-Fou Zéro Identité',
      guardrailBody: 'Les administrateurs consultent la file de modération, les recours et la santé globale—jamais d’identité réelle, de secret de récupération ni de position précise.',
      signInAction: 'Connexion Administrateur',
      signOutAction: 'Déconnexion',
      signedInLabel: 'Administrateur Vérifié',
      signInRequiredHint: 'Connectez-vous avec un compte administrateur Firebase autorisé pour gérer la file de modération, les recours et les signalements.',
      tabQueue: 'File de Modération',
      tabAppeals: 'Recours / Appels',
      tabReports: 'Signalements',
      tabAudit: 'Journal d’Audit',
      emptyQueue: 'Aucun contenu en attente dans la file de modération.',
      emptyAppeals: 'Aucun recours en attente de décision.',
      emptyReports: 'Aucun signalement ouvert.',
      emptyAudit: 'Aucune action administrative enregistrée.',
      notesPlaceholder: 'Note d’audit optionnelle justifiant la décision...',
      approveBtn: 'Approuver (SAFE)',
      holdBtn: 'Garder en Attente',
      restrictBtn: 'Restreindre (CRITICAL)',
      removeBtn: 'Retirer le Contenu',
      dismissReportBtn: 'Classer Sans Suite',
      previewMediaBtn: 'Inspecter le Média Protégé',
      healthyLabel: 'Opérationnel',
      degradedLabel: 'Dégradé',
      aggregateLabel: 'Agrégé',
      metrics: [
        'Identités Anonymes Totales',
        'Sessions Anonymes Actives',
        'Publications Totales',
        'Commentaires Totaux',
        'Vues Agrégées',
        'Participation par Gouvernorat',
        'Catégories Tendances',
        'File de Modération',
        'Signalements',
        'Recours / Appels',
        'Stockage Médias',
        'Bande Passante',
        'Événements de Sécurité',
        'Santé Plateforme',
      ],
    },
    footer: {
      copyright: 'فكر الأحرار · Communauté Respectueuse de la Vie Privée',
      noFakeData: 'Participation Volontaire · Anonymat Protégé',
    },
  },
  ar: {
    brandName: 'فكر الأحرار',
    brandShort: 'فكر الأحرار',
    slogan: 'صوتك. هويتك. سرّك.',
    phaseBadge: 'فكر الأحرار · شبكة تحمي خصوصيتك',
    navGroups: {
      discover: 'استكشاف',
      participate: 'مشاركة',
      trust: 'الثقة والحوكمة',
    },
    nav: {
      home: 'خريطة نبض تونس',
      map: 'خريطة نبض تونس',
      explore: 'استكشاف',
      trending: 'الرائج',
      videos: 'فيديوهات',
      photos: 'صور',
      categories: 'التصنيفات',
      create: 'إنشاء منشور',
      'post-detail': 'تفاصيل المنشور',
      comments: 'التعليقات',
      identity: 'الهوية المجهولة',
      profile: 'الملف الشخصي',
      privacy: 'مركز الخصوصية',
      guidelines: 'إرشادات المجتمع',
      admin: 'لوحة الإدارة',
    },
    actions: {
      createPublication: 'إنشاء منشور',
      addMyPresence: 'إضافة حضوري',
      exploreMap: 'فتح الخريطة التفاعلية',
      openFeed: 'تصفح النقاشات',
      inspectIdentity: 'أنظمة الهوية',
      close: 'إغلاق',
      confirmSelection: 'معاينة الاختيار',
      clearFilters: 'إعادة ضبط',
      mapView: 'عرض الخريطة',
      statsView: 'عرض الإحصائيات',
    },
    home: {
      kicker: 'منصة رقمية تونسية مستقلة',
      headline: 'عبّر عن رأيك بحرية عبر ولايات تونس الأربع والعشرين دون كشف هويتك الحقيقية.',
      lead: 'تجمع منصة فكر الأحرار بين شبكة اجتماعية مجهولة للفيديو والصور وخريطة مشاركة جهوية طوعية. صُممت وفق مبدأ الخصوصية أولاً: بلا أسماء حقيقية، بلا أرقام هواتف، بلا تتبع GPS، بلا إعجابات، وبلا رسائل خاصة.',
      heroMetaBadge: '24 ولاية · 12 تصنيفاً · 4 لغات (TN / AR / FR / EN)',
      principlesTitle: 'المبادئ المعمارية الأساسية',
      principlesLead: 'كل قرار تقني وتصميمي يهدف لحماية حرية التعبير وتقليص جمع البيانات.',
      principles: [
        { title: 'مجهول الهوية افتراضياً', detail: 'تصفح وانشر باسم مستعار مؤقت أو دائم عبر التشفير دون الحاجة لبريد إلكتروني أو هاتف.' },
        { title: 'بلا تتبع دقيق للموقع', detail: 'لا نطلب إذن GPS ولا نستخدم عنوان IP لتحديد ولايتك. الاختيار يدوي وطوعي بالكامل.' },
        { title: 'بلا إعجابات أو إغراءات تفاعلية', detail: 'لا وجود للإعجابات أو القصص أو الرسائل الخاصة؛ فقط فيديوهات وصور ومشاهدات وتعليقات.' },
        { title: 'إشراف ذكي مسؤول', detail: 'يدعم العربية والدارجة التونسية والفرنسية والإنجليزية مع حماية النقد السياسي والاجتماعي المشروع.' },
      ],
      roadmapTitle: 'خارطة البناء المرحلي',
      roadmapLead: 'اكتملت المراحل التسع بالكامل — من الهوية المجهولة وتنظيف الوسائط إلى خريطة نبض تونس والإشراف الذكي وتحصين الإنتاج.',
      phasePrefix: 'المرحلة',
      phaseCompletedLabel: 'مكتمل',
      phaseActiveLabel: 'قيد التنفيذ',
      phaseQueuedLabel: 'مخطط',
      phases: [
        { num: '01', title: 'التأسيس والهوية والتنقل', status: 'complete', summary: 'واجهة داكنة أنيقة، دعم 4 لغات مع RTL، سجل 24 ولاية، وهيكلة الأقسام الأربعة عشر.' },
        { num: '02', title: 'الهوية المجهولة والاسترجاع', status: 'complete', summary: 'جلسات مؤقتة، أسماء مستعارة دائمة، ومفاتيح استرجاع مشفرة بالهاش.' },
        { num: '03', title: 'قاعدة البيانات والأمان', status: 'complete', summary: 'تهيئة الجداول الخادمية، قيود الحماية، ودوال التحقق والعمليات الآمنة.' },
        { num: '04', title: 'النشر الاجتماعي والوسائط', status: 'complete', summary: 'رفع الفيديو MP4/WebM، حذف بيانات EXIF للصور، المشاهدات والتعليقات المتداخلة.' },
        { num: '05', title: 'خريطة نبض تونس الحية', status: 'complete', summary: 'عدادات حقيقية من قاعدة البيانات مع عتبات تجميع دنيا ومنع التكرار.' },
        { num: '06', title: 'الاستكشاف والرائج الشفاف', status: 'complete', summary: 'ترتيب شفاف حسب المشاهدات والنشاط النقاشي والحداثة دون تلاعب.' },
        { num: '07', title: 'الإشراف الآلي بالذكاء الاصطناعي', status: 'complete', summary: 'تصنيف SAFE / REVIEW / CRITICAL متعدد اللغات مع آلية تظلم ومراجعة.' },
        { num: '08', title: 'لوحة المشرف العام المحمية', status: 'complete', summary: 'مؤشرات الصحة، طابور المراجعة، وضمانات صارمة لمنع كشف أي هوية.' },
        { num: '09', title: 'تحصين الأمان وجاهزية الإنتاج', status: 'complete', summary: 'تحديد المعدل، التحقق الأمني، التنظيف التلقائي، وتحسين الأداء للإطلاق.' },
      ],
      visualSystemTitle: 'النظام البصري التحريري',
      visualSystemNote: 'توضح هذه النماذج تصميم بطاقات الفيديو والصور بالتوازي مع الخلاصات الحية.',
    },
    map: {
      title: 'خريطة نبض تونس',
      subtitle: 'استكشف المشاركة الطوعية المعلنة ذاتياً عبر 24 ولاية. لا تُعد هذه الخريطة استطلاع رأي تمثيلياً.',
      integrityTitle: 'قواعد نزاهة البيانات والخصوصية',
      integrityBody: 'تأتي الأرقام حصرياً من سجلات المشاركة المجهولة الفعلية. لا تستخدم فكر الأحرار الـ GPS أو IP أبداً، وتُخفي الأعداد الصغيرة تحت عتبة k ≥ 5.',
      searchPlaceholder: 'ابحث عن ولاية من بين 24 ولاية...',
      totalRecordedParticipants: 'المشاركون الفريدون المسجلون',
      totalGovernorates: 'الولايات المشمولة',
      minThresholdLabel: 'سياسة العتبة الدنيا',
      leaderboardTitle: 'دليل الولايات والمشاركة',
      trendsTitle: 'الاتجاهات اليومية والأسبوعية والشهرية',
      activityTitle: 'النشاط الجهوي المجمّع الأخير',
      emptyDatabaseNotice: 'لا توجد مشاركات جهوية مسجلة بعد. اختر ولايتك يدوياً عبر زر إضافة حضوري للمساهمة بشكل مجهول.',
      selectGovernoratePrompt: 'اختر أي ولاية من الخريطة أو القائمة لعرض لوحتها الجهوية.',
      presenceModalTitle: 'إضافة حضوري (اختيار يدوي)',
      presenceNoGpsNotice: 'لا يُطلب إذن GPS ولا فحص IP ولا أي هوية شخصية. أنت تختار ولايتك يدوياً.',
      presenceLocalPreviewNote: 'يُحتفظ بمشاركة واحدة غير مكررة لكل جلسة مجهولة، مع إمكانية التعديل أو السحب في أي وقت.',
      recordedValue: 'مشاركات مجهولة موثقة (دون احتساب الزيارات)',
      thresholdValue: 'إخفاء الأعداد دون 5',
      popularCategoriesLabel: 'المواضيع الجهوية البارزة',
      regionalPostsLabel: 'المنشورات المرتبطة بالولاية',
      activeGovernoratesLabel: 'الولايات النشطة',
      changePresenceAction: 'تغيير ولايتي',
      withdrawPresenceAction: 'سحب المشاركة الطوعية',
      yourCurrentPresenceLabel: 'ولايتك المسجلة طوعياً',
      suppressedBelowThreshold: 'أقل من 5 (محمي)',
      intensityLegendLabel: 'كثافة المشاركة',
      macroRegionsTitle: 'التوزيع حسب الأقاليم الكبرى',
      notAPollNotice: 'مشاركة طوعية معلنة ذاتياً فقط — ولا تمثل استطلاع رأي إحصائياً لتونس.',
      recordingPresenceLabel: 'جارٍ الحفظ...',
      presenceUpdatedMsg: 'تم حفظ اختيارك الطوعي للولاية بشكل مجهول.',
      presenceWithdrawnMsg: 'تم سحب مشاركتك الطوعية بنجاح.',
      noActivityYet: 'لا يوجد نشاط جهوي مسجل حتى الآن.',
      postsUnit: 'منشور',
      regionLabels: {
        'north-east': 'الشمال الشرقي',
        'north-west': 'الشمال الغربي',
        'center-east': 'الوسط الشرقي',
        'center-west': 'الوسط الغربي',
        'south-east': 'الجنوب الشرقي',
        'south-west': 'الجنوب الغربي',
      },
      windowLabels: { h24: '24 ساعة', d7: '7 أيام', d30: '30 يوماً' },
      domainWarningTitle: 'تأكد من الرابط الرسمي',
      domainWarningBody: 'احذر الصفحات المنتحلة. المنصة لا تطلب أبداً رقم هاتفك أو بريدك أو كلمة مرور أو إذن الـ GPS.',
      batchNoticeLabel: 'التحديث الدوري لحماية الخصوصية',
      batchUpdatedAtLabel: 'آخر تحديث للبيانات',
      batchNextRefreshLabel: 'التحديث الدوري القادم',
      batchIntervalLabel: 'يتجدد كل دقيقتين',
      presenceQueuedMsg: 'تم حفظ اختيارك بشكل سري وسيظهر في التحديث الدوري القادم منعاً لأي تتبع زمني.',
      ageGroupModalLabel: 'الفئة العمرية (اختياري)',
      ageGroupOptionalHint: 'تُجمع إحصائياً دون ربطها بك، وتُخفى الأعداد الأقل من 5.',
      ageGroupPreferNotToSay: 'أفضّل عدم الذكر',
      ageBreakdownTitle: 'التوزيع العمري',
      ageBreakdownEmpty: 'لا توجد فئات عمرية تتجاوز عتبة العرض بعد.',
      participationModeTitle: 'اختر طريقة المشاركة',
      modeMapOnlyTitle: 'مشاركة على الخريطة فقط',
      modeMapOnlyDesc: 'تسجيل حضورك في الولاية بنقرة واحدة دون إنشاء حساب بسودو.',
      modePseudonymTitle: 'حساب بسودو للتفاعل والمشاركات',
      modePseudonymDesc: 'احصل على اسم مستعار مجهول لنشر الصور والفيديو والتعليق ومتابعة التظلمات.',
      modeActiveText: 'مفعّل',
      confirmMapOnlyBtn: 'تسجيل على الخريطة فقط',
      createTempAndSaveBtn: 'إنشاء بسودو وحفظ الحضور',
      pseudonymCreatedWithPresenceMsg: 'تم تفعيل البسودو المجهول وحفظ حضورك في الولاية بنجاح.',
      faqTitle: 'كيف نحمي خصوصيتك؟',
      faqSubtitle: 'إجابات واضحة حول سرية الهوية والتحديث الدوري وحماية البيانات.',
      faqItems: [
        {
          q: 'هل تجمع المنصة موقعي عبر GPS أو عنوان IP أو رقم هاتفي؟',
          a: 'أبداً. تختار ولايتك يدوياً فقط. لا نطلب الـ GPS، ولا نخزّن عناوين IP، ونحذف بيانات الكاميرا والموقع (EXIF) تلقائياً من كل صورة.',
        },
        {
          q: 'لماذا لا يرتفع العداد في نفس اللحظة التي أضغط فيها؟',
          a: 'تُحدّث الأرقام العامة بشكل دوري كل دقيقتين وليس لحظياً، وتُخفى الأعداد أقل من 5، حتى لا يتمكن أحد من ربط توقيت ضغطك بزيادة العداد.',
        },
        {
          q: 'هل ترتبط الفئة العمرية الاختيارية بمنشوراتي أو حسابي؟',
          a: 'لا. هي اختيارية بالكامل وتُحسب ضمن إحصائيات مجمّعة فقط دون أي ربط بهويتك أو منشوراتك.',
        },
        {
          q: 'هل يمكنني المشاركة على الخريطة دون حساب بسودو؟',
          a: 'نعم. يمكنك اختيار "مشاركة على الخريطة فقط" فوراً، والترقية لحساب بسودو في أي وقت عندما تريد النشر أو التعليق.',
        },
      ],
    },
    feeds: {
      exploreTitle: 'استكشاف تونس',
      exploreSubtitle: 'تصفية الفيديوهات والصور العامة حسب الولاية والتصنيف والفترة الزمنية.',
      trendingTitle: 'النقاشات الرائجة',
      trendingSubtitle: 'ترتيب شفاف يعتمد على المشاهدات الحديثة، نشاط التعليقات الفريد، والحداثة — دون إعجابات.',
      videosTitle: 'خلاصة الفيديو',
      videosSubtitle: 'مقاطع MP4 وWebM ببث تكيفي ومعاينة مصغرات.',
      photosTitle: 'خلاصة الصور',
      photosSubtitle: 'صور JPG وPNG وWebP مع إزالة تلقائية لبيانات EXIF والموقع الجغرافي.',
      categoriesTitle: 'تصنيفات المحتوى',
      categoriesSubtitle: 'اثنا عشر مجالاً للحوار العام حول السياسة والاقتصاد والمجتمع والثقافة والحياة اليومية.',
      filterAllGovernorates: 'كل الولايات (24)',
      filterAllCategories: 'كل التصنيفات (12)',
      filterAllMedia: 'فيديو وصور',
      filterMediaVideo: 'فيديو فقط',
      filterMediaPhoto: 'صور فقط',
      filterDateAny: 'كل الأوقات',
      filterDateToday: 'آخر 24 ساعة',
      filterDateWeek: 'آخر 7 أيام',
      searchPlaceholder: 'ابحث في العناوين والأوصاف والوسوم...',
      sortLatest: 'الأحدث',
      sortViews: 'الأكثر مشاهدة',
      sortDiscussed: 'الأكثر نقاشاً',
      sortTrending: 'درجة الرواج',
      trendingFormulaLabel: 'معادلة شفافة: (المشاهدات + 6 × المشاركين الفريدين في النقاش) ÷ عامل التناقص الزمني — دون إعجابات أو ترويج مدفوع.',
      trendingTagsTitle: 'الوسوم والمواضيع الرائجة',
      totalPostsMetric: 'المنشورات الموثقة',
      totalViewsMetric: 'المشاهدات الفريدة',
      totalCommentsMetric: 'التعليقات العامة',
      weeklyVelocityTitle: 'نسق النشر خلال 7 أيام',
      activeTagFilterLabel: 'تصفية بالوسم',
      noLikesNote: 'بلا إعجابات · ترتيب حسب المشاهدات والنقاش',
      emptyLiveFeedTitle: 'لا توجد منشورات مطابقة بعد',
      emptyLiveFeedBody: 'لا توجد منشورات مطابقة لهذه الاختيارات بعد. انشر أول فيديو أو صورة مجهولة لبدء النقاش.',
      previewLabel: 'وسائط موثقة',
      exifClearedLabel: 'بلا EXIF',
      viewsLabel: 'مشاهدة',
      commentsLabel: 'تعليق',
    },
    create: {
      title: 'إنشاء منشور',
      subtitle: 'انشر فيديو أو صورة بهوية مجهولة مع إمكانية اختيار الولاية يدوياً.',
      mediaTypeLabel: 'نوع الوسائط',
      videoOption: 'فيديو (MP4 / WebM · بحد أقصى 50 ميغابايت)',
      photoOption: 'صورة (JPG / PNG / WebP · بحد أقصى 10 ميغابايت)',
      fileLabel: 'ملف الوسائط',
      fileHintVideo: 'اختر مقطع MP4 أو WebM. يتم استخراج صورة مصغرة نظيفة تلقائياً.',
      fileHintPhoto: 'اختر صورة JPG أو PNG أو WebP. تُحذف جميع بيانات EXIF وGPS تلقائياً.',
      titleLabel: 'العنوان',
      titlePlaceholder: 'عنوان واضح ومختصر...',
      descLabel: 'الوصف',
      descPlaceholder: 'شارك السياق أو رأيك أو سؤالاً للنقاش العام...',
      tagsLabel: 'وسوم (اختياري)',
      tagsPlaceholder: 'مثال: نقل، تونس، شباب',
      categoryLabel: 'التصنيف',
      governorateLabel: 'الولاية (اختيار يدوي طوعي)',
      optionalGovernorate: 'عدم تحديد ولاية',
      securityChecklistTitle: 'ضوابط الخصوصية والرفع',
      securityChecklist: [
        'إزالة بيانات الكاميرا وإحداثيات GPS تلقائياً قبل التخزين.',
        'التحقق الصارم من التوقيع الثنائي لملفات MP4 وWebM وJPG وPNG وWebP.',
        'النشر باسمك المستعار المجهول فقط دون أي ربط بهويتك الحقيقية.',
        'بث عبر روابط موقّعة قصيرة الأمد مع دعم البث الجزئي للفيديو.',
      ],
      publishButton: 'نشر بهوية مجهولة',
      uploadingLabel: 'جارٍ الرفع والتعقيم...',
      sessionRequiredNotice: 'تحتاج إلى جلسة مجهولة نشطة للنشر.',
      quickTempSessionBtn: 'بدء جلسة مؤقتة',
    },
    postDetail: {
      title: 'تفاصيل المنشور',
      subtitle: 'عرض تحريري هادئ مع عداد المشاهدات وخيار الإبلاغ دون أزرار تفاعل.',
      backToFeed: 'العودة إلى الخلاصة',
      commentsTitle: 'النقاش العام والردود المتداخلة',
      commentsSubtitle: 'تدعم التعليقات ردوداً منظمة بأسماء مستعارة مجهولة دون رسائل خاصة.',
      commentPlaceholder: 'أضف تعليقاً عاماً بنّاءً...',
      postCommentBtn: 'إرسال التعليق',
      replyPlaceholder: 'اكتب رداً...',
      replyAction: 'رد',
      reportAction: 'إبلاغ',
      reportModalTitle: 'الإبلاغ عن منشور',
      reportReasonLabel: 'السبب',
      reportDetailsLabel: 'تفاصيل إضافية (اختياري)',
      reportSubmitBtn: 'إرسال البلاغ',
      reportSuccess: 'تم تسجيل البلاغ للمراجعة.',
      viewCounterNote: 'يتم احتساب المشاهدات لمرة واحدة يومياً لكل جلسة لمنع التلاعب.',
      emptyComments: 'لا توجد تعليقات بعد. ابدأ النقاش أدناه.',
      noPostSelected: 'اختر منشوراً من صفحة الاستكشاف أو الفيديو أو الصور لعرضه.',
      reportReasons: [
        { value: 'Harassment or Targeted Abuse', label: 'تحرش أو إساءة موجهة' },
        { value: 'Doxxing / Private Data', label: 'كشف بيانات خاصة (Doxxing)' },
        { value: 'Threats of Violence', label: 'تهديدات بالعنف' },
        { value: 'Spam or Artificial Manipulation', label: 'بريد عشوائي أو تلاعب مصطنع' },
        { value: 'Non-Consensual Content', label: 'محتوى خاص دون موافقة' },
        { value: 'Other Violation', label: 'مخالفة أخرى لإرشادات المجتمع' },
      ],
    },
    identity: {
      title: 'إعدادات الهوية المجهولة',
      subtitle: 'اختر بين الوصول المؤقت الفوري أو هوية مستعارة دائمة محمية بمفتاح استرجاع مشفر.',
      activeSessionTitle: 'الجلسة المجهولة النشطة',
      noSessionTitle: 'لا توجد جلسة نشطة حالياً',
      noSessionBody: 'ابدأ جلسة مؤقتة فوراً، أو أنشئ هوية دائمة بمفتاح استرجاع، أو استعد هويتك الدائمة من جهاز آخر.',
      pseudonymLabel: 'الاسم المستعار',
      modeLabel: 'الوضع',
      expiresLabel: 'انتهاء الجلسة',
      endSessionAction: 'إنهاء الجلسة',
      modeATitle: 'الوضع أ: مجهول مؤقت',
      modeADesc: 'دخول فوري دون تسجيل. يولّد اسماً مستعاراً عشوائياً مرتبطاً بجلسة مؤقتة لمدة 24 ساعة.',
      startTempAction: 'بدء جلسة مؤقتة',
      modeBTitle: 'الوضع ب: مجهول دائم',
      modeBDesc: 'يولّد اسماً مستعاراً دائماً مع سر استرجاع مشفر. لا يُحفظ بالخادم سوى بصمة scrypt المشفرة.',
      createPersistentAction: 'إنشاء هوية دائمة',
      secretVaultTitle: 'احفظ سر الاسترجاع الآن',
      secretVaultWarning: 'يُعرض هذا السر مرة واحدة فقط ولا يمكن للمشرفين رؤيته. بدونه لا يمكن استرجاع الحساب.',
      copySecretAction: 'نسخ السر',
      copiedLabel: 'تم النسخ',
      downloadSecretAction: 'تنزيل نسخة (.txt)',
      dismissSecretAction: 'لقد حفظت السر بأمان',
      recoverTitle: 'استرجاع هوية دائمة',
      recoverSubtitle: 'سجّل الدخول من جهاز آخر باستخدام اسمك المستعار الدائم وسر الاسترجاع. محمي بتحديد معدل المحاولات.',
      pseudonymPlaceholder: 'مثال: carthage_falcon_4f2a',
      recoverySecretLabel: 'سر الاسترجاع',
      recoverySecretPlaceholder: 'TGZ-XXXX-XXXX-XXXX-XXXX-...',
      recoverAction: 'استرجاع الهوية',
      rotateTitle: 'تدوير سر الاسترجاع',
      rotateSubtitle: 'استبدل سر الاسترجاع الحالي بمفتاح جديد مع إمكانية إنهاء الجلسات الأخرى.',
      currentSecretLabel: 'سر الاسترجاع الحالي',
      revokeOthersLabel: 'إنهاء جميع الجلسات الأخرى لهذه الهوية',
      rotateAction: 'توليد سر جديد',
      isolationBanner: 'عزل تام: الانتقال بين الوضع المؤقت والدائم ينشئ هوية جديدة مستقلة ولا يربط السجل المؤقت أبداً.',
      guaranteesTitle: 'ضمانات عزل الهوية',
      guarantees: [
        'لا يُطلب اسم حقيقي أو بريد إلكتروني أو رقم هاتف.',
        'لا يتم الربط أبداً بين الهوية المؤقتة والدائمة.',
        'أسرار الاسترجاع مشفرة بـ scrypt ولا يمكن للمشرفين الاطلاع عليها.',
        'محاولات الاسترجاع محمية بحد أقصى للمعدل.',
      ],
      sidebarNoSession: 'بلا هوية نشطة',
    },
    profile: {
      title: 'الملف العام للمستخدم',
      subtitle: 'نشاط الاسم المستعار العام ورابط التواصل الاختياري عبر تيليغرام.',
      backLabel: 'رجوع',
      noUserSelected: 'اضغط على أي اسم مستعار في منشور أو تعليق لعرض ملفه الشخصي.',
      memberSinceLabel: 'عضو منذ',
      postsCountLabel: 'المنشورات العامة',
      commentsCountLabel: 'التعليقات',
      publicationsTitle: 'المنشورات العامة',
      emptyPosts: 'لم ينشر هذا المستخدم أي محتوى عام بعد.',
      contactTelegramBtn: 'تواصل عبر تيليغرام',
      telegramNotLinkedBtn: 'تيليغرام غير مربوط',
      telegramNotLinkedHint: 'لم يربط هذا المستخدم حسابه بتيليغرام، لذلك زر التواصل مغلق.',
      telegramLinkedBadge: 'مربوط بتيليغرام',
      viewMyProfileBtn: 'عرض ملفي الشخصي',
      linkCardTitle: 'ربط حساب تيليغرام (اختياري)',
      linkCardDesc: 'أضف معرف تيليغرام الخاص بك ليتمكن المستخدمون الآخرون من التواصل معك مباشرة من ملفك الشخصي.',
      usernameLabel: 'معرف تيليغرام',
      usernamePlaceholder: 'مثال: @username_tn',
      saveTelegramBtn: 'حفظ تيليغرام',
      unlinkTelegramBtn: 'إلغاء الربط',
      savedSuccess: 'تم ربط حساب تيليغرام بملفك بنجاح.',
      unlinkedSuccess: 'تم إلغاء ربط تيليغرام من ملفك.',
      openTelegramTest: 'فتح في تيليغرام',
    },
    privacy: {
      title: 'مركز الخصوصية',
      subtitle: 'توضيح صريح لما يتم جمعه ولماذا، مع بيان الحدود الواقعية للخصوصية الرقمية.',
      honestyBanner: 'تعتمد فكر الأحرار الخصوصية بالتصميم، لكنها لا تعد بإخفاء هوية مطلق؛ فقد تعالج مزودات الاستضافة والشبكة بيانات اتصال تقنية.',
      cards: [
        {
          title: 'ما لا يُجمع أبداً',
          body: 'لا نطلب أسماء حقيقية أو بريد أو هاتف أو إذن GPS، ولا نخزن عناوين IP في تحليلات التطبيق.',
        },
        {
          title: 'البيانات التقنية المستخدمة',
          body: 'رموز الجلسات المجهولة، بصمات مفاتيح الاسترجاع المشفرة، إحصائيات الولايات المجمّعة، والمنشورات العامة.',
        },
        {
          title: 'تنظيف الصور',
          body: 'تُحذف بيانات EXIF وإحداثيات الموقع من كل صورة قبل تخزينها وتقديمها.',
        },
        {
          title: 'الاحتفاظ والسجلات',
          body: 'تُزال المنشورات المحذوفة من العرض العام وتُجدول للحذف من التخزين وفق سياسة واضحة.',
        },
      ],
      postureTitle: 'ضوابط الحماية النشطة في الخادم',
      postureBotLabel: 'الحماية من السبام والروبوتات',
      postureBotTurnstile: 'Cloudflare Turnstile + تحديد المعدل',
      postureBotFallback: 'تحديد المعدل التكيفي مفعّل',
      postureGpsLabel: 'أذونات الموقع الجغرافي والكاميرا',
      postureExifLabel: 'إزالة بيانات EXIF وGPS تلقائياً',
      postureIpLabel: 'حفظ عناوين IP في القاعدة',
      postureRateLimitLabel: 'تحديد المعدل الزمني للطلبات',
      postureModerationLabel: 'مرشح السلامة الذكي متعدد اللغات',
      postureEnabledValue: 'مفعّل',
      postureZeroValue: 'معطّل (دون أي حفظ)',
    },
    guidelines: {
      title: 'إرشادات المجتمع',
      subtitle: 'حماية النقاش العام التونسي الحر ومنع الأذى الموجه.',
      protectedTitle: 'حرية النقد المشروع',
      protectedBody: 'النقد السياسي والاجتماعي والاقتصادي المشروع بالعربية أو الدارجة أو الفرنسية أو الإنجليزية محمي بالكامل ولا يُحظر تلقائياً.',
      prohibitedTitle: 'المحتوى الممنوع',
      prohibitedItems: [
        'التهديدات الحقيقية بالعنف أو التحريض على الأذى الجسدي.',
        'كشف المعلومات الخاصة (Doxxing) كالعناوين وأرقام الهواتف والوثائق.',
        'التحرش الموجه أو الابتزاز أو نشر صور خاصة دون موافقة.',
        'البريد العشوائي المنسق أو التلاعب بالمشاهدات أو المحتوى غير القانوني.',
      ],
      moderationTiersTitle: 'قرارات الإشراف وحق التظلم',
      tiers: [
        { tier: 'SAFE', meaning: 'يُنشر المحتوى فوراً للعموم.' },
        { tier: 'REVIEW', meaning: 'يُعلّق مؤقتاً لمراجعة بشرية مع إتاحة التظلم.' },
        { tier: 'CRITICAL', meaning: 'يُقيّد فوراً لمنع الضرر ويُرفع للمراجعة العاجلة.' },
      ],
      statsTitle: 'سجل شفافية الإشراف الآلي',
      totalEvaluatedLabel: 'إجمالي المحتوى المفحوص',
      safeLabel: 'منشور (SAFE)',
      reviewLabel: 'قيد المراجعة (REVIEW)',
      criticalLabel: 'مقيّد (CRITICAL)',
      appealsLabel: 'التظلمات الجارية',
      myFlaggedTitle: 'منشوراتك المعلقة وطلبات التظلم',
      myFlaggedEmpty: 'لا توجد منشورات أو تعليقات معلقة في جلستك المجهولة الحالية.',
      signInHint: 'ابدأ جلسة مجهولة أو استعدها للاطلاع على المحتوى المعلق وتقديم تظلم.',
      appealBtn: 'طلب مراجعة بشرية',
      appealPlaceholder: 'اشرح لماذا يلتزم المحتوى بإرشادات المجتمع (10 أحرف على الأقل)...',
      submitAppealAction: 'إرسال التظلم',
      appealSubmittedBadge: 'تم إرسال التظلم',
      reviewBannerTitle: 'المحتوى قيد المراجعة البشرية (REVIEW)',
      criticalBannerTitle: 'تم تقييد المحتوى بواسطة ضوابط السلامة (CRITICAL)',
      rationaleLabel: 'سبب التصنيف الآلي',
    },
    admin: {
      title: 'لوحة المشرف العام',
      subtitle: 'بيئة إدارة محمية بضوابط صارمة وسجل تدقيق كامل لجميع الإجراءات.',
      guardrailTitle: 'منع الوصول لأي هوية شخصية',
      guardrailBody: 'يتابع المشرفون طابور المراجعة والتظلمات وصحة المنصة فقط، دون أي أسماء حقيقية أو مفاتيح استرجاع أو مواقع دقيقة.',
      signInAction: 'تسجيل دخول المشرف',
      signOutAction: 'تسجيل الخروج',
      signedInLabel: 'مشرف موثق',
      signInRequiredHint: 'سجّل الدخول بحساب مشرف موثق عبر Firebase لإدارة طابور المراجعة والتظلمات والبلاغات وسجل التدقيق.',
      tabQueue: 'طابور المراجعة',
      tabAppeals: 'التظلمات',
      tabReports: 'البلاغات',
      tabAudit: 'سجل التدقيق',
      emptyQueue: 'لا توجد عناصر معلقة في طابور المراجعة.',
      emptyAppeals: 'لا توجد تظلمات بانتظار المراجعة.',
      emptyReports: 'لا توجد بلاغات مفتوحة حالياً.',
      emptyAudit: 'لم تُسجل إجراءات إدارية بعد.',
      notesPlaceholder: 'ملاحظة تدقيق اختيارية لتوثيق القرار...',
      approveBtn: 'موافقة ونشر (SAFE)',
      holdBtn: 'إبقاء للمراجعة',
      restrictBtn: 'تقييد (CRITICAL)',
      removeBtn: 'إزالة المحتوى',
      dismissReportBtn: 'رفض البلاغ',
      previewMediaBtn: 'معاينة الوسائط المحمية',
      healthyLabel: 'سليم',
      degradedLabel: 'متدهور',
      aggregateLabel: 'إجمالي',
      metrics: [
        'إجمالي الهويات المجهولة',
        'الجلسات النشطة',
        'إجمالي المنشورات',
        'إجمالي التعليقات',
        'إجمالي المشاهدات',
        'مشاركة الولايات',
        'التصنيفات الرائجة',
        'طابور المراجعة',
        'بلاغات المستخدمين',
        'التظلمات',
        'مساحة تخزين الوسائط',
        'استهلاك النطاق',
        'الأحداث الأمنية',
        'سلامة المنصة',
      ],
    },
    footer: {
      copyright: 'فكر الأحرار · منصة مجتمعية تحمي الخصوصية',
      noFakeData: 'مشاركة طوعية · خصوصيتك محفوظة',
    },
  },
  tn: {
    brandName: 'فكر الأحرار',
    brandShort: 'فكر الأحرار',
    slogan: 'صوتك. هويتك. سرّك.',
    phaseBadge: 'فكر الأحرار · منصة تحمي سرك',
    navGroups: {
      discover: 'استكشف',
      participate: 'شارك',
      trust: 'الأمان والخصوصية',
    },
    nav: {
      home: 'خريطة نبض تونس',
      map: 'خريطة نبض تونس',
      explore: 'تصفّح',
      trending: 'الترند',
      videos: 'فيديوهات',
      photos: 'تصاور',
      categories: 'المواضيع',
      create: 'هبّط بوست',
      'post-detail': 'تفاصيل البوست',
      comments: 'التعليقات',
      identity: 'هويتك المخفية',
      profile: 'بروفيل المستخدم',
      privacy: 'مركز الخصوصية',
      guidelines: 'قوانين المنصة',
      admin: 'لوحة الإدارة',
    },
    actions: {
      createPublication: 'هبّط بوست جديد',
      addMyPresence: 'سجّل حضورك',
      exploreMap: 'شوف الخريطة',
      openFeed: 'اقرا النقاشات',
      inspectIdentity: 'أنواع الهوية',
      close: 'سكّر',
      confirmSelection: 'أكّد الاختيار',
      clearFilters: 'رجّع الكل',
      mapView: 'الخريطة',
      statsView: 'الإحصائيات',
    },
    home: {
      kicker: 'منصة رقمية تونسية مستقلة',
      headline: 'احكي بحرية من أي ولاية في الـ24 ولاية بلاش ما تعطي اسمك ولا نومروك.',
      lead: 'فكر الأحرار تلمّ بين شبكة تواصل مخفية للفيديو والتصاور وخريطة مشاركة جهوية بالاختيار. مصممة باش تحمي سرك: لا اسم حقيقي، لا إيميل، لا نومرو تليفون، لا GPS، لا جيمات، ولا ميساجات بريفي.',
      heroMetaBadge: '24 ولاية · 12 موضوع · 4 لغات (تونسي / عربي / فرونسي / أنقلي)',
      principlesTitle: 'علاش فكر الأحرار مختلفة؟',
      principlesLead: 'كل حاجة في السيت مبنية باش تحمي كلامك وتخلي معطياتك في الأمان.',
      principles: [
        { title: 'مخفي من الأول', detail: 'تفرّج وشارك بـبسودو مؤقت ولا قارّ بلاش ما تسجل بإيميل ولا تليفون.' },
        { title: 'بلاش تتبع بالـGPS', detail: 'ما نطلبوش GPS وما نستعملوش IP باش نعرفو ولايتك. انت تختار ولايتك بيدك.' },
        { title: 'بلاش جيمات وبلاش ضغط', detail: 'ما فماش جيم وديسلايك وستوريات وبريفي. كان فيديوهات، تصاور، مشاهدات وتعليقات.' },
        { title: 'مراقبة ذكية ومسؤولة', detail: 'تفهم الدارجة التونسية والعربية والفرونسي والأنقلي وتحمي النقد السياسي والاجتماعي.' },
      ],
      roadmapTitle: 'مراحل البناء خطوة بخطوة',
      roadmapLead: 'المراحل التسعة الكل تكمّلت — مالهوية المخفية وتنظيف التصاور لخريطة نبض تونس والمراقبة الذكية والأمان النهائي.',
      phasePrefix: 'المرحلة',
      phaseCompletedLabel: 'تكمّلت',
      phaseActiveLabel: 'تخدم توا',
      phaseQueuedLabel: 'مبرمجة',
      phases: [
        { num: '01', title: 'التأسيس والديزاين والتنقل', status: 'complete', summary: 'ستيل داكن مودرن، 4 لغات مع RTL، خريطة الـ24 ولاية وهيكل الأقسام الكل.' },
        { num: '02', title: 'الهوية المخفية ومفتاح الاسترجاع', status: 'complete', summary: 'حسابات مؤقتة ولا دائمة بكود استرجاع مشفر.' },
        { num: '03', title: 'قاعدة البيانات والحماية', status: 'complete', summary: 'جداول منظمة وحماية كاملة على مستوى الخادم وقاعدة البيانات.' },
        { num: '04', title: 'الفيديوهات والتصاور والتعليقات', status: 'complete', summary: 'رفع MP4/WebM وتصاور منزوعة الـEXIF والـGPS مع تعليقات متداخلة.' },
        { num: '05', title: 'خريطة نبض تونس الحية', status: 'complete', summary: 'عدادات حقيقية من الباز وحماية ضد التكرار.' },
        { num: '06', title: 'الترند والاستكشاف الشفاف', status: 'complete', summary: 'ترتيب بالمشاهدات والنقاش الحقيقي بلاش غش.' },
        { num: '07', title: 'المراقبة الآلية بالذكاء الاصطناعي', status: 'complete', summary: 'فحص SAFE / REVIEW / CRITICAL بالدارجة مع حق الاعتراض.' },
        { num: '08', title: 'لوحة المشرف العام', status: 'complete', summary: 'متابعة البلاغات والصحة العامة بلاش كشف أي هوية.' },
        { num: '09', title: 'الأمان والنشر النهائي', status: 'complete', summary: 'تحديد المعدل، حماية ضد البوتات، التنظيف التلقائي وتأمين السيرفر.' },
      ],
      visualSystemTitle: 'شكل البطاقات والتصميم',
      visualSystemNote: 'أمثلة متاع الديزاين بجانب البوستات الحقيقية الموجودة في تصفّح تونس.',
    },
    map: {
      title: 'خريطة نبض تونس',
      subtitle: 'شوف المشاركة الطوعية في الـ24 ولاية. الخريطة هاذي تعبّر على حضور اختياري وموش سونداج رسمي.',
      integrityTitle: 'شفافية الأرقام والخصوصية',
      integrityBody: 'الأرقام تجي كان من المشاركات الطوعية الحقيقية. لا فما GPS لا IP، والأعداد الصغيرة أقل من 5 تتخبّى باش نحميو الخصوصية.',
      searchPlaceholder: 'لوّج على أي ولاية من الـ24...',
      totalRecordedParticipants: 'المشاركين الفريدين',
      totalGovernorates: 'الولايات الموجودة',
      minThresholdLabel: 'عتبة العرض الدنيا',
      leaderboardTitle: 'قائمة الولايات والمشاركة',
      trendsTitle: 'التطورات اليومية والأسبوعية والشهرية',
      activityTitle: 'آخر النشاطات الجهوية المجمّعة',
      emptyDatabaseNotice: 'ما فماش مشاركات مسجلة توّا. انزل على سجّل حضورك واختار ولايتك باليد.',
      selectGovernoratePrompt: 'انزل على أي ولاية في الخريطة ولا القائمة باش تشوف تفاصيلها.',
      presenceModalTitle: 'سجّل حضورك (اختيار باليد)',
      presenceNoGpsNotice: 'ما فماش GPS، ما فماش IP، وما فماش اسم ولا نومرو. انت تختار ولايتك وحدك.',
      presenceLocalPreviewNote: 'مشاركة واحدة برك تتحسب لكل جلسة، وتنجم تبدلها ولا تفسخها وقت ما تحب.',
      recordedValue: 'مشاركات مخفية حقيقية (بلاش زيارات)',
      thresholdValue: 'الأعداد أقل من 5 مخبية',
      popularCategoriesLabel: 'المواضيع المتداولة في الولاية',
      regionalPostsLabel: 'البوستات المرتبطة بالولاية',
      activeGovernoratesLabel: 'الولايات الناشطة',
      changePresenceAction: 'بدّل ولايتي',
      withdrawPresenceAction: 'فسّخ حضوري',
      yourCurrentPresenceLabel: 'ولايتك المسجلة توّا',
      suppressedBelowThreshold: 'أقل من 5 (محمي)',
      intensityLegendLabel: 'كثافة المشاركة',
      macroRegionsTitle: 'توزيع الأقاليم الكبرى',
      notAPollNotice: 'مشاركة اختيارية برك — موش سونداج إحصائي يمثّل الرأي العام.',
      recordingPresenceLabel: 'قاعدين نسجلو...',
      presenceUpdatedMsg: 'تقيّدت ولايتك بالطريقة المخفية.',
      presenceWithdrawnMsg: 'تفسّخ تسجيل حضورك الطوعي.',
      noActivityYet: 'ما فماش نشاط جهوي مسجل توّا.',
      postsUnit: 'بوست',
      regionLabels: {
        'north-east': 'الشمال الشرقي',
        'north-west': 'الشمال الغربي',
        'center-east': 'الوسط الشرقي',
        'center-west': 'الوسط الغربي',
        'south-east': 'الجنوب الشرقي',
        'south-west': 'الجنوب الغربي',
      },
      windowLabels: { h24: '24 ساعة', d7: '7 أيام', d30: '30 يوم' },
      domainWarningTitle: 'تثبّت مالرابط الرسمي',
      domainWarningBody: 'احذر مالصفحات المقلّدة. المنصة عمرها ما تطلب رقم تليفونك ولا إيميلك ولا مودباس ولا GPS.',
      batchNoticeLabel: 'التحديث الدوري، موش لحظي',
      batchUpdatedAtLabel: 'آخر تحيين للأعداد',
      batchNextRefreshLabel: 'التحيين الجاي',
      batchIntervalLabel: 'يتجدّد كل دقيقتين',
      presenceQueuedMsg: 'تسجّلت مشاركتك بسرية وباش تظهر في التحديث الدوري الجاي لحماية الخصوصية.',
      ageGroupModalLabel: 'الفئة العمرية (اختياري)',
      ageGroupOptionalHint: 'تتحسب كمجموع بلاش ربط بيك، والأعداد أقل من 5 تتخبّى.',
      ageGroupPreferNotToSay: 'ما نحبش نجاوب',
      ageBreakdownTitle: 'التوزيع حسب العمر',
      ageBreakdownEmpty: 'ما فماش فئات عمرية فوق العتبة توّا.',
      participationModeTitle: 'اختار كيفاش تحب تشارك',
      modeMapOnlyTitle: 'مشاركة على الخريطة برك',
      modeMapOnlyDesc: 'قيّد حضورك في ولايتك بنزلة وحدة من غير ما تصنع حساب بسودو.',
      modePseudonymTitle: 'حساب بسودو للتفاعل والبوستات',
      modePseudonymDesc: 'خوذ بسودو مخفي باش تهبّط تصاور وفيديوهات وتعلّق وتناقش.',
      modeActiveText: 'تخدم بيه',
      confirmMapOnlyBtn: 'سجّل في الخريطة برك',
      createTempAndSaveBtn: 'اصنع بسودو وسجّل حضوري',
      pseudonymCreatedWithPresenceMsg: 'تفعّل البسودو المخفي متاعك وتقيّدت ولايتك في الخريطة.',
      faqTitle: 'كيفاش نحميو سرك وخصوصيتك؟',
      faqSubtitle: 'إجابات واضحة على السرية، التحديث الدوري، والأمان.',
      faqItems: [
        {
          q: 'هل تاخذو الـ GPS متاعي ولا الـ IP ولا النومرو؟',
          a: 'لا أبدًا. انت تختار ولايتك بيدك برك. ما نطلبوش GPS، ما نسجّلوش IP في الباز، وأي تصويرة تهبطها يتفسّخ منها الـ EXIF والموقع أوتوماتيك.',
        },
        {
          q: 'علاش العداد ما يتبدّلش في نفس الثانية اللي ننزل فيها؟',
          a: 'الأرقام العامة تتحدّث في دفعات كل دقيقتين موش لحظياً، والأعداد أقل من 5 تتخبّى، باش حتى حدّ ما ينجّم يربط وقت نزلتك بزيادة الرقم.',
        },
        {
          q: 'الفئة العمرية الاختيارية تتربط بحسابي ولا بالبوستات؟',
          a: 'لا. هي اختيارية تمامًا وتتحسب كان في إحصائيات عامة مجمّعة بلاش أي ربط بالبسودو متاعك.',
        },
        {
          q: 'نجم نشارك في الخريطة من غير ما نصنع بسودو؟',
          a: 'إيه، تنجم تختار "مشاركة على الخريطة برك" وتقيّد حضورك في ثانية، ووقتما تحب تهبّط بوست ولا تعلّق تفعّل البسودو المخفي.',
        },
      ],
    },
    feeds: {
      exploreTitle: 'تصفّح تونس',
      exploreSubtitle: 'فرّز الفيديوهات والتصاور حسب الولاية، الموضوع، والوقت.',
      trendingTitle: 'الترند والنقاشات السخونة',
      trendingSubtitle: 'ترتيب شفاف بالمشاهدات الحديثة والنقاشات الحقيقية—عمرها ما كانت بالجيمات.',
      videosTitle: 'فيديوهات',
      videosSubtitle: 'فيديوهات MP4 وWebM بجودة متكيفة مع الريزو.',
      photosTitle: 'تصاور',
      photosSubtitle: 'تصاور JPG وPNG وWebP يتنحى منهم الـEXIF والـGPS أوتوماتيك.',
      categoriesTitle: 'المواضيع والأقسام',
      categoriesSubtitle: '12 قسم مفتوحين للنقاش في السياسة، الاقتصاد، الحياة اليومية، الثقافة والشغل.',
      filterAllGovernorates: 'الولايات الكل (24)',
      filterAllCategories: 'المواضيع الكل (12)',
      filterAllMedia: 'فيديو وتصاور',
      filterMediaVideo: 'فيديو برك',
      filterMediaPhoto: 'تصاور برك',
      filterDateAny: 'أي وقت',
      filterDateToday: 'آخر 24 ساعة',
      filterDateWeek: 'آخر 7 أيام',
      searchPlaceholder: 'لوّج في العناوين ولا الهاشتاغ...',
      sortLatest: 'الأجدد',
      sortViews: 'الأكثر مشاهدة',
      sortDiscussed: 'الأكثر نقاش',
      sortTrending: 'الترند الشفاف',
      trendingFormulaLabel: 'حسبة شفافة: (المشاهدات + 6 × عدد المتدخلين المختلفين) ÷ الوقت — بلاش جيمات ولا بوستينغ بالفلوس.',
      trendingTagsTitle: 'الهاشتاغات والمواضيع السخونة',
      totalPostsMetric: 'البوستات المنشورة',
      totalViewsMetric: 'المشاهدات الصافية',
      totalCommentsMetric: 'التعليقات العامة',
      weeklyVelocityTitle: 'حركة النشر في آخر 7 أيام',
      activeTagFilterLabel: 'فلتر الهاشتاغ',
      noLikesNote: 'بلاش جيمات · ترتيب بالمشاهدات والنقاش',
      emptyLiveFeedTitle: 'ما فماش بوستات مطابقة توا',
      emptyLiveFeedBody: 'ما فماش بوستات مطابقة توا. هبّط أول فيديو ولا تصويرة بهوية مخفية باش يبدا النقاش.',
      previewLabel: 'ميديا موثّقة',
      exifClearedLabel: 'منقّي مالـEXIF',
      viewsLabel: 'مشاهدة',
      commentsLabel: 'تعليق',
    },
    create: {
      title: 'هبّط بوست',
      subtitle: 'شارك فيديو ولا تصويرة بهوية مخفية وتنجم تختار الولاية بيدك.',
      mediaTypeLabel: 'نوع البوست',
      videoOption: 'فيديو (MP4 / WebM · أقصى حد 50 MB)',
      photoOption: 'تصويرة (JPG / PNG / WebP · أقصى حد 10 MB)',
      fileLabel: 'اختار الملف',
      fileHintVideo: 'اختار فيديو MP4 ولا WebM. الصورة المصغرة تتصنع أوتوماتيك.',
      fileHintPhoto: 'اختار تصويرة JPG ولا PNG ولا WebP. الـEXIF والـGPS يتفسخو الكل.',
      titleLabel: 'العنوان',
      titlePlaceholder: 'عنوان واضح وقصير...',
      descLabel: 'الوصف',
      descPlaceholder: 'احكي السياق ولا اسأل التوانسة على رايهم...',
      tagsLabel: 'تاغات (اختياري)',
      tagsPlaceholder: 'مثال: ترونسبور، تونس، شباب',
      categoryLabel: 'الموضوع',
      governorateLabel: 'الولاية (اختياري باليد)',
      optionalGovernorate: 'ما نحبش نحط ولاية',
      securityChecklistTitle: 'ضمانات الخصوصية قبل النشر',
      securityChecklist: [
        'الـEXIF ومعلومات الكاميرا والـGPS يتفسخو أوتوماتيك قبل التخزين.',
        'تثبت دقيق من نوع الملف بالبايتات (MP4, WebM, JPG, PNG, WebP).',
        'البوست يهبط بالبسودو المخفي متاعك بلاش أي ربط بهويتك.',
        'روابط محمية بوقت محدود وبث متكيف للفيديو.',
      ],
      publishButton: 'انشر بالبسودو المخفي',
      uploadingLabel: 'قاعد يطلع ويتنظف...',
      sessionRequiredNotice: 'لازم جلسة مخفية باش تنجم تهبّط بوست.',
      quickTempSessionBtn: 'ابدا جلسة مؤقتة توا',
    },
    postDetail: {
      title: 'تفاصيل البوست',
      subtitle: 'قراية مريحة بعداد مشاهدات وزر تبليغ بلاش جيمات.',
      backToFeed: 'ارجع للبوستات',
      commentsTitle: 'التعليقات والردود',
      commentsSubtitle: 'ردود منظمة بأسماء مخفية بلاش ميساجات بريفي.',
      commentPlaceholder: 'اكتب تعليق عام...',
      postCommentBtn: 'ابعث التعليق',
      replyPlaceholder: 'اكتب رد...',
      replyAction: 'رد',
      reportAction: 'بلّغ',
      reportModalTitle: 'التبليغ على بوست',
      reportReasonLabel: 'السبب',
      reportDetailsLabel: 'تفاصيل إضافية (اختياري)',
      reportSubmitBtn: 'ابعث البلاغ',
      reportSuccess: 'وصل البلاغ متاعك للمراجعة.',
      viewCounterNote: 'المشاهدات تتحسب مرة في النهار لكل جلسة باش ما يصيرش غش.',
      emptyComments: 'ما فماش تعليقات توا. ابدا النقاش.',
      noPostSelected: 'اختار بوست من تصفح ولا الفيديوهات ولا التصاور باش تشوفو.',
      reportReasons: [
        { value: 'Harassment or Targeted Abuse', label: 'تحرش ولا هجوم على شخص' },
        { value: 'Doxxing / Private Data', label: 'نشر معطيات شخصية (نومرو/أدريسة)' },
        { value: 'Threats of Violence', label: 'تهديد بالعنف' },
        { value: 'Spam or Artificial Manipulation', label: 'سبام ولا غش في المشاهدات' },
        { value: 'Non-Consensual Content', label: 'محتوى خاص بلاش رضا' },
        { value: 'Other Violation', label: 'مخالفة أخرى لقوانين المنصة' },
      ],
    },
    identity: {
      title: 'إعدادات الهوية المخفية',
      subtitle: 'اختار بين دخول وقتي فيسع ولا بسودو قارّ بكود استرجاع مشفر.',
      activeSessionTitle: 'الجلسة المخفية النشطة',
      noSessionTitle: 'ما فماش جلسة نشطة توا',
      noSessionBody: 'ابدا جلسة مؤقتة فيسع، ولا اعمل بسودو قارّ بكود استرجاع، ولا رجّع حسابك القارّ من تليفون آخر.',
      pseudonymLabel: 'البسودو',
      modeLabel: 'النوع',
      expiresLabel: 'توفى الجلسة في',
      endSessionAction: 'سكّر الجلسة',
      modeATitle: 'النوع أ: مخفي مؤقت',
      modeADesc: 'دخول مباشر بلاش تسجيل. يعطيك بسودو عشوائي يمشي مع جلسة متاع 24 ساعة.',
      startTempAction: 'ابدا جلسة مؤقتة',
      modeBTitle: 'النوع ب: مخفي دائم',
      modeBDesc: 'يعطيك بسودو قارّ وكود استرجاع مشفر. الخادم يحفظ كان بصمة scrypt وموش الكود.',
      createPersistentAction: 'اعمل هوية دائمة',
      secretVaultTitle: 'سجّل كود الاسترجاع توا',
      secretVaultWarning: 'الكود هذا يظهر مرة واحدة برك وحتى المشرفين ما ينجموش يشوفوه. بلاش بيه ما تنجمش ترجّع البسودو.',
      copySecretAction: 'انسخ الكود',
      copiedLabel: 'تنسخ',
      downloadSecretAction: 'تيليشارجي نسخة (.txt)',
      dismissSecretAction: 'سجّلت الكود في الأمان',
      recoverTitle: 'رجّع هوية دائمة',
      recoverSubtitle: 'ادخل من أي جهاز آخر بالبسودو القارّ متاعك وكود الاسترجاع. محمي بتحديد المحاولات.',
      pseudonymPlaceholder: 'مثال: carthage_falcon_4f2a',
      recoverySecretLabel: 'كود الاسترجاع',
      recoverySecretPlaceholder: 'TGZ-XXXX-XXXX-XXXX-XXXX-...',
      recoverAction: 'رجّع الهوية',
      rotateTitle: 'بدّل كود الاسترجاع',
      rotateSubtitle: 'بدّل كودك القديم بكود جديد وتنجم تسكّر الجلسات الآخرين الكل.',
      currentSecretLabel: 'الكود الحالي',
      revokeOthersLabel: 'سكّر الجلسات الآخرين الكل متاع الهوية هاذي',
      rotateAction: 'اعمل كود جديد',
      isolationBanner: 'عزل كامل: كي تبدّل بين المؤقت والدائم تتخلق هوية جديدة وحدها وما تتربطش بالقديمة.',
      guaranteesTitle: 'ضمانات السرية',
      guarantees: [
        'عمرنا ما نطلبو اسمك الحقيقي ولا الإيميل ولا النومرو.',
        'الهوية المؤقتة والدائمة عمرهم ما يتربطو ببعضهم.',
        'كود الاسترجاع مشفر بـ scrypt وحتى المشرفين ما يشوفوهش.',
        'محاولات الاسترجاع محمية بتحديد عدد المحاولات.',
      ],
      sidebarNoSession: 'بلاش هوية نشطة',
    },
    profile: {
      title: 'بروفيل المستخدم',
      subtitle: 'نشاط البسودو العمومي وبوتون التواصل على تيليغرام كان مربوط.',
      backLabel: 'ارجع',
      noUserSelected: 'انزل على أي بسودو في بوست ولا تعليق باش تشوف البروفيل متاعو.',
      memberSinceLabel: 'مشارك من',
      postsCountLabel: 'البوستات',
      commentsCountLabel: 'التعليقات',
      publicationsTitle: 'البوستات العمومية',
      emptyPosts: 'المستخدم هذا ما هبّط حتى بوست عمومي توّا.',
      contactTelegramBtn: 'تواصل على Telegram',
      telegramNotLinkedBtn: 'Telegram مسكّر (موش مربوط)',
      telegramNotLinkedHint: 'المستخدم هذا ما ربطش حسابو بالتيليغرام، عليها البوتون مسكّرة.',
      telegramLinkedBadge: 'مربوط بـ Telegram',
      viewMyProfileBtn: 'شوف البروفيل متاعي',
      linkCardTitle: 'ربط حسابك بـ Telegram (اختياري)',
      linkCardDesc: 'حط اسم المستخدم متاعك على تيليغرام باش أي مستخدم آخر ينجم يراسلك من البروفيل متاعك بنزلة وحدة. وتنجم تفسخ الربط وقت ما تحب.',
      usernameLabel: 'اسم المستخدم في Telegram',
      usernamePlaceholder: 'مثال: @username_tn',
      saveTelegramBtn: 'اربط Telegram',
      unlinkTelegramBtn: 'نحّي الربط',
      savedSuccess: 'تربط حساب تيليغرام بالكونت متاعك بنجاح.',
      unlinkedSuccess: 'تنحّى ربط تيليغرام مالكونت متاعك.',
      openTelegramTest: 'حل في Telegram',
    },
    privacy: {
      title: 'مركز الخصوصية',
      subtitle: 'كلام صريح على شنوّا يتجمع وعلاش، وحدود الخصوصية في الأنترنت.',
      honestyBanner: 'فكر الأحرار مبنية على حماية الخصوصية، أما ما نوعدوش بإخفاء مطلق خاطر شركات الاستضافة تنجم تسجل معطيات تقنية متاع الربط.',
      cards: [
        {
          title: 'حاجات عمرنا ما ناخذوها',
          body: 'لا اسم حقيقي، لا إيميل، لا نومرو تليفون، لا GPS، وما نسجلوش الـIP في الإحصائيات.',
        },
        {
          title: 'المعطيات التقنية الموجودة',
          body: 'كود الجلسة المخفية، الهاش متاع كود الاسترجاع، أرقام الولايات المجمّعة، والبوستات العمومية.',
        },
        {
          title: 'تنظيف التصاور',
          body: 'كل تصويرة تتنقى من معطيات EXIF وGPS قبل ما تتخزن.',
        },
        {
          title: 'مدة الاحتفاظ',
          body: 'البوستات المفسوخة تتنحى مالواجهة وتتحذف من التخزين حسب سياسة واضحة.',
        },
      ],
      postureTitle: 'ضمانات الحماية الشغّالة في السيرفر',
      postureBotLabel: 'الحماية ضد السبام والروبوتات',
      postureBotTurnstile: 'Cloudflare Turnstile + تحديد المعدل',
      postureBotFallback: 'تحديد المعدل التلقائي شغّال',
      postureGpsLabel: 'صلاحيات الـGPS والكاميرا',
      postureExifLabel: 'تنظيف EXIF وGPS أوتوماتيك',
      postureIpLabel: 'تسجيل الـIP في الباز',
      postureRateLimitLabel: 'تحديد عدد الطلبات',
      postureModerationLabel: 'المراقبة الذكية متعددة اللغات',
      postureEnabledValue: 'شغّال',
      postureZeroValue: 'مسكّر (زيرو تسجيل)',
    },
    guidelines: {
      title: 'قوانين المنصة',
      subtitle: 'نحميو حرية الكلام في تونس ونمنعو الأذى والاستهداف.',
      protectedTitle: 'النقد المشروع محمي',
      protectedBody: 'النقد السياسي والاجتماعي والاقتصادي بالدارجة ولا العربية ولا الفرونسي ولا الأنقلي محمي وما يتنحاش أوتوماتيك.',
      prohibitedTitle: 'الممنوعات',
      prohibitedItems: [
        'التهديد بالعنف ولا التحريض على الأذى.',
        'نشر المعطيات الخاصة للناس (عناوين، نومروات، بطاقات).',
        'التحرش والابتزاز ونشر تصاور خاصة بلاش رضا.',
        'السبام والتلاعب بالمشاهدات والمحتوى غير القانوني.',
      ],
      moderationTiersTitle: 'نتائج المراقبة وحق الاعتراض',
      tiers: [
        { tier: 'SAFE', meaning: 'البوست يهبط فيسع للناس الكل.' },
        { tier: 'REVIEW', meaning: 'يقف شوية للمراجعة البشرية وتنجم تعمل اعتراض.' },
        { tier: 'CRITICAL', meaning: 'يتمنع فيسع للحماية ويتعدى للمراجعة العاجلة.' },
      ],
      statsTitle: 'شفافية المراقبة الآلية',
      totalEvaluatedLabel: 'مجموع الفحوصات',
      safeLabel: 'منشور (SAFE)',
      reviewLabel: 'في المراجعة (REVIEW)',
      criticalLabel: 'محجوب (CRITICAL)',
      appealsLabel: 'اعتراضات قيد النظر',
      myFlaggedTitle: 'بوستاتك الموقوفة والاعتراضات',
      myFlaggedEmpty: 'ما فماش بوستات ولا تعليقات واقفة في جلستك المخفية توّا.',
      signInHint: 'ابدا جلسة مخفية ولا رجّع حسابك باش تشوف المحتوى الموقوف وتبعث اعتراض.',
      appealBtn: 'اطلب مراجعة بشرية',
      appealPlaceholder: 'وضّح علاش البوست ولا التعليق يحترم القوانين (10 حروف على الأقل)...',
      submitAppealAction: 'ابعث الاعتراض',
      appealSubmittedBadge: 'تبعث الاعتراض',
      reviewBannerTitle: 'البوست واقف للمراجعة البشرية (REVIEW)',
      criticalBannerTitle: 'تمنع المحتوى بقواعد الأمان (CRITICAL)',
      rationaleLabel: 'سبب التصنيف الآلي',
    },
    admin: {
      title: 'لوحة المشرف العام',
      subtitle: 'مساحة إدارة محمية بصلاحيات محدودة وتسجيل كل عملية.',
      guardrailTitle: 'ممنوع كشف أي هوية',
      guardrailBody: 'المشرف يشوف كان البلاغات والمراجعة وصحة المنصة—عمره ما يشوف اسم حقيقي ولا كود استرجاع ولا بلاصة دقيقة.',
      signInAction: 'دخول المشرف',
      signOutAction: 'خروج',
      signedInLabel: 'مشرف موثّق',
      signInRequiredHint: 'ادخل بحساب المشرف الموثّق في Firebase باش تتصرف في المراجعات، الاعتراضات، البلاغات وسجل التدقيق.',
      tabQueue: 'طابور المراجعة',
      tabAppeals: 'الاعتراضات',
      tabReports: 'البلاغات',
      tabAudit: 'سجل العمليات',
      emptyQueue: 'ما فماش بوستات ولا تعليقات تستنى في المراجعة.',
      emptyAppeals: 'ما فماش اعتراضات تستنى في القرار.',
      emptyReports: 'ما فماش بلاغات مفتوحة توّا.',
      emptyAudit: 'ما تسجلت حتى عملية إدارية توّا.',
      notesPlaceholder: 'ملاحظة اختيارية لتوثيق القرار...',
      approveBtn: 'تعدّي للعموم (SAFE)',
      holdBtn: 'خلّيها للمراجعة',
      restrictBtn: 'تمنع (CRITICAL)',
      removeBtn: 'فسّخ المحتوى',
      dismissReportBtn: 'سكّر البلاغ',
      previewMediaBtn: 'شوف الميديا المحمية',
      healthyLabel: 'مريقل',
      degradedLabel: 'فيها مشكل',
      aggregateLabel: 'المجموع',
      metrics: [
        'مجموع الهويات المخفية',
        'الجلسات النشطة',
        'مجموع البوستات',
        'مجموع التعليقات',
        'مجموع المشاهدات',
        'مشاركة الولايات',
        'المواضيع الرائجة',
        'طابور المراجعة',
        'البلاغات',
        'الاعتراضات',
        'استعمال التخزين',
        'الباندويث',
        'الأحداث الأمنية',
        'صحة المنصة',
      ],
    },
    footer: {
      copyright: 'فكر الأحرار · منصة تحترم سرك',
      noFakeData: 'مشاركة طوعية · خصوصيتك في أمان',
    },
  },
};
