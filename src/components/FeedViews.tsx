import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Eye,
  FilePlus2,
  Film,
  Hash,
  Image as ImageIcon,
  MessageSquare,
  Play,
  Search,
  X,
} from 'lucide-react';
import { CATEGORIES, GOVERNORATES } from '../data/governorates';
import type { TranslationBundle } from '../i18n/translations';
import type { DiscoveryAnalyticsData, LocaleCode, PublicPostSummary } from '../types/tgz';

interface FeedViewsProps {
  mode: 'explore' | 'trending' | 'videos' | 'photos';
  locale: LocaleCode;
  t: TranslationBundle;
  selectedGovernorateSlug: string | null;
  selectedCategorySlug: string | null;
  onSelectGovernorate: (slug: string | null) => void;
  onSelectCategory: (slug: string | null) => void;
  onOpenPost: (postId: string) => void;
  onSelectProfile: (pseudonym: string) => void;
  onCreatePost: () => void;
}

function localizedCat(cat: PublicPostSummary['category'], locale: LocaleCode): string {
  if (locale === 'fr') return cat.nameFr;
  if (locale === 'ar') return cat.nameAr;
  if (locale === 'tn') return cat.nameTn;
  return cat.nameEn;
}

function localizedGov(gov: NonNullable<PublicPostSummary['governorate']>, locale: LocaleCode): string {
  if (locale === 'fr') return gov.nameFr;
  if (locale === 'ar') return gov.nameAr;
  if (locale === 'tn') return gov.nameTn;
  return gov.nameEn;
}

