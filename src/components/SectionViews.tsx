import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { CATEGORIES } from '../data/governorates';
import type { TranslationBundle } from '../i18n/translations';
import type {
  ActiveIdentityView,
  DiscoveryAnalyticsData,
  IdentityAggregateStats,
  LocaleCode,
  SectionId,
} from '../types/tgz';
import { AdminDashboardView } from './AdminDashboardView';
import { CreatePublicationView } from './CreatePublicationView';
import { FeedViews } from './FeedViews';
import { IdentitySection } from './IdentitySection';
import { ModerationGuidelinesView } from './ModerationGuidelinesView';
import { PostDetailView } from './PostDetailView';
import { TunisiaMapPreview } from './TunisiaMapPreview';
import { UserProfileView } from './UserProfileView';

interface SectionRouterProps {
  section: SectionId;
  locale: LocaleCode;
  t: TranslationBundle;
  selectedGovernorateSlug: string | null;
  selectedCategorySlug: string | null;
  activePostId: string | null;
  activeProfilePseudonym: string | null;
  onSelectGovernorate: (slug: string | null) => void;
  onSelectCategory: (slug: string | null) => void;
  onSelectPost: (postId: string) => void;
  onSelectProfile: (pseudonym: string) => void;
  onBackFromProfile: () => void;
  onNavigate: (section: SectionId) => void;
  activeIdentity: ActiveIdentityView | null;
  sessionToken: string | null;
  presenceToken: string | null;
  onPresenceTokenIssued: (token: string | null) => void;
  identityStats: IdentityAggregateStats;
  onSessionEstablished: (token: string, identity: ActiveIdentityView) => void;
  onSessionCleared: () => void;
  onRefreshStats: () => void;
}

