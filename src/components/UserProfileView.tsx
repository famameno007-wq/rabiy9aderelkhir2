import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  ExternalLink,
  Eye,
  Film,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Play,
  Send,
  UserCheck,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { LocaleCode, PublicPostSummary, PublicUserProfile } from '../types/tgz';

interface UserProfileViewProps {
  pseudonym: string | null;
  locale: LocaleCode;
  t: TranslationBundle;
  onBack: () => void;
  onOpenPost: (postId: string) => void;
}

const TELEGRAM_HANDLE_REGEX = /^[a-zA-Z0-9_]{5,32}$/;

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

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  pseudonym,
  locale,
  t,
  onBack,
  onOpenPost,
}) => {
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!pseudonym) {
      setProfile(null);
      setErrorMsg(null);
      return;
    }
    let active = true;
    const controller = new AbortController();

    (async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/users/${encodeURIComponent(pseudonym)}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error || 'Could not load user profile.');
          setProfile(null);
          return;
        }
        setProfile(data.profile ?? null);
      } catch (err) {
        if (active && !(err instanceof DOMException && err.name === 'AbortError')) {
          setErrorMsg('Network error loading user profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [pseudonym]);

  if (!pseudonym) {
    return (
      <div className="max-w-3xl p-8 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-4">
        <h1 className="font-display text-2xl font-semibold text-white">{t.profile.title}</h1>
        <p className="text-sm text-[#9ec0ac]">{t.profile.noUserSelected}</p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.profile.backLabel}</span>
        </button>
      </div>
    );
  }

  const safeTelegramHandle =
    profile?.telegramUsername && TELEGRAM_HANDLE_REGEX.test(profile.telegramUsername)
      ? profile.telegramUsername
      : null;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#1f4230] pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#c8ddd1] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.profile.backLabel}</span>
        </button>
        <span className="text-xs text-[#8fb09d]">{t.profile.subtitle}</span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 bg-[#221014] border border-rose-500/40 rounded-xl flex items-start gap-3 text-sm text-rose-200"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && (
        <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl h-44 animate-pulse" />
      )}

      {!loading && profile && (
        <>
          <section className="p-6 sm:p-8 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-emerald-400">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>{t.profile.title}</span>
                </span>
                <span className="text-[#8fb09d]">·</span>
                <span className="inline-flex items-center gap-1.5 text-[#9ec0ac] font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {t.profile.memberSinceLabel}: {new Date(profile.createdAt).toLocaleDateString()}
                  </span>
                </span>
              </div>

              <h1 className="font-mono text-2xl sm:text-3xl font-semibold text-white break-all">
                {profile.pseudonym}
              </h1>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-mono text-[#c8ddd1] tabular-nums">
                <span>
                  <strong className="text-white text-sm">{profile.postCount}</strong>{' '}
                  {t.profile.postsCountLabel}
                </span>
                <span>
                  <strong className="text-white text-sm">{profile.commentCount}</strong>{' '}
                  {t.profile.commentsCountLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              {safeTelegramHandle ? (
                <a
                  href={`https://t.me/${encodeURIComponent(safeTelegramHandle)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{t.profile.contactTelegramBtn}</span>
                  <span className="font-mono text-xs text-emerald-100">@{safeTelegramHandle}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" />
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title={t.profile.telegramNotLinkedHint}
                    className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-medium text-[#7ca18c] bg-[#07130d] border border-[#1f4230] rounded-lg opacity-65 cursor-not-allowed whitespace-nowrap"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>{t.profile.telegramNotLinkedBtn}</span>
                  </button>
                  <p className="text-xs text-[#8fb09d] max-w-xs lg:text-end">
                    {t.profile.telegramNotLinkedHint}
                  </p>
                </>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              {t.profile.publicationsTitle}
            </h2>

            {profile.posts.length === 0 ? (
              <div className="p-8 bg-[#0c1d14] border border-[#1f4230] rounded-xl text-sm text-[#9ec0ac]">
                {t.profile.emptyPosts}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {profile.posts.map((post) => {
                  const thumbSrc =
                    post.media.thumbnailUrl || (post.mediaType === 'photo' ? post.media.mediaUrl : null);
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
                            {post.mediaType === 'video' ? (
                              <Film className="w-7 h-7" />
                            ) : (
                              <ImageIcon className="w-7 h-7" />
                            )}
                            <span className="text-xs font-mono">{post.media.mimeType}</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <div className="absolute bottom-3 start-3 end-3 flex items-center justify-between text-xs text-[#e3f1e9] font-mono">
                          <span>
                            {post.mediaType === 'video' ? 'MP4 / WebM' : t.feeds.exifClearedLabel}
                          </span>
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
                          <h3 className="font-display text-base font-semibold text-white leading-snug">
                            {post.title}
                          </h3>
                          {post.description && (
                            <p className="text-xs text-[#9ec0ac] leading-relaxed line-clamp-2">
                              {post.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-[#1f4230] flex items-center justify-between text-xs text-[#8fb09d] font-mono tabular-nums">
                          <span>{new Date(post.createdAt).toLocaleDateString()}</span>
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
          </section>
        </>
      )}
    </div>
  );
};