export const FeedViews: React.FC<FeedViewsProps> = ({
  mode,
  locale,
  t,
  selectedGovernorateSlug,
  selectedCategorySlug,
  onSelectGovernorate,
  onSelectCategory,
  onOpenPost,
  onSelectProfile,
  onCreatePost,
}) => {
  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'photo'>('all');
  const [dateFilter, setDateFilter] = useState<'any' | 'today' | 'week'>('any');
  const [sortBy, setSortBy] = useState<'trending' | 'latest' | 'views' | 'discussed'>(
    mode === 'trending' ? 'trending' : 'latest'
  );
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<PublicPostSummary[]>([]);
  const [analytics, setAnalytics] = useState<DiscoveryAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSortBy(mode === 'trending' ? 'trending' : 'latest');
  }, [mode]);

  useEffect(() => {
    if (mode !== 'trending' && mode !== 'explore') return;
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/discovery/analytics');
        if (!res.ok) return;
        const data = (await res.json()) as { analytics?: DiscoveryAnalyticsData };
        if (active && data.analytics) {
          setAnalytics(data.analytics);
        }
      } catch {
        // Non-blocking analytics fetch
      }
    })();
    return () => {
      active = false;
    };
  }, [mode]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        if (mode === 'videos') params.set('mediaType', 'video');
        else if (mode === 'photos') params.set('mediaType', 'photo');
        else if (mediaFilter !== 'all') params.set('mediaType', mediaFilter);

        if (selectedCategorySlug) params.set('category', selectedCategorySlug);
        if (selectedGovernorateSlug) params.set('governorate', selectedGovernorateSlug);
        if (tagFilter) params.set('tag', tagFilter);
        if (dateFilter !== 'any') params.set('date', dateFilter);
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        params.set('sort', sortBy);

        const res = await fetch(`/api/posts?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error || 'Failed to load publications.');
          setPosts([]);
          return;
        }
        setPosts(data.posts ?? []);
      } catch (err) {
        if (active && !(err instanceof DOMException && err.name === 'AbortError')) {
          setErrorMsg('Failed to reach feed service.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    mode,
    mediaFilter,
    selectedCategorySlug,
    selectedGovernorateSlug,
    tagFilter,
    dateFilter,
    searchQuery,
    sortBy,
  ]);

  const title =
    mode === 'explore'
      ? t.feeds.exploreTitle
      : mode === 'trending'
      ? t.feeds.trendingTitle
      : mode === 'videos'
      ? t.feeds.videosTitle
      : t.feeds.photosTitle;

  const subtitle =
    mode === 'explore'
      ? t.feeds.exploreSubtitle
      : mode === 'trending'
      ? t.feeds.trendingSubtitle
      : mode === 'videos'
      ? t.feeds.videosSubtitle
      : t.feeds.photosSubtitle;

  const velocitySeries = analytics?.dailyPublishing7d ?? [];
  const maxDailyTotal = Math.max(1, ...velocitySeries.map((d) => d.videos + d.photos));

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1f4230] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-emerald-400">{t.feeds.noLikesNote}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">{title}</h1>
          <p className="text-sm sm:text-base text-[#9ec0ac]">{subtitle}</p>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-[#0c1d14] border border-[#1f4230] rounded-lg shrink-0">
          {(['trending', 'latest', 'views', 'discussed'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSortBy(option)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === option ? 'bg-[#d90416] text-white' : 'text-[#9ec0ac] hover:text-white'
              }`}
            >
              {option === 'trending'
                ? t.feeds.sortTrending
                : option === 'latest'
                ? t.feeds.sortLatest
                : option === 'views'
                ? t.feeds.sortViews
                : t.feeds.sortDiscussed}
            </button>
          ))}
        </div>
      </div>

      {/* Phase 6 Trending Analytics Dashboard Strip */}
      {mode === 'trending' && (
        <div className="space-y-4">
          <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex items-start gap-3">
            <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#c8ddd1] leading-relaxed">
              {t.feeds.trendingFormulaLabel}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 grid grid-cols-3 gap-3">
              <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.feeds.totalPostsMetric}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {analytics?.totals.safePosts ?? 0}
                </p>
                <p className="text-[11px] font-mono text-[#8fb09d] tabular-nums">
                  {analytics?.totals.videoCount ?? 0} V · {analytics?.totals.photoCount ?? 0} P
                </p>
              </div>
              <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.feeds.totalViewsMetric}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {analytics?.totals.totalViews ?? 0}
                </p>
              </div>
              <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
                <p className="text-xs text-[#9ec0ac]">{t.feeds.totalCommentsMetric}</p>
                <p className="font-mono text-2xl font-medium text-white tabular-nums">
                  {analytics?.totals.totalComments ?? 0}
                </p>
              </div>
            </div>

            <div className="md:col-span-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#c8ddd1]">{t.feeds.weeklyVelocityTitle}</span>
                {velocitySeries.length > 0 && (
                  <span className="font-mono text-[11px] text-[#8fb09d] tabular-nums">
                    {velocitySeries[0].date} — {velocitySeries[velocitySeries.length - 1].date}
                  </span>
                )}
              </div>
              <div className="h-14 flex items-end gap-1.5">
                {velocitySeries.map((day) => {
                  const total = day.videos + day.photos;
                  const pct = total > 0 ? Math.max(16, Math.round((total / maxDailyTotal) * 100)) : 6;
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${total}`}
                      aria-label={`${day.date}: ${total}`}
                      className="flex-1 flex flex-col justify-end h-full"
                    >
                      <div
                        className={`w-full rounded-t-xs ${
                          total > 0 ? 'bg-emerald-500' : 'bg-[#163324]'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="space-y-3 bg-[#0c1d14] border border-[#1f4230] rounded-xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8fb09d] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.feeds.searchPlaceholder}
            className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg ps-10 pe-4 py-2 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={selectedGovernorateSlug ?? ''}
            onChange={(e) => onSelectGovernorate(e.target.value || null)}
            aria-label={t.feeds.filterAllGovernorates}
            className="bg-[#07130d] border border-[#1f4230] rounded-lg px-3 py-2 text-sm text-[#e3f1e9] focus:outline-none focus:border-emerald-400"
          >
            <option value="">{t.feeds.filterAllGovernorates}</option>
            {GOVERNORATES.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name[locale]}
              </option>
            ))}
          </select>

          <select
            value={selectedCategorySlug ?? ''}
            onChange={(e) => onSelectCategory(e.target.value || null)}
            aria-label={t.feeds.filterAllCategories}
            className="bg-[#07130d] border border-[#1f4230] rounded-lg px-3 py-2 text-sm text-[#e3f1e9] focus:outline-none focus:border-emerald-400"
          >
            <option value="">{t.feeds.filterAllCategories}</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name[locale]}
              </option>
            ))}
          </select>

          {(mode === 'explore' || mode === 'trending') && (
            <select
              value={mediaFilter}
              onChange={(e) => setMediaFilter(e.target.value as 'all' | 'video' | 'photo')}
              aria-label={t.feeds.filterAllMedia}
              className="bg-[#07130d] border border-[#1f4230] rounded-lg px-3 py-2 text-sm text-[#e3f1e9] focus:outline-none focus:border-emerald-400"
            >
              <option value="all">{t.feeds.filterAllMedia}</option>
              <option value="video">{t.feeds.filterMediaVideo}</option>
              <option value="photo">{t.feeds.filterMediaPhoto}</option>
            </select>
          )}

          <div className="flex items-center gap-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'any' | 'today' | 'week')}
              aria-label={t.feeds.filterDateAny}
              className="flex-1 bg-[#07130d] border border-[#1f4230] rounded-lg px-3 py-2 text-sm text-[#e3f1e9] focus:outline-none focus:border-emerald-400"
            >
              <option value="any">{t.feeds.filterDateAny}</option>
              <option value="today">{t.feeds.filterDateToday}</option>
              <option value="week">{t.feeds.filterDateWeek}</option>
            </select>
            {(selectedGovernorateSlug ||
              selectedCategorySlug ||
              mediaFilter !== 'all' ||
              dateFilter !== 'any' ||
              tagFilter ||
              searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  onSelectGovernorate(null);
                  onSelectCategory(null);
                  setMediaFilter('all');
                  setDateFilter('any');
                  setTagFilter(null);
                  setSearchQuery('');
                }}
                className="px-3 py-2 text-xs font-medium text-[#c8ddd1] hover:text-white bg-[#12291d] border border-[#1f4230] rounded-lg whitespace-nowrap cursor-pointer"
              >
                {t.actions.clearFilters}
              </button>
            )}
          </div>
        </div>

        {/* Active Hashtag Filter + Trending Hashtags Bar */}
        {((analytics && analytics.trendingTags.length > 0) || tagFilter) && (
          <div className="pt-2 border-t border-[#173324] flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-[#9ec0ac]">
              <Hash className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.feeds.trendingTagsTitle}:</span>
            </span>
            {tagFilter && (
              <button
                type="button"
                onClick={() => setTagFilter(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-white bg-[#d90416] rounded-md cursor-pointer"
              >
                <span>#{tagFilter}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {(analytics?.trendingTags ?? [])
              .filter((item) => item.tag !== tagFilter)
              .map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setTagFilter(item.tag)}
                  className="px-2.5 py-1 text-xs font-mono text-[#c8ddd1] hover:text-white bg-[#07130d] border border-[#1f4230] hover:border-emerald-400/60 rounded-md transition-colors cursor-pointer tabular-nums"
                >
                  #{item.tag} ({item.postCount})
                </button>
              ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 bg-[#221014] border border-rose-500/40 rounded-xl text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="bg-[#0c1d14] border border-[#1f4230] rounded-xl h-80 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="p-10 bg-[#0c1d14] border border-[#1f4230] rounded-xl text-center space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            {t.feeds.emptyLiveFeedTitle}
          </h2>
          <p className="text-sm text-[#9ec0ac] max-w-lg mx-auto leading-relaxed">
            {t.feeds.emptyLiveFeedBody}
          </p>
          <button
            type="button"
            onClick={onCreatePost}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>{t.actions.createPublication}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {posts.map((post) => {
            const thumbSrc = post.media.thumbnailUrl || (post.mediaType === 'photo' ? post.media.mediaUrl : null);
            return (
              <article
                key={post.id}
                onClick={() => onOpenPost(post.id)}
                className="bg-[#0c1d14] border border-[#1f4230] hover:border-emerald-400/50 rounded-xl overflow-hidden transition-colors cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#07130d] overflow-hidden flex items-center justify-center">
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-[#8fb09d]">
                      {post.mediaType === 'video' ? <Film className="w-7 h-7" /> : <ImageIcon className="w-7 h-7" />}
                      <span className="text-xs font-mono">{post.media.mimeType}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 start-3 end-3 flex items-center justify-between text-xs text-[#e3f1e9] font-mono">
                    <span>{post.mediaType === 'video' ? 'MP4 / WebM' : t.feeds.exifClearedLabel}</span>
                    {post.mediaType === 'video' && post.media.durationSec && (
                      <span className="inline-flex items-center gap-1">
                        <Play className="w-3 h-3" />
                        {Math.floor(post.media.durationSec / 60)}:
                        {String(post.media.durationSec % 60).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#9ec0ac]">
                      {localizedCat(post.category, locale)}
                      {post.governorate ? ` · ${localizedGov(post.governorate, locale)}` : ''}
                    </p>
                    <h2 className="font-display text-base font-semibold text-white leading-snug">
                      {post.title}
                    </h2>
                    {post.description && (
                      <p className="text-xs text-[#9ec0ac] leading-relaxed line-clamp-2">
                        {post.description}
                      </p>
                    )}
                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {post.tags.slice(0, 4).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTagFilter(tag);
                            }}
                            className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 cursor-pointer"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#1f4230] flex items-center justify-between text-xs text-[#8fb09d] font-mono tabular-nums">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProfile(post.pseudonym);
                      }}
                      className="truncate max-w-[145px] text-emerald-400 hover:text-emerald-300 underline decoration-emerald-500/40 underline-offset-2 cursor-pointer text-start"
                    >
                      {post.pseudonym}
                    </button>
                    <span className="inline-flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {post.viewCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {post.commentCount}
                      </span>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