export const SectionViews: React.FC<SectionRouterProps> = ({
  section,
  locale,
  t,
  selectedGovernorateSlug,
  selectedCategorySlug,
  activePostId,
  activeProfilePseudonym,
  onSelectGovernorate,
  onSelectCategory,
  onSelectPost,
  onSelectProfile,
  onBackFromProfile,
  onNavigate,
  activeIdentity,
  sessionToken,
  presenceToken,
  onPresenceTokenIssued,
  identityStats,
  onSessionEstablished,
  onSessionCleared,
  onRefreshStats,
}) => {
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [discoveryAnalytics, setDiscoveryAnalytics] = useState<DiscoveryAnalyticsData | null>(null);

  useEffect(() => {
    if (section !== 'categories' && section !== 'home') return;
    let active = true;
    (async () => {
      try {
        const [countsRes, analyticsRes] = await Promise.all([
          fetch('/api/categories/counts'),
          fetch('/api/discovery/analytics'),
        ]);
        if (countsRes.ok) {
          const countsData = (await countsRes.json()) as { counts?: Record<string, number> };
          if (active && countsData.counts) setCategoryCounts(countsData.counts);
        }
        if (analyticsRes.ok) {
          const analyticsData = (await analyticsRes.json()) as {
            analytics?: DiscoveryAnalyticsData;
          };
          if (active && analyticsData.analytics) setDiscoveryAnalytics(analyticsData.analytics);
        }
      } catch {
        // Leave state empty on transient error
      }
    })();
    return () => {
      active = false;
    };
  }, [section]);

  if (section === 'home' || section === 'map') {
    return (
      <div className="space-y-8">
        <TunisiaMapPreview
          locale={locale}
          t={t}
          selectedGovernorateSlug={selectedGovernorateSlug}
          activeIdentity={activeIdentity}
          sessionToken={sessionToken}
          presenceToken={presenceToken}
          onPresenceTokenIssued={onPresenceTokenIssued}
          onSessionEstablished={onSessionEstablished}
          onSelectGovernorate={(slug) => onSelectGovernorate(slug)}
          onNavigateExploreWithGov={(slug) => {
            onSelectGovernorate(slug);
            onNavigate('explore');
          }}
          onNavigateIdentity={() => onNavigate('identity')}
          onRefreshStats={onRefreshStats}
        />

        {section === 'home' && (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.feeds.totalPostsMetric}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {discoveryAnalytics?.totals.safePosts ?? 0}
                </p>
              </div>
              <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.feeds.totalViewsMetric}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {discoveryAnalytics?.totals.totalViews ?? 0}
                </p>
              </div>
              <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.feeds.totalCommentsMetric}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {discoveryAnalytics?.totals.totalComments ?? 0}
                </p>
              </div>
              <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.nav.identity}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {identityStats.activeSessions}
                </p>
              </div>
            </section>

            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl">
              <div className="space-y-1">
                <p className="font-display text-base font-semibold text-white">{t.slogan}</p>
                <p className="text-xs sm:text-sm text-[#9ec0ac]">{t.home.lead}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{t.actions.openFeed}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('identity')}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.actions.inspectIdentity}
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    );
  }

  if (section === 'explore' || section === 'trending' || section === 'videos' || section === 'photos') {
    return (
      <FeedViews
        mode={section}
        locale={locale}
        t={t}
        selectedGovernorateSlug={selectedGovernorateSlug}
        selectedCategorySlug={selectedCategorySlug}
        onSelectGovernorate={onSelectGovernorate}
        onSelectCategory={onSelectCategory}
        onOpenPost={onSelectPost}
        onSelectProfile={onSelectProfile}
        onCreatePost={() => onNavigate('create')}
      />
    );
  }

  if (section === 'categories') {
    return (
      <div className="space-y-6">
        <div className="border-b border-[#1f4230] pb-6 space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {t.feeds.categoriesTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#9ec0ac] max-w-2xl">
            {t.feeds.categoriesSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category, idx) => {
            const catAnalytics = discoveryAnalytics?.categoryBreakdown.find(
              (c) => c.slug === category.slug
            );
            const postCount = catAnalytics?.postCount ?? categoryCounts[category.slug] ?? 0;
            const totalViews = catAnalytics?.totalViews ?? 0;
            const totalComments = catAnalytics?.totalComments ?? 0;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  onSelectCategory(category.slug);
                  onNavigate('explore');
                }}
                className="text-start p-5 bg-[#0c1d14] border border-[#1f4230] hover:border-emerald-400/70 rounded-xl transition-colors cursor-pointer space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#8fb09d]">
                  <span>{String(idx + 1).padStart(2, '0')}.</span>
                  <span className="tabular-nums">
                    {postCount} · {totalViews} {t.feeds.viewsLabel} · {totalComments}{' '}
                    {t.feeds.commentsLabel}
                  </span>
                </div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {category.name[locale]}
                </h2>
                <p className="text-sm text-[#9ec0ac] leading-relaxed">
                  {category.description[locale]}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (section === 'create') {
    return (
      <CreatePublicationView
        locale={locale}
        t={t}
        sessionToken={sessionToken}
        activeIdentity={activeIdentity}
        onSessionEstablished={onSessionEstablished}
        onPublished={(postId) => {
          onRefreshStats();
          onSelectPost(postId);
        }}
      />
    );
  }

  if (section === 'post-detail' || section === 'comments') {
    return (
      <PostDetailView
        postId={activePostId}
        locale={locale}
        t={t}
        sessionToken={sessionToken}
        onSessionEstablished={onSessionEstablished}
        onBackToFeed={() => onNavigate('explore')}
        onSelectProfile={onSelectProfile}
      />
    );
  }

  if (section === 'identity') {
    return (
      <IdentitySection
        t={t}
        activeIdentity={activeIdentity}
        sessionToken={sessionToken}
        onSessionEstablished={onSessionEstablished}
        onSessionCleared={onSessionCleared}
        onRefreshStats={onRefreshStats}
        onOpenProfile={onSelectProfile}
      />
    );
  }

  if (section === 'profile') {
    return (
      <UserProfileView
        pseudonym={activeProfilePseudonym}
        locale={locale}
        t={t}
        onBack={onBackFromProfile}
        onOpenPost={onSelectPost}
      />
    );
  }

  if (section === 'privacy') {
    return (
      <div className="max-w-4xl space-y-6">
        <div className="border-b border-[#1f4230] pb-6 space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {t.privacy.title}
          </h1>
          <p className="text-sm sm:text-base text-[#9ec0ac]">{t.privacy.subtitle}</p>
        </div>

        <div className="p-5 bg-[#10261b] border border-emerald-500/40 rounded-xl flex items-start gap-3">
          <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-sm text-[#e3f1e9] leading-relaxed">{t.privacy.honestyBanner}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {t.privacy.cards.map((card) => (
            <div key={card.title} className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-2">
              <h2 className="font-display text-base font-semibold text-white">{card.title}</h2>
              <p className="text-sm text-[#9ec0ac] leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'guidelines') {
    return <ModerationGuidelinesView t={t} sessionToken={sessionToken} />;
  }

  return (
    <AdminDashboardView
      locale={locale}
      t={t}
      identityStats={identityStats}
    />
  );
};
