import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import type {
  AdminAuditLogEntry,
  AdminQueueItemView,
  AdminReportItemView,
  ExpandedAdminOverview,
  IdentityAggregateStats,
  LocaleCode,
} from '../types/tgz';

interface AdminDashboardViewProps {
  locale: LocaleCode;
  t: TranslationBundle;
  identityStats: IdentityAggregateStats;
}

type AdminTab = 'queue' | 'appeals' | 'reports' | 'audit';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getLocalizedCat(
  cat: ExpandedAdminOverview['trendingCategories'][number],
  locale: LocaleCode
): string {
  if (locale === 'fr') return cat.nameFr;
  if (locale === 'ar') return cat.nameAr;
  if (locale === 'tn') return cat.nameTn;
  return cat.nameEn;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  locale,
  t,
  identityStats,
}) => {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [overview, setOverview] = useState<ExpandedAdminOverview | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('queue');
  const [queueItems, setQueueItems] = useState<AdminQueueItemView[]>([]);
  const [appealItems, setAppealItems] = useState<AdminQueueItemView[]>([]);
  const [reports, setReports] = useState<AdminReportItemView[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);

  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [previewUrlByMedia, setPreviewUrlByMedia] = useState<Record<string, string>>({});
  const [loadingConsole, setLoadingConsole] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAdminUser(u);
      if (!u) {
        setOverview(null);
        setAdminRole(null);
        setQueueItems([]);
        setAppealItems([]);
        setReports([]);
        setAuditLogs([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    return () => {
      Object.values(previewUrlByMedia).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrlByMedia]);

  const loadAdminConsole = useCallback(async () => {
    if (!adminUser) return;
    setLoadingConsole(true);
    setAdminError(null);
    try {
      const ovRes = await authFetch('/api/admin/overview');
      const ovData = await ovRes.json();
      if (!ovRes.ok) {
        setAdminError(ovData.error || 'Administrator access denied.');
        setOverview(null);
        return;
      }
      setOverview(ovData.overview);
      setAdminRole(ovData.admin?.role ?? null);

      const [qRes, aRes, rRes, lRes] = await Promise.all([
        authFetch('/api/admin/queue?filter=pending'),
        authFetch('/api/admin/queue?filter=appeals'),
        authFetch('/api/admin/reports?status=open'),
        authFetch('/api/admin/audit-log'),
      ]);

      if (qRes.ok) {
        const d = await qRes.json();
        setQueueItems(d.items ?? []);
      }
      if (aRes.ok) {
        const d = await aRes.json();
        setAppealItems(d.items ?? []);
      }
      if (rRes.ok) {
        const d = await rRes.json();
        setReports(d.reports ?? []);
      }
      if (lRes.ok) {
        const d = await lRes.json();
        setAuditLogs(d.logs ?? []);
      }
    } catch {
      setAdminError('Failed to verify administrator session.');
    } finally {
      setLoadingConsole(false);
    }
  }, [adminUser]);

  useEffect(() => {
    if (adminUser) {
      loadAdminConsole();
    }
  }, [adminUser, loadAdminConsole]);

  const handleResolveQueue = async (
    queueId: string,
    decision: 'approve_safe' | 'hold_review' | 'restrict_critical' | 'remove'
  ) => {
    setResolvingId(queueId);
    setAdminError(null);
    try {
      const res = await authFetch(`/api/admin/queue/${encodeURIComponent(queueId)}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          notes: (notesById[queueId] ?? '').trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminError(data.error || 'Failed to update moderation item.');
        return;
      }
      setNotesById((prev) => ({ ...prev, [queueId]: '' }));
      await loadAdminConsole();
    } catch {
      setAdminError('Network error resolving moderation item.');
    } finally {
      setResolvingId(null);
    }
  };

  const handleResolveReport = async (
    reportId: string,
    action: 'dismiss' | 'hold_review' | 'remove_content'
  ) => {
    setResolvingId(reportId);
    setAdminError(null);
    try {
      const res = await authFetch(`/api/admin/reports/${encodeURIComponent(reportId)}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          notes: (notesById[reportId] ?? '').trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminError(data.error || 'Failed to resolve user report.');
        return;
      }
      setNotesById((prev) => ({ ...prev, [reportId]: '' }));
      await loadAdminConsole();
    } catch {
      setAdminError('Network error resolving report.');
    } finally {
      setResolvingId(null);
    }
  };

  const handlePreviewProtectedMedia = async (mediaId: string, hasThumbnail: boolean) => {
    if (previewUrlByMedia[mediaId]) return;
    try {
      const kind = hasThumbnail ? 'thumb' : 'asset';
      const res = await authFetch(`/api/admin/media/${encodeURIComponent(mediaId)}?kind=${kind}`);
      if (!res.ok) return;
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      setPreviewUrlByMedia((prev) => ({ ...prev, [mediaId]: objUrl }));
    } catch {
      // Ignore transient preview errors
    }
  };

  const renderMetricValue = (index: number): { value: string; sub: string } => {
    if (!overview) {
      if (index === 0) return { value: String(identityStats.totalIdentities), sub: t.admin.aggregateLabel };
      if (index === 1) return { value: String(identityStats.activeSessions), sub: t.admin.aggregateLabel };
      return { value: '—', sub: t.admin.signInAction };
    }

    switch (index) {
      case 0:
        return {
          value: String(overview.totalIdentities),
          sub: `${overview.temporaryIdentities} temp · ${overview.persistentIdentities} persistent`,
        };
      case 1:
        return { value: String(overview.activeSessions), sub: 'Live unexpired tokens' };
      case 2:
        return {
          value: String(overview.totalPosts),
          sub: `${overview.safePosts} safe · ${overview.reviewPosts} review · ${overview.criticalPosts} critical`,
        };
      case 3:
        return {
          value: String(overview.totalComments),
          sub: `${overview.safeComments} safe`,
        };
      case 4:
        return { value: String(overview.totalViews), sub: 'Deduplicated daily views' };
      case 5:
        return {
          value: String(overview.regionalParticipants),
          sub: `${overview.activeGovernorates} / 24 governorates`,
        };
      case 6: {
        const top = overview.trendingCategories[0];
        return {
          value: top ? getLocalizedCat(top, locale) : '0',
          sub: top ? `${top.postCount} posts · ${top.totalViews} views` : 'No posts yet',
        };
      }
      case 7:
        return { value: String(overview.pendingModeration), sub: 'Pending queue' };
      case 8:
        return { value: String(overview.openReports), sub: 'Open reports' };
      case 9:
        return {
          value: String(overview.pendingAppeals),
          sub: `${overview.totalAppeals} total appeals`,
        };
      case 10:
        return {
          value: formatBytes(overview.mediaStorageBytes),
          sub: `${overview.mediaAssetCount} stored files`,
        };
      case 11:
        return {
          value: formatBytes(overview.estimatedBandwidthBytes),
          sub: 'Estimated media delivery',
        };
      case 12:
        return {
          value: String(overview.moderationEventCount + overview.adminActionCount),
          sub: `${overview.moderationEventCount} AI/mod · ${overview.adminActionCount} admin`,
        };
      default:
        return {
          value: overview.dbHealthy ? t.admin.healthyLabel : t.admin.degradedLabel,
          sub: 'System Health',
        };
    }
  };

  const renderQueueList = (list: AdminQueueItemView[], emptyLabel: string) => {
    if (list.length === 0) {
      return <p className="text-sm text-[#9ec0ac] py-4">{emptyLabel}</p>;
    }

    return (
      <div className="space-y-4">
        {list.map((item) => {
          const isBusy = resolvingId === item.queueId;
          const previewUrl = item.mediaId ? previewUrlByMedia[item.mediaId] : undefined;
          return (
            <div
              key={item.queueId}
              className="p-5 bg-[#07130d] border border-[#1f4230] rounded-xl space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span
                  className={
                    item.severity === 'critical' ? 'text-rose-400 uppercase' : 'text-amber-300 uppercase'
                  }
                >
                  {item.targetType} · {item.severity} · status: {item.currentModerationStatus}
                </span>
                <span className="text-[#8fb09d]">
                  {item.pseudonym} · {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">{item.titleOrSnippet}</p>
                {item.bodyText && item.bodyText !== item.titleOrSnippet && (
                  <p className="text-xs text-[#c8ddd1] whitespace-pre-wrap">{item.bodyText}</p>
                )}
              </div>

              <div className="text-xs text-[#9ec0ac] space-y-1">
                <p>
                  <span className="text-[#8fb09d]">Reason:</span> {item.reason}
                </p>
                {item.latestAiRationale && (
                  <p>
                    <span className="text-[#8fb09d]">AI Rationale:</span> {item.latestAiRationale}
                  </p>
                )}
              </div>

              {item.appealText && (
                <div className="p-3 bg-[#10261b] border border-emerald-500/40 rounded-lg space-y-1">
                  <p className="text-xs font-mono text-emerald-300">
                    Author Appeal ({item.appealStatus ?? 'pending'})
                  </p>
                  <p className="text-xs text-[#e3f1e9] whitespace-pre-wrap">{item.appealText}</p>
                </div>
              )}

              {item.mediaId && (
                <div className="space-y-2">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={item.titleOrSnippet}
                      className="max-h-56 rounded-lg border border-[#1f4230] object-contain bg-black"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePreviewProtectedMedia(item.mediaId!, item.hasThumbnail)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.admin.previewMediaBtn}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-[#173324] space-y-2.5">
                <input
                  type="text"
                  maxLength={500}
                  value={notesById[item.queueId] ?? ''}
                  onChange={(e) =>
                    setNotesById((prev) => ({ ...prev, [item.queueId]: e.target.value }))
                  }
                  placeholder={t.admin.notesPlaceholder}
                  className="w-full bg-[#0c1d14] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResolveQueue(item.queueId, 'approve_safe')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {t.admin.approveBtn}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResolveQueue(item.queueId, 'hold_review')}
                    className="px-3 py-1.5 text-xs font-medium text-amber-200 bg-amber-900/40 hover:bg-amber-900/60 border border-amber-500/40 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {t.admin.holdBtn}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResolveQueue(item.queueId, 'restrict_critical')}
                    className="px-3 py-1.5 text-xs font-medium text-rose-200 bg-rose-900/40 hover:bg-rose-900/60 border border-rose-500/40 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {t.admin.restrictBtn}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResolveQueue(item.queueId, 'remove')}
                    className="px-3 py-1.5 text-xs font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {t.admin.removeBtn}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1f4230] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-emerald-400">{t.phaseBadge}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {t.admin.title}
          </h1>
          <p className="text-sm sm:text-base text-[#9ec0ac]">{t.admin.subtitle}</p>
        </div>

        <div className="shrink-0">
          {adminUser ? (
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#c8ddd1] font-mono truncate max-w-[240px]">
                {t.admin.signedInLabel}: {adminUser.email}
                {adminRole ? ` (${adminRole})` : ''}
              </span>
              <button
                type="button"
                onClick={() => logOut()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.admin.signOutAction}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={async () => {
                try {
                  setAdminError(null);
                  await signInWithGoogle();
                } catch {
                  setAdminError('Administrator sign-in cancelled or failed.');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.admin.signInAction}</span>
            </button>
          )}
        </div>
      </div>

      {adminError && (
        <div role="alert" className="p-4 bg-[#221014] border border-rose-500/40 rounded-xl flex items-start gap-2.5 text-sm text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{adminError}</span>
        </div>
      )}

      <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-white">{t.admin.guardrailTitle}</h2>
          <p className="text-sm text-[#9ec0ac] leading-relaxed">{t.admin.guardrailBody}</p>
        </div>
      </div>

      {/* 14 Aggregate Platform Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {t.admin.metrics.map((metricLabel, index) => {
          const m = renderMetricValue(index);
          return (
            <div key={metricLabel} className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1.5">
              <p className="text-xs text-[#9ec0ac]">
                {String(index + 1).padStart(2, '0')}. {metricLabel}
              </p>
              <p className="font-mono text-xl font-medium text-white tabular-nums truncate">
                {m.value}
              </p>
              <p className="text-xs text-[#8fb09d] truncate">{m.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Admin Moderation, Appeals, Reports & Audit Workspace */}
      {!adminUser || !overview ? (
        <div className="p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex items-center gap-3 text-sm text-[#c8ddd1]">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{t.admin.signInRequiredHint}</span>
        </div>
      ) : (
        <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f4230] pb-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  activeTab === 'queue'
                    ? 'bg-[#d90416] text-white'
                    : 'bg-[#12291d] text-[#c8ddd1] hover:text-white border border-[#1f4230]'
                }`}
              >
                {t.admin.tabQueue} ({queueItems.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('appeals')}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  activeTab === 'appeals'
                    ? 'bg-[#d90416] text-white'
                    : 'bg-[#12291d] text-[#c8ddd1] hover:text-white border border-[#1f4230]'
                }`}
              >
                {t.admin.tabAppeals} ({appealItems.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  activeTab === 'reports'
                    ? 'bg-[#d90416] text-white'
                    : 'bg-[#12291d] text-[#c8ddd1] hover:text-white border border-[#1f4230]'
                }`}
              >
                {t.admin.tabReports} ({reports.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  activeTab === 'audit'
                    ? 'bg-[#d90416] text-white'
                    : 'bg-[#12291d] text-[#c8ddd1] hover:text-white border border-[#1f4230]'
                }`}
              >
                {t.admin.tabAudit} ({auditLogs.length})
              </button>
            </div>
            {loadingConsole && <span className="text-xs font-mono text-[#8fb09d]">Syncing...</span>}
          </div>

          {activeTab === 'queue' && renderQueueList(queueItems, t.admin.emptyQueue)}
          {activeTab === 'appeals' && renderQueueList(appealItems, t.admin.emptyAppeals)}

          {activeTab === 'reports' && (
            reports.length === 0 ? (
              <p className="text-sm text-[#9ec0ac] py-4">{t.admin.emptyReports}</p>
            ) : (
              <div className="space-y-4">
                {reports.map((rep) => {
                  const isBusy = resolvingId === rep.reportId;
                  return (
                    <div
                      key={rep.reportId}
                      className="p-5 bg-[#07130d] border border-[#1f4230] rounded-xl space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <span className="text-amber-300 uppercase">
                          {rep.targetType} · {rep.reason}
                        </span>
                        <span className="text-[#8fb09d]">
                          {rep.targetPseudonym} · {new Date(rep.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-white">{rep.targetTitleOrSnippet}</p>
                      {rep.details && <p className="text-xs text-[#9ec0ac]">{rep.details}</p>}

                      <div className="pt-2 border-t border-[#173324] space-y-2.5">
                        <input
                          type="text"
                          maxLength={500}
                          value={notesById[rep.reportId] ?? ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [rep.reportId]: e.target.value }))
                          }
                          placeholder={t.admin.notesPlaceholder}
                          className="w-full bg-[#0c1d14] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResolveReport(rep.reportId, 'dismiss')}
                            className="px-3 py-1.5 text-xs font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer disabled:opacity-50"
                          >
                            {t.admin.dismissReportBtn}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResolveReport(rep.reportId, 'hold_review')}
                            className="px-3 py-1.5 text-xs font-medium text-amber-200 bg-amber-900/40 hover:bg-amber-900/60 border border-amber-500/40 rounded-lg cursor-pointer disabled:opacity-50"
                          >
                            {t.admin.holdBtn}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResolveReport(rep.reportId, 'remove_content')}
                            className="px-3 py-1.5 text-xs font-medium text-rose-200 bg-rose-900/40 hover:bg-rose-900/60 border border-rose-500/40 rounded-lg cursor-pointer disabled:opacity-50"
                          >
                            {t.admin.removeBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {activeTab === 'audit' && (
            auditLogs.length === 0 ? (
              <p className="text-sm text-[#9ec0ac] py-4">{t.admin.emptyAudit}</p>
            ) : (
              <div className="space-y-2.5">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 bg-[#07130d] border border-[#1f4230] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-mono text-[#e3f1e9] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {log.actionType} · {log.targetType} ({log.targetId.slice(0, 8)}...)
                        </span>
                      </p>
                      {log.notes && <p className="text-[#9ec0ac]">{log.notes}</p>}
                    </div>
                    <div className="font-mono text-[#8fb09d] text-end shrink-0">
                      <p>{log.adminEmail}</p>
                      <p>{new Date(log.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
