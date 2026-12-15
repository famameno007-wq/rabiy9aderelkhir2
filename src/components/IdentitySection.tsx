import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  LogOut,
  RefreshCw,
  Send,
  ShieldCheck,
  Unlink,
  User,
  UserCheck,
  UserX,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { ActiveIdentityView } from '../types/tgz';

interface IdentitySectionProps {
  t: TranslationBundle;
  activeIdentity: ActiveIdentityView | null;
  sessionToken: string | null;
  onSessionEstablished: (token: string, identity: ActiveIdentityView) => void;
  onSessionCleared: () => void;
  onRefreshStats: () => void;
  onOpenProfile: (pseudonym: string) => void;
}

export const IdentitySection: React.FC<IdentitySectionProps> = ({
  t,
  activeIdentity,
  sessionToken,
  onSessionEstablished,
  onSessionCleared,
  onRefreshStats,
  onOpenProfile,
}) => {
  const [busyAction, setBusyAction] = useState<'temp' | 'persistent' | 'recover' | 'rotate' | 'logout' | 'telegram' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [telegramInput, setTelegramInput] = useState(activeIdentity?.telegramUsername ?? '');
  const [telegramStatusMsg, setTelegramStatusMsg] = useState<string | null>(null);
  const [oneTimeSecret, setOneTimeSecret] = useState<{ pseudonym: string; secret: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTelegramInput(activeIdentity?.telegramUsername ?? '');
  }, [activeIdentity?.id, activeIdentity?.telegramUsername]);

  const [recoverPseudonym, setRecoverPseudonym] = useState('');
  const [recoverSecret, setRecoverSecret] = useState('');

  const [currentRotateSecret, setCurrentRotateSecret] = useState('');
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);

  const handleStartTemporary = async () => {
    setBusyAction('temp');
    setErrorMsg(null);
    setOneTimeSecret(null);
    try {
      const res = await fetch('/api/identity/temporary', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to create temporary session.');
        return;
      }
      onSessionEstablished(data.token, data.identity);
      onRefreshStats();
    } catch {
      setErrorMsg('Network error while starting temporary session.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreatePersistent = async () => {
    setBusyAction('persistent');
    setErrorMsg(null);
    setOneTimeSecret(null);
    setCopied(false);
    try {
      const res = await fetch('/api/identity/persistent', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to create persistent identity.');
        return;
      }
      onSessionEstablished(data.token, data.identity);
      setOneTimeSecret({
        pseudonym: data.identity.pseudonym,
        secret: data.recoverySecret,
      });
      onRefreshStats();
    } catch {
      setErrorMsg('Network error while creating persistent identity.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('recover');
    setErrorMsg(null);
    setOneTimeSecret(null);
    try {
      const res = await fetch('/api/identity/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pseudonym: recoverPseudonym.trim(),
          recoverySecret: recoverSecret.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Recovery failed.');
        return;
      }
      onSessionEstablished(data.token, data.identity);
      setRecoverPseudonym('');
      setRecoverSecret('');
      onRefreshStats();
    } catch {
      setErrorMsg('Network error during recovery.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRotateSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setBusyAction('rotate');
    setErrorMsg(null);
    setCopied(false);
    try {
      const res = await fetch('/api/identity/rotate-recovery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          currentRecoverySecret: currentRotateSecret.trim(),
          revokeOtherSessions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not rotate recovery secret.');
        return;
      }
      if (activeIdentity) {
        setOneTimeSecret({
          pseudonym: activeIdentity.pseudonym,
          secret: data.recoverySecret,
        });
      }
      setCurrentRotateSecret('');
      onRefreshStats();
    } catch {
      setErrorMsg('Network error while rotating recovery secret.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setBusyAction('telegram');
    setErrorMsg(null);
    setTelegramStatusMsg(null);
    try {
      const res = await fetch('/api/identity/telegram', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ telegramUsername: telegramInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update Telegram link.');
        return;
      }
      onSessionEstablished(sessionToken, data.identity);
      setTelegramInput(data.identity.telegramUsername ?? '');
      setTelegramStatusMsg(
        data.identity.telegramUsername ? t.profile.savedSuccess : t.profile.unlinkedSuccess
      );
    } catch {
      setErrorMsg('Network error while saving Telegram link.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnlinkTelegram = async () => {
    if (!sessionToken) return;
    setBusyAction('telegram');
    setErrorMsg(null);
    setTelegramStatusMsg(null);
    try {
      const res = await fetch('/api/identity/telegram', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ telegramUsername: null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not unlink Telegram.');
        return;
      }
      onSessionEstablished(sessionToken, data.identity);
      setTelegramInput('');
      setTelegramStatusMsg(t.profile.unlinkedSuccess);
    } catch {
      setErrorMsg('Network error while unlinking Telegram.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogout = async () => {
    setBusyAction('logout');
    setErrorMsg(null);
    setTelegramStatusMsg(null);
    try {
      if (sessionToken) {
        await fetch('/api/identity/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      }
    } finally {
      setOneTimeSecret(null);
      onSessionCleared();
      onRefreshStats();
      setBusyAction(null);
    }
  };

  const handleCopySecret = async () => {
    if (!oneTimeSecret) return;
    try {
      await navigator.clipboard.writeText(
        `Pseudonym: ${oneTimeSecret.pseudonym}\nRecovery Secret: ${oneTimeSecret.secret}`
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSecret = () => {
    if (!oneTimeSecret) return;
    const content = [
      'فكر الأحرار · Persistent Anonymous Recovery Backup',
      `Created: ${new Date().toISOString()}`,
      '',
      `Pseudonym: ${oneTimeSecret.pseudonym}`,
      `Recovery Secret: ${oneTimeSecret.secret}`,
      '',
      'Keep this file private. فكر الأحرار never stores your recovery secret in plaintext.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tgz-recovery-${oneTimeSecret.pseudonym}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[#1f4230] pb-6 space-y-2">
        <p className="text-xs font-medium text-emerald-400">{t.phaseBadge}</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          {t.identity.title}
        </h1>
        <p className="text-sm sm:text-base text-[#9ec0ac]">{t.identity.subtitle}</p>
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

      {/* One-Time Cryptographic Recovery Secret Vault */}
      {oneTimeSecret && (
        <div className="p-6 bg-[#10261b] border border-emerald-500/60 rounded-xl space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-white">
              {t.identity.secretVaultTitle}
            </h2>
            <p className="text-sm text-[#c8ddd1] leading-relaxed">{t.identity.secretVaultWarning}</p>
          </div>

          <div className="p-4 bg-[#07130d] border border-[#1f4230] rounded-lg space-y-2 font-mono text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#8fb09d]">{t.identity.pseudonymLabel}:</span>
              <span className="text-white select-all">{oneTimeSecret.pseudonym}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#173324]">
              <span className="text-[#8fb09d]">{t.identity.recoverySecretLabel}:</span>
              <span className="text-emerald-300 break-all select-all">{oneTimeSecret.secret}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopySecret}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.identity.copiedLabel : t.identity.copySecretAction}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSecret}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.identity.downloadSecretAction}</span>
            </button>
            <button
              type="button"
              onClick={() => setOneTimeSecret(null)}
              className="ms-auto px-3 py-2 text-xs font-medium text-[#9ec0ac] hover:text-white cursor-pointer"
            >
              {t.identity.dismissSecretAction}
            </button>
          </div>
        </div>
      )}

      {/* Active Session Card */}
      <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6">
        {activeIdentity ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <UserCheck className="w-4 h-4" />
                <span>{t.identity.activeSessionTitle}</span>
              </div>
              <p className="font-mono text-xl font-semibold text-white">
                {activeIdentity.pseudonym}
              </p>
              <p className="text-xs text-[#9ec0ac] font-mono tabular-nums">
                {t.identity.modeLabel}:{' '}
                {activeIdentity.mode === 'persistent' ? t.identity.modeBTitle : t.identity.modeATitle}{' '}
                · {t.identity.expiresLabel}: {new Date(activeIdentity.sessionExpiresAt).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              <button
                type="button"
                onClick={() => onOpenProfile(activeIdentity.pseudonym)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.profile.viewMyProfileBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.identity.endSessionAction}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">
              {t.identity.noSessionTitle}
            </h2>
            <p className="text-sm text-[#9ec0ac] leading-relaxed">{t.identity.noSessionBody}</p>
          </div>
        )}
      </div>

      {/* Link Telegram Account Card (Only when signed into an active anonymous identity) */}
      {activeIdentity && (
        <form
          onSubmit={handleSaveTelegram}
          className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-lg font-semibold text-white">
                {t.profile.linkCardTitle}
              </h2>
            </div>
            {activeIdentity.telegramUsername && (
              <a
                href={`https://t.me/${encodeURIComponent(activeIdentity.telegramUsername)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 hover:text-emerald-300"
              >
                <span>
                  {t.profile.telegramLinkedBadge}: @{activeIdentity.telegramUsername}
                </span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <p className="text-sm text-[#9ec0ac]">{t.profile.linkCardDesc}</p>

          {telegramStatusMsg && (
            <div className="p-3 bg-[#10261b] border border-emerald-500/40 rounded-lg flex items-center gap-2 text-xs text-emerald-200">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{telegramStatusMsg}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 space-y-1.5 max-w-md">
              <label htmlFor="telegram-username" className="block text-xs font-medium text-[#c8ddd1]">
                {t.profile.usernameLabel}
              </label>
              <input
                id="telegram-username"
                type="text"
                maxLength={64}
                value={telegramInput}
                onChange={(e) => setTelegramInput(e.target.value)}
                placeholder={t.profile.usernamePlaceholder}
                dir="ltr"
                className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#7ca18c] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{busyAction === 'telegram' ? '...' : t.profile.saveTelegramBtn}</span>
              </button>

              {activeIdentity.telegramUsername && (
                <button
                  type="button"
                  onClick={handleUnlinkTelegram}
                  disabled={busyAction !== null}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#e3f1e9] bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>{t.profile.unlinkTelegramBtn}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Mode A & Mode B Creation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <UserX className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              {t.identity.modeATitle}
            </h2>
            <p className="text-sm text-[#9ec0ac] leading-relaxed">{t.identity.modeADesc}</p>
          </div>
          <button
            type="button"
            onClick={handleStartTemporary}
            disabled={busyAction !== null}
            className="w-full py-2.5 px-4 text-xs sm:text-sm font-medium text-white bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'temp' ? '...' : t.identity.startTempAction}
          </button>
        </div>

        <div className="p-6 bg-[#0c1d14] border border-[#1f4230] rounded-xl flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <KeyRound className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              {t.identity.modeBTitle}
            </h2>
            <p className="text-sm text-[#9ec0ac] leading-relaxed">{t.identity.modeBDesc}</p>
          </div>
          <button
            type="button"
            onClick={handleCreatePersistent}
            disabled={busyAction !== null}
            className="w-full py-2.5 px-4 text-xs sm:text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'persistent' ? '...' : t.identity.createPersistentAction}
          </button>
        </div>
      </div>

      {/* Multi-Device Recovery Form */}
      <form
        onSubmit={handleRecover}
        className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-white">
            {t.identity.recoverTitle}
          </h2>
          <p className="text-sm text-[#9ec0ac]">{t.identity.recoverSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="recover-pseudonym" className="block text-xs font-medium text-[#c8ddd1]">
              {t.identity.pseudonymLabel}
            </label>
            <input
              id="recover-pseudonym"
              type="text"
              required
              value={recoverPseudonym}
              onChange={(e) => setRecoverPseudonym(e.target.value)}
              placeholder={t.identity.pseudonymPlaceholder}
              className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#7ca18c] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="recover-secret" className="block text-xs font-medium text-[#c8ddd1]">
              {t.identity.recoverySecretLabel}
            </label>
            <input
              id="recover-secret"
              type="password"
              required
              value={recoverSecret}
              onChange={(e) => setRecoverSecret(e.target.value)}
              placeholder={t.identity.recoverySecretPlaceholder}
              className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#7ca18c] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busyAction !== null}
          className="px-5 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          {busyAction === 'recover' ? '...' : t.identity.recoverAction}
        </button>
      </form>

      {/* Recovery Secret Rotation (Only available when signed into Mode B) */}
      {activeIdentity?.mode === 'persistent' && (
        <form
          onSubmit={handleRotateSecret}
          className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              {t.identity.rotateTitle}
            </h2>
          </div>
          <p className="text-sm text-[#9ec0ac]">{t.identity.rotateSubtitle}</p>

          <div className="space-y-1.5 max-w-md">
            <label htmlFor="current-secret" className="block text-xs font-medium text-[#c8ddd1]">
              {t.identity.currentSecretLabel}
            </label>
            <input
              id="current-secret"
              type="password"
              required
              value={currentRotateSecret}
              onChange={(e) => setCurrentRotateSecret(e.target.value)}
              placeholder={t.identity.recoverySecretPlaceholder}
              className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#7ca18c] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#c8ddd1] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={revokeOtherSessions}
              onChange={(e) => setRevokeOtherSessions(e.target.checked)}
              className="accent-[#d90416] rounded"
            />
            <span>{t.identity.revokeOthersLabel}</span>
          </label>

          <button
            type="submit"
            disabled={busyAction !== null}
            className="px-4 py-2 text-xs font-medium text-white bg-[#12291d] hover:bg-[#193928] border border-[#1f4230] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'rotate' ? '...' : t.identity.rotateAction}
          </button>
        </form>
      )}

      {/* Guarantees & Isolation */}
      <div className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-4">
        <p className="text-xs text-[#c8ddd1] leading-relaxed">{t.identity.isolationBanner}</p>
        <div className="pt-3 border-t border-[#1f4230] space-y-3">
          <h3 className="font-display text-base font-semibold text-white">
            {t.identity.guaranteesTitle}
          </h3>
          <ul className="space-y-2 text-sm text-[#9ec0ac]">
            {t.identity.guarantees.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
