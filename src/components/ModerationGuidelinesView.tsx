import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Scale, ShieldAlert } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { AuthorFlaggedItem, PublicModerationStats } from '../types/tgz';

interface ModerationGuidelinesViewProps {
  t: TranslationBundle;
  sessionToken: string | null;
}

export const ModerationGuidelinesView: React.FC<ModerationGuidelinesViewProps> = ({
  t,
  sessionToken,
}) => {
  const [stats, setStats] = useState<PublicModerationStats | null>(null);
  const [providerName, setProviderName] = useState<string>('gemini-4-hydrogen');
  const [myItems, setMyItems] = useState<AuthorFlaggedItem[]>([]);
  const [activeAppealKey, setActiveAppealKey] = useState<string | null>(null);
  const [appealDraft, setAppealDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const policyRes = await fetch('/api/moderation/policy');
      if (policyRes.ok) {
        const data = await policyRes.json();
        if (data.stats) setStats(data.stats);
        if (data.provider) setProviderName(data.provider);
      }

      if (sessionToken) {
        const itemsRes = await fetch('/api/moderation/my-items', {
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        if (itemsRes.ok) {
          const data = await itemsRes.json();
          setMyItems(data.items ?? []);
        } else {
          setMyItems([]);
        }
      } else {
        setMyItems([]);
      }
    } catch {
      // Transient fetch error leaves prior view intact
    }
  }, [sessionToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitAppeal = async (item: AuthorFlaggedItem, e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || appealDraft.trim().length < 10) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/moderation/appeals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          targetType: item.targetType,
          targetId: item.targetId,
          appealText: appealDraft.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit appeal.');
        return;
      }
      setActiveAppealKey(null);
      setAppealDraft('');
      await loadData();
    } catch {
      setErrorMsg('Network error submitting appeal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[#1f4230] pb-6 space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          {t.guidelines.title}
        </h1>
        <p className="text-sm sm:text-base text-[#9ec0ac]">{t.guidelines.subtitle}</p>
      </div>

      <div className="p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-emerald-400">
          <Scale className="w-4 h-4" />
          <h2 className="font-display text-lg font-semibold text-white">
            {t.guidelines.protectedTitle}
          </h2>
        </div>
        <p className="text-sm text-[#c8ddd1] leading-relaxed">{t.guidelines.protectedBody}</p>
      </div>

      <div className="p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          {t.guidelines.prohibitedTitle}
        </h2>
        <ul className="space-y-2 text-sm text-[#9ec0ac]">
          {t.guidelines.prohibitedItems.map((rule) => (
            <li key={rule} className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          {t.guidelines.moderationTiersTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {t.guidelines.tiers.map((item) => (
            <div key={item.tier} className="p-5 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-2">
              <p className="font-mono text-xs font-semibold text-emerald-400">{item.tier}</p>
              <p className="text-sm text-[#c8ddd1] leading-relaxed">{item.meaning}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Live Aggregated Moderation Transparency Metrics */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white">
            {t.guidelines.statsTitle}
          </h2>
          <span className="font-mono text-xs text-[#8fb09d]">{providerName}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
            <p className="text-xs text-[#9ec0ac]">{t.guidelines.totalEvaluatedLabel}</p>
            <p className="font-mono text-xl font-medium text-white tabular-nums">
              {stats?.totalEvaluated ?? 0}
            </p>
          </div>
          <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
            <p className="text-xs text-[#9ec0ac]">{t.guidelines.safeLabel}</p>
            <p className="font-mono text-xl font-medium text-emerald-400 tabular-nums">
              {stats?.safeCount ?? 0}
            </p>
          </div>
          <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
            <p className="text-xs text-[#9ec0ac]">{t.guidelines.reviewLabel}</p>
            <p className="font-mono text-xl font-medium text-amber-400 tabular-nums">
              {stats?.reviewCount ?? 0}
            </p>
          </div>
          <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1">
            <p className="text-xs text-[#9ec0ac]">{t.guidelines.criticalLabel}</p>
            <p className="font-mono text-xl font-medium text-rose-400 tabular-nums">
              {stats?.criticalCount ?? 0}
            </p>
          </div>
          <div className="p-4 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-1 col-span-2 sm:col-span-1">
            <p className="text-xs text-[#9ec0ac]">{t.guidelines.appealsLabel}</p>
            <p className="font-mono text-xl font-medium text-white tabular-nums">
              {stats?.appealsPendingCount ?? 0}
            </p>
          </div>
        </div>
      </section>

      {/* Anonymous Author Held Items & Appeals */}
      <section className="p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">
          {t.guidelines.myFlaggedTitle}
        </h2>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 bg-[#221014] border border-rose-500/40 rounded-lg flex items-start gap-2.5 text-xs text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!sessionToken ? (
          <p className="text-sm text-[#9ec0ac]">{t.guidelines.signInHint}</p>
        ) : myItems.length === 0 ? (
          <p className="text-sm text-[#9ec0ac]">{t.guidelines.myFlaggedEmpty}</p>
        ) : (
          <div className="space-y-3">
            {myItems.map((item) => {
              const itemKey = `${item.targetType}:${item.targetId}`;
              const isEditing = activeAppealKey === itemKey;
              return (
                <div
                  key={itemKey}
                  className="p-4 bg-[#07130d] border border-[#1f4230] rounded-lg space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-amber-300 uppercase">
                      {item.targetType} · {item.moderationStatus}
                    </span>
                    <span className="text-[#8fb09d]">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white">{item.titleOrSnippet}</p>
                  <p className="text-xs text-[#9ec0ac]">
                    {t.guidelines.rationaleLabel}: {item.rationale}
                  </p>

                  {item.appealStatus ? (
                    <div className="pt-1 flex items-center gap-2 text-xs text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t.guidelines.appealSubmittedBadge} ({item.appealStatus})
                      </span>
                    </div>
                  ) : isEditing ? (
                    <form onSubmit={(e) => handleSubmitAppeal(item, e)} className="space-y-2.5 pt-1">
                      <textarea
                        rows={3}
                        required
                        minLength={10}
                        maxLength={600}
                        value={appealDraft}
                        onChange={(e) => setAppealDraft(e.target.value)}
                        placeholder={t.guidelines.appealPlaceholder}
                        className="w-full bg-[#0c1d14] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          {t.guidelines.submitAppealAction}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAppealKey(null);
                            setAppealDraft('');
                          }}
                          className="px-3 py-1.5 text-xs text-[#9ec0ac] hover:text-white cursor-pointer"
                        >
                          {t.actions.close}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAppealKey(itemKey);
                        setAppealDraft('');
                      }}
                      className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      {t.guidelines.appealBtn}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
