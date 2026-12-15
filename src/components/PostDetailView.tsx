import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Eye,
  Flag,
  MessageSquare,
  Send,
  UserPlus,
  X,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type {
  ActiveIdentityView,
  LocaleCode,
  ModerationDecisionPayload,
  PublicCommentNode,
  PublicPostSummary,
} from '../types/tgz';

interface PostDetailViewProps {
  postId: string | null;
  locale: LocaleCode;
  t: TranslationBundle;
  sessionToken: string | null;
  onSessionEstablished: (token: string, identity: ActiveIdentityView) => void;
  onBackToFeed: () => void;
  onSelectProfile: (pseudonym: string) => void;
}

function getLocalizedCategoryName(cat: PublicPostSummary['category'], locale: LocaleCode): string {
  if (locale === 'fr') return cat.nameFr;
  if (locale === 'ar') return cat.nameAr;
  if (locale === 'tn') return cat.nameTn;
  return cat.nameEn;
}

function getLocalizedGovName(gov: NonNullable<PublicPostSummary['governorate']>, locale: LocaleCode): string {
  if (locale === 'fr') return gov.nameFr;
  if (locale === 'ar') return gov.nameAr;
  if (locale === 'tn') return gov.nameTn;
  return gov.nameEn;
}

export const PostDetailView: React.FC<PostDetailViewProps> = ({
  postId,
  locale,
  t,
  sessionToken,
  onSessionEstablished,
  onBackToFeed,
  onSelectProfile,
}) => {
  const [post, setPost] = useState<PublicPostSummary | null>(null);
  const [comments, setComments] = useState<PublicCommentNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [commentBody, setCommentBody] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [startingSession, setStartingSession] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Harassment or Targeted Abuse');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const [heldComment, setHeldComment] = useState<{
    id: string;
    moderation: ModerationDecisionPayload;
  } | null>(null);
  const [commentAppealText, setCommentAppealText] = useState('');
  const [commentAppealSent, setCommentAppealSent] = useState(false);
  const [submittingCommentAppeal, setSubmittingCommentAppeal] = useState(false);

  const loadDetail = useCallback(async (id: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not load publication.');
        setPost(null);
        return;
      }
      setPost(data.post);
      setComments(data.comments ?? []);
    } catch {
      setErrorMsg('Network error loading publication.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!postId) {
      setPost(null);
      setComments([]);
      return;
    }
    loadDetail(postId);

    const headers: Record<string, string> = {};
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    fetch(`/api/posts/${encodeURIComponent(postId)}/view`, {
      method: 'POST',
      headers,
    }).catch(() => {
      // Passive view counter
    });
  }, [postId, sessionToken, loadDetail]);

  const handleQuickTempSession = async () => {
    setStartingSession(true);
    try {
      const res = await fetch('/api/identity/temporary', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        onSessionEstablished(data.token, data.identity);
      }
    } finally {
      setStartingSession(false);
    }
  };

  const submitComment = async (bodyText: string, parentId: string | null) => {
    if (!postId || !sessionToken || !bodyText.trim()) return;
    setSubmittingComment(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          body: bodyText.trim(),
          parentCommentId: parentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to post comment.');
        return;
      }
      if (parentId) {
        setReplyBody('');
        setReplyingToId(null);
      } else {
        setCommentBody('');
      }

      if (data.moderation && data.moderation.outcome !== 'SAFE' && data.itemId) {
        setHeldComment({ id: data.itemId, moderation: data.moderation });
        setCommentAppealSent(false);
        setCommentAppealText('');
        return;
      }

      setHeldComment(null);
      await loadDetail(postId);
    } catch {
      setErrorMsg('Network error posting comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleCommentAppealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heldComment || !sessionToken || commentAppealText.trim().length < 10) return;
    setSubmittingCommentAppeal(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/moderation/appeals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          targetType: 'comment',
          targetId: heldComment.id,
          appealText: commentAppealText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit appeal.');
        return;
      }
      setCommentAppealSent(true);
      setCommentAppealText('');
    } catch {
      setErrorMsg('Network error submitting appeal.');
    } finally {
      setSubmittingCommentAppeal(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postId) return;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

    const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/report`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: reportReason, details: reportDetails.trim() }),
    });
    if (res.ok) {
      setReportSent(true);
      setReportDetails('');
      window.setTimeout(() => {
        setReportOpen(false);
        setReportSent(false);
      }, 1400);
    }
  };

  const renderCommentNode = (node: PublicCommentNode, depth = 0) => (
    <div key={node.id} className={`space-y-3 ${depth > 0 ? 'ms-6 pt-3 border-t border-[#173324]' : ''}`}>
      <div className="p-4 bg-[#07130d] border border-[#1f4230] rounded-lg space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-[#9ec0ac] font-mono">
          <button
            type="button"
            onClick={() => onSelectProfile(node.pseudonym)}
            className="text-emerald-400 hover:text-emerald-300 underline decoration-emerald-500/40 underline-offset-2 cursor-pointer"
          >
            {node.pseudonym}
          </button>
          <span>{new Date(node.createdAt).toLocaleString()}</span>
        </div>
        <p className="text-sm text-[#e3f1e9] leading-relaxed whitespace-pre-wrap">{node.body}</p>
        {depth < 2 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setReplyingToId(replyingToId === node.id ? null : node.id);
                setReplyBody('');
              }}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              {t.postDetail.replyAction}
            </button>
          </div>
        )}
      </div>

      {replyingToId === node.id && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitComment(replyBody, node.id);
          }}
          className="ms-6 flex items-center gap-2"
        >
          <input
            type="text"
            required
            maxLength={1000}
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder={t.postDetail.replyPlaceholder}
            className="flex-1 bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={submittingComment || !sessionToken}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer disabled:opacity-50"
          >
            {t.postDetail.replyAction}
          </button>
        </form>
      )}

      {node.replies.length > 0 && (
        <div className="space-y-3">{node.replies.map((r) => renderCommentNode(r, depth + 1))}</div>
      )}
    </div>
  );

  if (!postId) {
    return (
      <div className="max-w-3xl p-8 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-4">
        <h1 className="font-display text-2xl font-semibold text-white">{t.postDetail.title}</h1>
        <p className="text-sm text-[#9ec0ac]">{t.postDetail.noPostSelected}</p>
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.postDetail.backToFeed}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#1f4230] pb-4">
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#c8ddd1] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.postDetail.backToFeed}</span>
        </button>
        <span className="text-xs text-[#8fb09d]">{t.feeds.noLikesNote}</span>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 bg-[#221014] border border-rose-500/40 rounded-xl flex items-start gap-3 text-sm text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && (
        <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl h-80 animate-pulse" />
      )}

      {!loading && post && (
        <>
          <article className="bg-[#0c1d14] border border-[#1f4230] rounded-xl overflow-hidden">
            <div className="bg-[#07130d] flex items-center justify-center max-h-[540px] overflow-hidden">
              {post.mediaType === 'video' ? (
                <video
                  controls
                  preload="metadata"
                  poster={post.media.thumbnailUrl ?? undefined}
                  src={post.media.mediaUrl}
                  className="w-full max-h-[540px] bg-black"
                />
              ) : (
                <img
                  src={post.media.mediaUrl}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[540px] object-contain"
                />
              )}
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#9ec0ac]">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span>{getLocalizedCategoryName(post.category, locale)}</span>
                  {post.governorate && <span>· {getLocalizedGovName(post.governorate, locale)}</span>}
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => onSelectProfile(post.pseudonym)}
                    className="font-mono text-emerald-400 hover:text-emerald-300 underline decoration-emerald-500/40 underline-offset-2 cursor-pointer"
                  >
                    {post.pseudonym}
                  </button>
                  <span>· {new Date(post.createdAt).toLocaleDateString()}</span>
                </span>
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" />
                    {post.viewCount} {t.feeds.viewsLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    {post.commentCount} {t.feeds.commentsLabel}
                  </span>
                </div>
              </div>

              <h1 className="font-display text-2xl font-semibold text-white">{post.title}</h1>
              {post.description && (
                <p className="text-sm sm:text-base text-[#c8ddd1] leading-relaxed whitespace-pre-wrap max-w-prose">
                  {post.description}
                </p>
              )}

              {post.tags.length > 0 && (
                <p className="text-xs font-mono text-emerald-400">
                  {post.tags.map((tag) => `#${tag}`).join(' · ')}
                </p>
              )}

              <div className="pt-4 border-t border-[#1f4230] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#8fb09d]">{t.postDetail.viewCounterNote}</span>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#c8ddd1] hover:text-white bg-[#12291d] border border-[#1f4230] rounded-lg cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{t.postDetail.reportAction}</span>
                </button>
              </div>
            </div>
          </article>

          {/* Public Discussion & Nested Replies */}
          <section className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#1f4230] pb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {t.postDetail.commentsTitle}
                </h2>
                <p className="text-xs text-[#9ec0ac] mt-0.5">{t.postDetail.commentsSubtitle}</p>
              </div>
              <span className="font-mono text-sm text-[#9ec0ac] tabular-nums">{post.commentCount}</span>
            </div>

            {!sessionToken ? (
              <div className="p-4 bg-[#07130d] border border-[#1f4230] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-[#c8ddd1]">{t.create.sessionRequiredNotice}</span>
                <button
                  type="button"
                  onClick={handleQuickTempSession}
                  disabled={startingSession}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{startingSession ? '...' : t.create.quickTempSessionBtn}</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitComment(commentBody, null);
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  required
                  maxLength={1000}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={t.postDetail.commentPlaceholder}
                  className="flex-1 bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingComment}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t.postDetail.postCommentBtn}</span>
                </button>
              </form>
            )}

            {heldComment && (
              <div className="p-4 bg-[#10261b] border border-amber-500/40 rounded-lg space-y-3">
                <p className="font-mono text-xs font-semibold text-amber-300">
                  {heldComment.moderation.outcome === 'CRITICAL'
                    ? t.guidelines.criticalBannerTitle
                    : t.guidelines.reviewBannerTitle}
                </p>
                <p className="text-xs text-[#9ec0ac]">
                  {t.guidelines.rationaleLabel}: {heldComment.moderation.rationale}
                </p>
                {commentAppealSent ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.guidelines.appealSubmittedBadge}</span>
                  </p>
                ) : (
                  <form onSubmit={handleCommentAppealSubmit} className="space-y-2">
                    <textarea
                      rows={2}
                      required
                      minLength={10}
                      maxLength={600}
                      value={commentAppealText}
                      onChange={(e) => setCommentAppealText(e.target.value)}
                      placeholder={t.guidelines.appealPlaceholder}
                      className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingCommentAppeal}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {t.guidelines.submitAppealAction}
                    </button>
                  </form>
                )}
              </div>
            )}

            {comments.length === 0 ? (
              <p className="text-sm text-[#8fb09d] py-4">{t.postDetail.emptyComments}</p>
            ) : (
              <div className="space-y-4">{comments.map((node) => renderCommentNode(node, 0))}</div>
            )}
          </section>
        </>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-[#0c1d14] border border-[#1f4230] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f4230]">
              <h3 className="font-display text-base font-semibold text-white">
                {t.postDetail.reportModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1 text-[#9ec0ac] hover:text-white cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSent ? (
              <div className="p-6 flex items-center gap-3 text-sm text-[#e3f1e9]">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{t.postDetail.reportSuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#c8ddd1]">
                    {t.postDetail.reportReasonLabel}
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full bg-[#07130d] border border-[#1f4230] rounded-lg px-3 py-2 text-sm text-white"
                  >
                    {t.postDetail.reportReasons.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#c8ddd1]">
                    {t.postDetail.reportDetailsLabel}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="w-full bg-[#07130d] border border-[#1f4230] rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-4 py-2 text-xs text-[#9ec0ac] hover:text-white cursor-pointer"
                  >
                    {t.actions.close}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer"
                  >
                    {t.postDetail.reportSubmitBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
