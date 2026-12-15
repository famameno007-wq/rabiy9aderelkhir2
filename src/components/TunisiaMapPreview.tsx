import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Check,
  ChevronDown,
  Clock,
  Compass,
  GlobeLock,
  Info,
  Map as MapIcon,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { GOVERNORATES } from '../data/governorates';
import type { TranslationBundle } from '../i18n/translations';
import type {
  ActiveIdentityView,
  AgeGroup,
  AgeGroupBreakdownItem,
  Governorate,
  LocaleCode,
  RegionalGovernorateStats,
  RegionalPulseOverviewData,
} from '../types/tgz';

interface TunisiaMapPreviewProps {
  locale: LocaleCode;
  t: TranslationBundle;
  selectedGovernorateSlug: string | null;
  activeIdentity: ActiveIdentityView | null;
  sessionToken: string | null;
  presenceToken: string | null;
  onPresenceTokenIssued: (token: string | null) => void;
  onSessionEstablished: (token: string, identity: ActiveIdentityView) => void;
  onSelectGovernorate: (slug: string) => void;
  onNavigateExploreWithGov: (slug: string) => void;
  onNavigateIdentity: () => void;
  onRefreshStats: () => void;
}

const AGE_GROUPS: AgeGroup[] = ['18-24', '25-34', '35-44', '45+'];

const INTENSITY_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '#0e2217',
  1: '#143c27',
  2: '#166534',
  3: '#15803d',
  4: '#16a34a',
};

function localizedRegionName(
  stat: { nameEn: string; nameFr: string; nameAr: string; nameTn: string },
  locale: LocaleCode
): string {
  if (locale === 'fr') return stat.nameFr;
  if (locale === 'ar') return stat.nameAr;
  if (locale === 'tn') return stat.nameTn;
  return stat.nameEn;
}

function formatParticipantDisplay(
  stat: { participantCount: number | null; belowThreshold: boolean } | undefined,
  t: TranslationBundle
): string {
  if (!stat) return '0';
  if (stat.belowThreshold || stat.participantCount === null) {
    return t.map.suppressedBelowThreshold;
  }
  return String(stat.participantCount);
}

function formatCountdownSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const TunisiaMapPreview: React.FC<TunisiaMapPreviewProps> = ({
  locale,
  t,
  selectedGovernorateSlug,
  activeIdentity,
  sessionToken,
  presenceToken,
  onPresenceTokenIssued,
  onSessionEstablished,
  onSelectGovernorate,
  onNavigateExploreWithGov,
  onNavigateIdentity,
  onRefreshStats,
}) => {
  const [viewMode, setViewMode] = useState<'map' | 'stats'>('map');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalSearchQuery, setModalSearchQuery] = useState('');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const [overview, setOverview] = useState<RegionalPulseOverviewData | null>(null);
  const [currentPreferenceSlug, setCurrentPreferenceSlug] = useState<string | null>(null);
  const [currentAgeGroup, setCurrentAgeGroup] = useState<AgeGroup | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [presenceModalOpen, setPresenceModalOpen] = useState(false);
  const [participationMode, setParticipationMode] = useState<'map-only' | 'pseudonym'>(
    activeIdentity ? 'pseudonym' : 'map-only'
  );
  const [pendingPresenceSlug, setPendingPresenceSlug] = useState<string>('tunis');
  const [pendingAgeGroup, setPendingAgeGroup] = useState<AgeGroup | null>(null);
  const [submittingPresence, setSubmittingPresence] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [batchCountdownSec, setBatchCountdownSec] = useState<number>(120);

  const officialHost =
    typeof window !== 'undefined' && window.location.host ? window.location.host : 'tgz.tn';

  useEffect(() => {
    if (activeIdentity) {
      setParticipationMode('pseudonym');
    }
  }, [activeIdentity]);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      } else if (presenceToken) {
        headers['x-tgz-presence-token'] = presenceToken;
      }

      const res = await fetch('/api/map/overview', { headers });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to load regional participation data.');
        return;
      }
      setOverview(data.overview ?? null);
      setCurrentPreferenceSlug(data.currentPreferenceSlug ?? null);
      setCurrentAgeGroup(
        AGE_GROUPS.includes(data.currentAgeGroup) ? (data.currentAgeGroup as AgeGroup) : null
      );
    } catch {
      setErrorMsg('Network error loading regional map metrics.');
    } finally {
      setLoading(false);
    }
  }, [sessionToken, presenceToken]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Countdown timer synced to server periodic batch window; auto-fetches next batch when due
  useEffect(() => {
    const nextIso = overview?.batchInfo?.nextRefreshAt;
    if (!nextIso) return;
    const nextMs = new Date(nextIso).getTime();
    if (!Number.isFinite(nextMs)) return;

    let refreshed = false;
    const tick = () => {
      const remaining = Math.ceil((nextMs - Date.now()) / 1000);
      if (remaining <= 0) {
        setBatchCountdownSec(0);
        if (!refreshed) {
          refreshed = true;
          void fetchOverview();
        }
      } else {
        setBatchCountdownSec(remaining);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [overview?.batchInfo?.nextRefreshAt, fetchOverview]);

  const statsBySlug = useMemo(() => {
    const map = new Map<string, RegionalGovernorateStats>();
    for (const row of overview?.governorates ?? []) {
      map.set(row.slug, row);
    }
    return map;
  }, [overview]);

  const filteredGovernorates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GOVERNORATES;
    return GOVERNORATES.filter((gov) => {
      return (
        gov.name.en.toLowerCase().includes(q) ||
        gov.name.fr.toLowerCase().includes(q) ||
        gov.name.ar.includes(searchQuery.trim()) ||
        gov.name.tn.includes(searchQuery.trim()) ||
        gov.isoCode.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  const modalFilteredGovernorates = useMemo(() => {
    const q = modalSearchQuery.trim().toLowerCase();
    if (!q) return GOVERNORATES;
    return GOVERNORATES.filter((gov) => {
      return (
        gov.name.en.toLowerCase().includes(q) ||
        gov.name.fr.toLowerCase().includes(q) ||
        gov.name.ar.includes(modalSearchQuery.trim()) ||
        gov.name.tn.includes(modalSearchQuery.trim()) ||
        gov.isoCode.toLowerCase().includes(q)
      );
    });
  }, [modalSearchQuery]);

  const rankedDirectory = useMemo(() => {
    return [...filteredGovernorates].sort((a, b) => {
      const sa = statsBySlug.get(a.slug);
      const sb = statsBySlug.get(b.slug);
      const valA = sa?.participantCount ?? (sa?.belowThreshold ? 1 : 0);
      const valB = sb?.participantCount ?? (sb?.belowThreshold ? 1 : 0);
      if (valB !== valA) return valB - valA;
      const postsDiff = (sb?.postCount ?? 0) - (sa?.postCount ?? 0);
      if (postsDiff !== 0) return postsDiff;
      return a.id - b.id;
    });
  }, [filteredGovernorates, statsBySlug]);

  const activeGov: Governorate = useMemo(() => {
    const slug = selectedGovernorateSlug ?? 'tunis';
    return GOVERNORATES.find((g) => g.slug === slug) ?? GOVERNORATES[0];
  }, [selectedGovernorateSlug]);

  const activeGovStats = statsBySlug.get(activeGov.slug);
  const hoveredGov = useMemo(
    () => (hoveredSlug ? GOVERNORATES.find((g) => g.slug === hoveredSlug) ?? null : null),
    [hoveredSlug]
  );

  const openPresenceModal = (preferredMode?: 'map-only' | 'pseudonym') => {
    setPendingPresenceSlug(currentPreferenceSlug ?? activeGov.slug);
    setPendingAgeGroup(currentAgeGroup);
    if (preferredMode) {
      setParticipationMode(activeIdentity ? 'pseudonym' : preferredMode);
    }
    setModalSearchQuery('');
    setPresenceModalOpen(true);
  };

  const handleConfirmPresence = async () => {
    if (!pendingPresenceSlug) return;
    setSubmittingPresence(true);
    setErrorMsg(null);
    try {
      let activeBearer = sessionToken;
      let createdPseudonymNow = false;

      if (participationMode === 'pseudonym' && !activeBearer) {
        const idRes = await fetch('/api/identity/temporary', { method: 'POST' });
        const idData = await idRes.json();
        if (!idRes.ok || !idData.token || !idData.identity) {
          setErrorMsg(idData.error || 'Could not start anonymous pseudonym session.');
          return;
        }
        activeBearer = idData.token as string;
        onSessionEstablished(idData.token as string, idData.identity as ActiveIdentityView);
        createdPseudonymNow = true;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (activeBearer) {
        headers.Authorization = `Bearer ${activeBearer}`;
      } else if (presenceToken) {
        headers['x-tgz-presence-token'] = presenceToken;
      }

      const res = await fetch('/api/map/presence', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          governorateSlug: pendingPresenceSlug,
          ageGroup: pendingAgeGroup,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not record regional participation.');
        return;
      }

      if (typeof data.presenceToken === 'string') {
        onPresenceTokenIssued(data.presenceToken);
      }

      onSelectGovernorate(pendingPresenceSlug);
      setCurrentPreferenceSlug(pendingPresenceSlug);
      setCurrentAgeGroup(pendingAgeGroup);
      setPresenceModalOpen(false);
      setStatusNotice(
        createdPseudonymNow ? t.map.pseudonymCreatedWithPresenceMsg : t.map.presenceQueuedMsg
      );
      await fetchOverview();
      onRefreshStats();
    } catch {
      setErrorMsg('Network error saving regional participation.');
    } finally {
      setSubmittingPresence(false);
    }
  };

  const handleWithdrawPresence = async () => {
    setSubmittingPresence(true);
    setErrorMsg(null);
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      } else if (presenceToken) {
        headers['x-tgz-presence-token'] = presenceToken;
      }

      const res = await fetch('/api/map/presence', {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || 'Failed to withdraw presence.');
        return;
      }

      setCurrentPreferenceSlug(null);
      setCurrentAgeGroup(null);
      setPendingAgeGroup(null);
      setPresenceModalOpen(false);
      setStatusNotice(t.map.presenceWithdrawnMsg);
      await fetchOverview();
      onRefreshStats();
    } catch {
      setErrorMsg('Network error clearing regional participation.');
    } finally {
      setSubmittingPresence(false);
    }
  };

  const renderAgeDistributionRows = (items: AgeGroupBreakdownItem[] | undefined) => {
    if (!items || items.length === 0) {
      return <p className="text-xs text-[#8fb09d]">{t.map.ageBreakdownEmpty}</p>;
    }
    const maxVisible = Math.max(
      1,
      ...items.map((item) => (item.count !== null ? item.count : 0))
    );
    const anyRecorded = items.some((i) => i.belowThreshold || (i.count !== null && i.count > 0));
    if (!anyRecorded) {
      return <p className="text-xs text-[#8fb09d]">{t.map.ageBreakdownEmpty}</p>;
    }
    return (
      <div className="space-y-2.5">
        {items.map((item) => {
          const widthPct =
            item.count !== null && item.count > 0
              ? Math.max(8, Math.round((item.count / maxVisible) * 100))
              : item.belowThreshold
              ? 6
              : 0;
          return (
            <div key={item.ageGroup} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-[#c8ddd1]">{item.ageGroup}</span>
                <span className="text-[#9ec0ac]">
                  {item.belowThreshold || item.count === null
                    ? t.map.suppressedBelowThreshold
                    : item.count}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#132a1d] rounded-xs overflow-hidden">
                <div
                  className={`h-full rounded-xs ${
                    item.belowThreshold ? 'bg-emerald-500/45' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const dailySeries = overview?.trends.daily14d ?? [];
  const maxDailyCount = Math.max(1, ...dailySeries.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Official Domain Anti-Phishing Verification Strip */}
      <div className="px-4 py-3 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2.5 text-[#c8ddd1]">
          <GlobeLock className="w-4 h-4 text-[#e70013] shrink-0 mt-0.5 sm:mt-0" />
          <span>
            <strong className="font-semibold text-white">{t.map.domainWarningTitle}:</strong>{' '}
            <span className="text-[#9ec0ac]">{t.map.domainWarningBody}</span>
          </span>
        </div>
        <span className="font-mono text-white whitespace-nowrap shrink-0 tabular-nums">
          {officialHost}
        </span>
      </div>

      {/* Header & Primary Action */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#1f4230] pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-emerald-400 tracking-wide">
            {t.phaseBadge} · 24 {t.map.totalGovernorates}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {t.map.title}
          </h1>
          <p className="text-sm sm:text-base text-[#9ec0ac] leading-relaxed">{t.map.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center p-1 bg-[#0c1d14] border border-[#1f4230] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-[#163324] text-white'
                  : 'text-[#9ec0ac] hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{t.actions.mapView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('stats')}
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'stats'
                  ? 'bg-[#163324] text-white'
                  : 'text-[#9ec0ac] hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{t.actions.statsView}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openPresenceModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>
              {currentPreferenceSlug ? t.map.changePresenceAction : t.actions.addMyPresence}
            </span>
          </button>
        </div>
      </div>

      {/* Dual Participation Mode Quick Selector (Map-Only vs Pseudonym) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => openPresenceModal('map-only')}
          className={`p-4 sm:p-5 text-start rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
            !activeIdentity
              ? 'bg-[#10261b] border-emerald-500/70'
              : 'bg-[#0c1d14] border-[#1f4230] hover:border-emerald-500/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-white text-sm">
              <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t.map.modeMapOnlyTitle}</span>
            </span>
            {!activeIdentity && (
              <span className="font-mono text-emerald-300 shrink-0">{t.map.modeActiveText}</span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#9ec0ac] leading-relaxed">
            {t.map.modeMapOnlyDesc}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeIdentity) {
              onNavigateIdentity();
            } else {
              openPresenceModal('pseudonym');
            }
          }}
          className={`p-4 sm:p-5 text-start rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
            activeIdentity
              ? 'bg-[#10261b] border-emerald-500/70'
              : 'bg-[#0c1d14] border-[#1f4230] hover:border-emerald-500/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-white text-sm">
              <UserCheck className="w-4 h-4 text-[#e70013] shrink-0" />
              <span>{t.map.modePseudonymTitle}</span>
            </span>
            {activeIdentity && (
              <span className="font-mono text-emerald-300 shrink-0 truncate max-w-[140px]">
                {activeIdentity.pseudonym}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#9ec0ac] leading-relaxed">
            {t.map.modePseudonymDesc}
          </p>
        </button>
      </div>

      {/* Integrity + Periodic Batching Schedule */}
      <div className="p-4 sm:p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-white">{t.map.integrityTitle}</h2>
            <p className="text-sm text-[#9ec0ac] leading-relaxed">{t.map.integrityBody}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#9ec0ac] tabular-nums shrink-0 border-t lg:border-t-0 lg:border-s border-[#1f4230] pt-3 lg:pt-0 lg:ps-4">
          <span className="inline-flex items-center gap-1.5 text-white">
            <Clock className="w-3.5 h-3.5 text-[#e70013] shrink-0" />
            <span>{t.map.batchIntervalLabel}</span>
          </span>
          <span className="text-[#2e5e44]" aria-hidden="true">
            ·
          </span>
          <span>
            {t.map.batchNextRefreshLabel}: {formatCountdownSeconds(batchCountdownSec)}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 bg-[#221014] border border-rose-500/50 rounded-xl flex items-start gap-3 text-sm text-rose-100"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusNotice && (
        <div className="p-4 bg-[#10261b] border border-emerald-500/50 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-white">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-xs text-[#9ec0ac] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.actions.close}
          </button>
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
          <p className="text-xs text-[#9ec0ac]">{t.map.totalRecordedParticipants}</p>
          <p className="font-mono text-2xl font-medium text-white tabular-nums">
            {loading && !overview ? '—' : overview?.totalRecordedParticipants ?? 0}
          </p>
          <p className="text-xs text-[#8fb09d]">{t.map.batchNoticeLabel}</p>
        </div>
        <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
          <p className="text-xs text-[#9ec0ac]">{t.map.totalGovernorates}</p>
          <p className="font-mono text-2xl font-medium text-white tabular-nums">
            {loading && !overview ? '—' : `${overview?.activeGovernoratesCount ?? 0} / 24`}
          </p>
          <p className="text-xs text-[#8fb09d]">{t.map.activeGovernoratesLabel} · TN-11 — TN-83</p>
        </div>
        <div className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
          <p className="text-xs text-[#9ec0ac]">{t.map.minThresholdLabel}</p>
          <p className="font-mono text-2xl font-medium text-white tabular-nums">
            k ≥ {overview?.minThresholdDefault ?? 5}
          </p>
          <p className="text-xs text-[#8fb09d]">
            {overview?.batchInfo?.snapshotUpdatedAt
              ? `${t.map.batchUpdatedAtLabel}: ${new Date(
                  overview.batchInfo.snapshotUpdatedAt
                ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : t.map.thresholdValue}
          </p>
        </div>
      </div>

      {currentPreferenceSlug && (
        <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#c8ddd1]">
            <span className="text-[#9ec0ac]">{t.map.yourCurrentPresenceLabel}: </span>
            <span className="font-semibold text-white">
              {GOVERNORATES.find((g) => g.slug === currentPreferenceSlug)?.name[locale] ??
                currentPreferenceSlug}
            </span>
            {currentAgeGroup && (
              <>
                <span className="text-[#2e5e44] mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-emerald-300 tabular-nums">{currentAgeGroup}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openPresenceModal()}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap cursor-pointer"
            >
              {t.map.changePresenceAction}
            </button>
            <span className="text-[#2e5e44]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={handleWithdrawPresence}
              disabled={submittingPresence}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9ec0ac] hover:text-rose-300 whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.map.withdrawPresenceAction}</span>
            </button>
          </div>
        </div>
      )}

      {viewMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive 24-Governorate Choropleth SVG Map */}
          <div className="lg:col-span-7 bg-[#0c1d14] border border-[#1f4230] rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8fb09d] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.map.searchPlaceholder}
                  className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg ps-9 pe-3 py-2 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
                />
              </div>
              <div className="text-xs text-[#e3f1e9] font-mono tabular-nums whitespace-nowrap">
                {hoveredGov
                  ? `${hoveredGov.name[locale]} · ${formatParticipantDisplay(
                      statsBySlug.get(hoveredGov.slug),
                      t
                    )}`
                  : `${activeGov.name[locale]} · ${formatParticipantDisplay(activeGovStats, t)}`}
              </div>
            </div>

            <div className="relative flex items-center justify-center bg-[#07130d] border border-[#193727] rounded-lg p-4 min-h-[460px]">
              <svg
                viewBox="35 5 315 610"
                className="w-full max-w-[360px] h-[460px] select-none"
                role="img"
                aria-label={t.map.title}
              >
                <defs>
                  <pattern id="tgz-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#10271b" strokeWidth="0.8" />
                  </pattern>
                </defs>
                <rect x="35" y="5" width="315" height="610" fill="url(#tgz-grid)" />

                {GOVERNORATES.map((gov) => {
                  const govStat = statsBySlug.get(gov.slug);
                  const level = govStat?.intensityLevel ?? 0;
                  const isSelected = activeGov.slug === gov.slug;
                  const isHovered = hoveredSlug === gov.slug;
                  const isSearchMatch =
                    searchQuery.trim().length > 0 &&
                    filteredGovernorates.some((item) => item.slug === gov.slug);

                  let fill = INTENSITY_COLORS[level];
                  let stroke = '#214834';
                  let strokeWidth = 1.2;

                  if (isSelected) {
                    fill = level >= 3 ? INTENSITY_COLORS[level] : '#175935';
                    stroke = '#ffffff';
                    strokeWidth = 2.1;
                  } else if (isHovered || isSearchMatch) {
                    fill = level >= 2 ? INTENSITY_COLORS[level] : '#154a2d';
                    stroke = '#34d399';
                    strokeWidth = 1.6;
                  }

                  return (
                    <g
                      key={gov.slug}
                      onClick={() => onSelectGovernorate(gov.slug)}
                      onMouseEnter={() => setHoveredSlug(gov.slug)}
                      onMouseLeave={() => setHoveredSlug(null)}
                      className="cursor-pointer transition-colors duration-150"
                      role="button"
                      tabIndex={0}
                      aria-label={`${gov.name[locale]} (${formatParticipantDisplay(govStat, t)})`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectGovernorate(gov.slug);
                        }
                      }}
                    >
                      <path
                        d={gov.svgPath}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={gov.labelX}
                        cy={gov.labelY}
                        r={isSelected ? 3.2 : govStat?.hasParticipants ? 2.2 : 1.5}
                        fill={
                          isSelected
                            ? '#e70013'
                            : govStat?.hasParticipants
                            ? '#ffffff'
                            : '#5d8671'
                        }
                        stroke={isSelected ? '#ffffff' : 'none'}
                        strokeWidth={isSelected ? 1 : 0}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Intensity Scale Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9ec0ac]">
              <span>{t.map.intensityLegendLabel}</span>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                {[
                  { level: 0 as const, label: '0' },
                  { level: 1 as const, label: '< 5' },
                  { level: 2 as const, label: '5–19' },
                  { level: 3 as const, label: '20–49' },
                  { level: 4 as const, label: '50+' },
                ].map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-xs border border-[#2a5940] inline-block"
                      style={{ backgroundColor: INTENSITY_COLORS[item.level] }}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Regional Inspection Panel + Leaderboard */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-[#1f4230] pb-4">
                <div>
                  <p className="text-xs font-mono text-[#9ec0ac]">
                    {activeGov.isoCode} · {t.map.regionLabels[activeGov.region] ?? activeGov.region}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-white mt-1">
                    {activeGov.name[locale]}
                  </h2>
                </div>
                <div className="text-end">
                  <p className="text-xs text-[#9ec0ac]">{t.map.totalRecordedParticipants}</p>
                  <p className="font-mono text-xl font-medium text-white tabular-nums mt-0.5">
                    {formatParticipantDisplay(activeGovStats, t)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#9ec0ac]">{t.map.popularCategoriesLabel}</p>
                {activeGovStats && activeGovStats.popularCategories.length > 0 ? (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#e3f1e9]">
                    {activeGovStats.popularCategories.map((cat, idx) => (
                      <React.Fragment key={cat.slug}>
                        <span>
                          {localizedRegionName(cat, locale)} ({cat.count})
                        </span>
                        {idx < activeGovStats.popularCategories.length - 1 && (
                          <span className="text-[#2e5e44]" aria-hidden="true">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#8fb09d]">{t.map.noActivityYet}</p>
                )}
              </div>

              {/* Governorate Age Group Breakdown */}
              <div className="pt-2 border-t border-[#193727] space-y-2.5">
                <p className="text-xs font-medium text-[#9ec0ac]">{t.map.ageBreakdownTitle}</p>
                {renderAgeDistributionRows(activeGovStats?.ageBreakdown)}
              </div>

              <div className="pt-3 border-t border-[#193727] flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#c8ddd1]">{t.map.regionalPostsLabel}</span>
                <span className="font-mono text-sm font-medium text-white tabular-nums">
                  {activeGovStats?.postCount ?? 0} {t.map.postsUnit}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigateExploreWithGov(activeGov.slug)}
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg transition-colors cursor-pointer"
              >
                {t.actions.openFeed} — {activeGov.name[locale]}
              </button>
            </div>

            {/* Participation Leaderboard */}
            <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">{t.map.leaderboardTitle}</h3>
                <span className="text-xs font-mono text-[#8fb09d] tabular-nums">
                  {rankedDirectory.length}/24
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#173324]">
                {rankedDirectory.map((gov) => {
                  const selected = activeGov.slug === gov.slug;
                  const stat = statsBySlug.get(gov.slug);
                  return (
                    <button
                      key={gov.slug}
                      type="button"
                      onClick={() => onSelectGovernorate(gov.slug)}
                      className={`w-full flex items-center justify-between py-2.5 px-2 text-start text-sm transition-colors cursor-pointer ${
                        selected ? 'text-white bg-[#143323]' : 'text-[#c8ddd1] hover:bg-[#10261b]'
                      }`}
                    >
                      <span className="truncate font-medium">{gov.name[locale]}</span>
                      <span className="text-xs font-mono text-[#9ec0ac] tabular-nums shrink-0 ms-3">
                        {formatParticipantDisplay(stat, t)} · {stat?.postCount ?? 0} {t.map.postsUnit} · {gov.isoCode}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Statistics & Trends View */
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trends & 14-day Bar Chart */}
            <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-white">{t.map.trendsTitle}</h2>
                <p className="text-xs text-[#9ec0ac]">{t.map.notAPollNotice}</p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#1f4230] bg-[#07130d] border border-[#1f4230] rounded-lg">
                {[
                  { label: t.map.windowLabels.h24, value: overview?.trends.last24h ?? 0 },
                  { label: t.map.windowLabels.d7, value: overview?.trends.last7d ?? 0 },
                  { label: t.map.windowLabels.d30, value: overview?.trends.last30d ?? 0 },
                ].map((win) => (
                  <div key={win.label} className="p-4">
                    <p className="text-xs text-[#8fb09d] font-mono">{win.label}</p>
                    <p className="font-mono text-xl text-white tabular-nums mt-1">{win.value}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-2">
                <div className="h-32 flex items-end gap-1.5 bg-[#07130d] border border-[#1f4230] rounded-lg p-3">
                  {dailySeries.map((point) => {
                    const heightPct =
                      point.count > 0 ? Math.max(12, Math.round((point.count / maxDailyCount) * 100)) : 4;
                    return (
                      <div
                        key={point.date}
                        title={`${point.date}: ${point.count}`}
                        aria-label={`${point.date}: ${point.count}`}
                        className="flex-1 flex flex-col items-center justify-end h-full"
                      >
                        <div
                          className={`w-full rounded-t-xs transition-opacity ${
                            point.count > 0 ? 'bg-emerald-500' : 'bg-[#143022]'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                {dailySeries.length > 0 && (
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#8fb09d] tabular-nums">
                    <span>{dailySeries[0].date}</span>
                    <span>{dailySeries[dailySeries.length - 1].date}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Global Optional Age Distribution + Recent Regional Activity */}
            <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-white">
                    {t.map.ageBreakdownTitle}
                  </h2>
                  <span className="text-xs font-mono text-[#8fb09d]">k ≥ {overview?.minThresholdDefault ?? 5}</span>
                </div>
                {renderAgeDistributionRows(overview?.ageBreakdown)}
              </div>

              <div className="pt-4 border-t border-[#1f4230] space-y-3">
                <h2 className="font-display text-base font-semibold text-white">{t.map.activityTitle}</h2>
                {overview && overview.recentAggregatedActivity.length > 0 ? (
                  <div className="divide-y divide-[#173324]">
                    {overview.recentAggregatedActivity.map((item) => (
                      <button
                        key={item.governorateSlug}
                        type="button"
                        onClick={() => {
                          onSelectGovernorate(item.governorateSlug);
                          setViewMode('map');
                        }}
                        className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:bg-[#10261b] px-2 rounded-md transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#e3f1e9] truncate">
                            {localizedRegionName(item, locale)}
                          </p>
                          <p className="text-xs font-mono text-[#8fb09d] tabular-nums">
                            {new Date(item.latestAt).toLocaleString()}
                          </p>
                        </div>
                        <span className="text-xs font-mono text-[#c8ddd1] tabular-nums shrink-0">
                          {formatParticipantDisplay(item, t)} · {item.postCount} {t.map.postsUnit}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-3 flex items-start gap-3">
                    <Info className="w-4 h-4 text-[#8fb09d] shrink-0 mt-0.5" />
                    <p className="text-sm text-[#9ec0ac] leading-relaxed">{t.map.emptyDatabaseNotice}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Macro-Regions Summary */}
          <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              {t.map.macroRegionsTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(overview?.macroRegions ?? []).map((macro) => (
                <div
                  key={macro.region}
                  className="p-4 bg-[#07130d] border border-[#1f4230] rounded-lg space-y-1.5"
                >
                  <p className="text-xs font-mono text-[#9ec0ac]">
                    {t.map.regionLabels[macro.region] ?? macro.region} ({macro.governorateCount})
                  </p>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-lg font-medium text-white tabular-nums">
                      {macro.belowThreshold || macro.totalParticipants === null
                        ? t.map.suppressedBelowThreshold
                        : macro.totalParticipants}
                    </span>
                    <span className="text-xs font-mono text-[#8fb09d] tabular-nums">
                      {macro.totalPosts} {t.map.postsUnit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Privacy & Protection FAQ Section */}
      <section className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1 border-b border-[#1f4230] pb-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
            {t.map.faqTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#9ec0ac]">{t.map.faqSubtitle}</p>
        </div>

        <div className="divide-y divide-[#173324]">
          {t.map.faqItems.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 py-1.5 text-start cursor-pointer"
                >
                  <span className="text-sm font-medium text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#9ec0ac] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-[#9ec0ac] leading-relaxed pe-6">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Add My Presence Manual Selection Modal */}
      {presenceModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="presence-modal-title"
        >
          <div className="w-full max-w-xl bg-[#0c1d14] border border-[#1f4230] rounded-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f4230]">
              <h2 id="presence-modal-title" className="font-display text-lg font-semibold text-white">
                {t.map.presenceModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setPresenceModalOpen(false)}
                className="p-2 text-[#9ec0ac] hover:text-white rounded-lg cursor-pointer"
                aria-label={t.actions.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <p className="text-sm text-[#e3f1e9] leading-relaxed">{t.map.presenceNoGpsNotice}</p>

              {/* Participation Path Choice (if not yet signed in with pseudonym) */}
              {!activeIdentity ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#9ec0ac]">{t.map.participationModeTitle}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setParticipationMode('map-only')}
                      className={`p-3 text-start rounded-lg border transition-colors cursor-pointer space-y-1 ${
                        participationMode === 'map-only'
                          ? 'bg-emerald-600/20 border-emerald-400 text-white'
                          : 'bg-[#07130d] border-[#1f4230] text-[#c8ddd1] hover:border-emerald-500/50'
                      }`}
                    >
                      <p className="text-xs font-semibold">{t.map.modeMapOnlyTitle}</p>
                      <p className="text-[11px] text-[#9ec0ac] leading-snug">{t.map.modeMapOnlyDesc}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setParticipationMode('pseudonym')}
                      className={`p-3 text-start rounded-lg border transition-colors cursor-pointer space-y-1 ${
                        participationMode === 'pseudonym'
                          ? 'bg-emerald-600/20 border-emerald-400 text-white'
                          : 'bg-[#07130d] border-[#1f4230] text-[#c8ddd1] hover:border-emerald-500/50'
                      }`}
                    >
                      <p className="text-xs font-semibold">{t.map.modePseudonymTitle}</p>
                      <p className="text-[11px] text-[#9ec0ac] leading-snug">{t.map.modePseudonymDesc}</p>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-3.5 py-2.5 bg-[#07130d] border border-[#1f4230] rounded-lg flex items-center justify-between text-xs">
                  <span className="text-[#9ec0ac]">{t.identity.pseudonymLabel}</span>
                  <span className="font-mono text-emerald-300">{activeIdentity.pseudonym}</span>
                </div>
              )}

              {/* Governorate Picker */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8fb09d] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  <input
                    type="text"
                    value={modalSearchQuery}
                    onChange={(e) => setModalSearchQuery(e.target.value)}
                    placeholder={t.map.searchPlaceholder}
                    className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg ps-9 pe-3 py-2 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {modalFilteredGovernorates.map((gov) => {
                    const chosen = pendingPresenceSlug === gov.slug;
                    return (
                      <button
                        key={gov.slug}
                        type="button"
                        onClick={() => setPendingPresenceSlug(gov.slug)}
                        className={`px-3 py-2 text-xs font-medium text-start rounded-lg border transition-colors cursor-pointer truncate ${
                          chosen
                            ? 'bg-emerald-600/25 border-white text-white'
                            : 'bg-[#07130d] border-[#1f4230] text-[#c8ddd1] hover:border-emerald-500/50'
                        }`}
                      >
                        {gov.name[locale]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Age Bracket Picker */}
              <div className="space-y-2 pt-2 border-t border-[#193727]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <label className="text-xs font-medium text-[#e3f1e9]">
                    {t.map.ageGroupModalLabel}
                  </label>
                  <span className="text-[11px] text-[#8fb09d]">{t.map.ageGroupOptionalHint}</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {AGE_GROUPS.map((group) => {
                    const active = pendingAgeGroup === group;
                    return (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setPendingAgeGroup(active ? null : group)}
                        className={`py-2 px-2 text-xs font-mono tabular-nums rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600/25 border-white text-white'
                            : 'bg-[#07130d] border-[#1f4230] text-[#c8ddd1] hover:border-emerald-500/50'
                        }`}
                      >
                        {group}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setPendingAgeGroup(null)}
                    className={`col-span-2 sm:col-span-1 py-2 px-2 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer truncate ${
                      pendingAgeGroup === null
                        ? 'bg-[#163324] border-emerald-400 text-white'
                        : 'bg-[#07130d] border-[#1f4230] text-[#9ec0ac] hover:border-emerald-500/50'
                    }`}
                    title={t.map.ageGroupPreferNotToSay}
                  >
                    {t.map.ageGroupPreferNotToSay}
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#8fb09d] leading-relaxed">{t.map.presenceLocalPreviewNote}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#1f4230] bg-[#07130d]">
              <div>
                {currentPreferenceSlug && (
                  <button
                    type="button"
                    onClick={handleWithdrawPresence}
                    disabled={submittingPresence}
                    className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.map.withdrawPresenceAction}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPresenceModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#c8ddd1] hover:text-white cursor-pointer"
                >
                  {t.actions.close}
                </button>
                <button
                  type="button"
                  disabled={submittingPresence}
                  onClick={handleConfirmPresence}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {submittingPresence
                    ? t.map.recordingPresenceLabel
                    : !activeIdentity && participationMode === 'pseudonym'
                    ? t.map.createTempAndSaveBtn
                    : !activeIdentity && participationMode === 'map-only'
                    ? t.map.confirmMapOnlyBtn
                    : t.actions.confirmSelection}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
