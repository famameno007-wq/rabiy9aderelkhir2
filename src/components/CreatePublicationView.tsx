import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Upload,
  UserPlus,
} from 'lucide-react';
import { CATEGORIES, GOVERNORATES } from '../data/governorates';
import type { TranslationBundle } from '../i18n/translations';
import type { ActiveIdentityView, LocaleCode, ModerationDecisionPayload } from '../types/tgz';

interface CreatePublicationViewProps {
  locale: LocaleCode;
  t: TranslationBundle;
  sessionToken: string | null;
  activeIdentity: ActiveIdentityView | null;
  onSessionEstablished: (token: string, identity: ActiveIdentityView) => void;
  onPublished: (postId: string) => void;
}

async function captureVideoPosterAndDuration(
  file: File
): Promise<{ posterBlob: Blob | null; durationSec: number | null }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      resolve({ posterBlob: null, durationSec: null });
    }, 4500);

    video.onloadeddata = () => {
      const durationSec = Number.isFinite(video.duration) ? Math.round(video.duration) : null;
      const targetTime = video.duration > 1 ? 0.5 : 0;
      video.currentTime = targetTime;
      video.onseeked = () => {
        try {
          const canvas = document.createElement('canvas');
          const width = Math.min(video.videoWidth || 640, 640);
          const height =
            video.videoWidth && video.videoHeight
              ? Math.round((width * video.videoHeight) / video.videoWidth)
              : 360;
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            window.clearTimeout(timeout);
            cleanup();
            resolve({ posterBlob: null, durationSec });
            return;
          }
          ctx.drawImage(video, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              window.clearTimeout(timeout);
              cleanup();
              resolve({ posterBlob: blob, durationSec });
            },
            'image/jpeg',
            0.82
          );
        } catch {
          window.clearTimeout(timeout);
          cleanup();
          resolve({ posterBlob: null, durationSec });
        }
      };
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      cleanup();
      resolve({ posterBlob: null, durationSec: null });
    };

    video.src = objectUrl;
  });
}

export const CreatePublicationView: React.FC<CreatePublicationViewProps> = ({
  locale,
  t,
  sessionToken,
  activeIdentity,
  onSessionEstablished,
  onPublished,
}) => {
  const [mediaType, setMediaType] = useState<'video' | 'photo'>('photo');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [categorySlug, setCategorySlug] = useState(CATEGORIES[0].slug);
  const [governorateSlug, setGovernorateSlug] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [startingSession, setStartingSession] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [heldResult, setHeldResult] = useState<{
    postId: string;
    moderation: ModerationDecisionPayload;
  } | null>(null);
  const [appealText, setAppealText] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [appealSubmitted, setAppealSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleQuickTempSession = async () => {
    setStartingSession(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/identity/temporary', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not start temporary session.');
        return;
      }
      onSessionEstablished(data.token, data.identity);
    } catch {
      setErrorMsg('Network error starting anonymous session.');
    } finally {
      setStartingSession(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) {
      setErrorMsg(t.create.sessionRequiredNotice);
      return;
    }
    if (!file) {
      setErrorMsg('Please select a media file to upload.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('mediaType', mediaType);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('categorySlug', categorySlug);
      if (governorateSlug) {
        formData.append('governorateSlug', governorateSlug);
      }
      if (tags.trim()) {
        formData.append('tags', tags.trim());
      }
      formData.append('media', file);

      if (mediaType === 'video') {
        const { posterBlob, durationSec } = await captureVideoPosterAndDuration(file);
        if (durationSec !== null) {
          formData.append('durationSec', String(durationSec));
        }
        if (posterBlob) {
          formData.append('thumbnail', posterBlob, 'poster.jpg');
        }
      }

      const result = await new Promise<{
        ok: boolean;
        postId?: string;
        moderation?: ModerationDecisionPayload;
        error?: string;
      }>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/posts', true);
        xhr.setRequestHeader('Authorization', `Bearer ${sessionToken}`);

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };

        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText || '{}');
            if (xhr.status >= 200 && xhr.status < 300 && parsed.postId) {
              resolve({
                ok: true,
                postId: parsed.postId,
                moderation: parsed.moderation,
              });
            } else {
              resolve({ ok: false, error: parsed.error || 'Upload failed.' });
            }
          } catch {
            resolve({ ok: false, error: 'Unexpected server response.' });
          }
        };

        xhr.onerror = () => {
          resolve({ ok: false, error: 'Network error during upload.' });
        };

        xhr.send(formData);
      });

      if (!result.ok || !result.postId) {
        setErrorMsg(result.error || 'Publication failed.');
        return;
      }

      setFile(null);
      setTitle('');
      setDescription('');
      setTags('');
      if (fileInputRef.current) fileInputRef.current.value = '';

      if (result.moderation && result.moderation.outcome !== 'SAFE') {
        setHeldResult({ postId: result.postId, moderation: result.moderation });
        setAppealSubmitted(false);
        setAppealText('');
        return;
      }

      setHeldResult(null);
      onPublished(result.postId);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitHeldAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heldResult || !sessionToken || appealText.trim().length < 10) return;
    setSubmittingAppeal(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/moderation/appeals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          targetType: 'post',
          targetId: heldResult.postId,
          appealText: appealText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit appeal.');
        return;
      }
      setAppealSubmitted(true);
      setAppealText('');
    } catch {
      setErrorMsg('Network error submitting appeal.');
    } finally {
      setSubmittingAppeal(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-[#1f4230] pb-6 space-y-2">
        <p className="text-xs font-medium text-emerald-400">
          {activeIdentity ? `${activeIdentity.pseudonym}` : t.phaseBadge}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          {t.create.title}
        </h1>
        <p className="text-sm sm:text-base text-[#9ec0ac]">{t.create.subtitle}</p>
      </div>

      {!sessionToken && (
        <div className="p-5 bg-[#10261b] border border-emerald-500/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#e3f1e9]">{t.create.sessionRequiredNotice}</p>
          <button
            type="button"
            onClick={handleQuickTempSession}
            disabled={startingSession}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{startingSession ? '...' : t.create.quickTempSessionBtn}</span>
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 bg-[#221014] border border-rose-500/40 rounded-xl flex items-start gap-3 text-sm text-rose-200"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {heldResult && (
        <div className="p-5 bg-[#10261b] border border-amber-500/40 rounded-xl space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold text-amber-300">
              {heldResult.moderation.outcome === 'CRITICAL'
                ? t.guidelines.criticalBannerTitle
                : t.guidelines.reviewBannerTitle}
            </p>
            <p className="text-xs text-[#9ec0ac]">
              {t.guidelines.rationaleLabel}: {heldResult.moderation.rationale}
            </p>
          </div>

          {appealSubmitted ? (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.guidelines.appealSubmittedBadge}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmitHeldAppeal} className="space-y-3">
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={600}
                value={appealText}
                onChange={(e) => setAppealText(e.target.value)}
                placeholder={t.guidelines.appealPlaceholder}
                className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3.5 py-2 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingAppeal}
                className="px-4 py-2 text-xs font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg cursor-pointer disabled:opacity-50"
              >
                {t.guidelines.submitAppealAction}
              </button>
            </form>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#0c1d14] border border-[#1f4230] rounded-xl p-6 space-y-6"
      >
        <div className="space-y-2">
          <label className="block text-sm font-medium text-[#e3f1e9]">
            {t.create.mediaTypeLabel}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setMediaType('video');
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className={`flex items-center gap-3 p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                mediaType === 'video'
                  ? 'bg-[#163324] border-white text-white'
                  : 'bg-[#07130d] border-[#1f4230] text-[#9ec0ac] hover:text-white'
              }`}
            >
              <Film className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="text-sm font-medium">{t.create.videoOption}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMediaType('photo');
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className={`flex items-center gap-3 p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                mediaType === 'photo'
                  ? 'bg-[#163324] border-white text-white'
                  : 'bg-[#07130d] border-[#1f4230] text-[#9ec0ac] hover:text-white'
              }`}
            >
              <ImageIcon className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="text-sm font-medium">{t.create.photoOption}</span>
            </button>
          </div>
        </div>

        {/* File Picker */}
        <div className="space-y-2">
          <label htmlFor="pub-file" className="block text-sm font-medium text-[#e3f1e9]">
            {t.create.fileLabel}
          </label>
          <input
            ref={fileInputRef}
            id="pub-file"
            type="file"
            required
            accept={mediaType === 'video' ? 'video/mp4,video/webm,.mp4,.webm' : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full bg-[#07130d] border border-[#1f4230] rounded-lg px-3.5 py-2.5 text-sm text-[#e3f1e9] file:me-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-[#163324] file:text-white hover:file:bg-[#193928] cursor-pointer"
          />
          <p className="text-xs text-[#8fb09d]">
            {mediaType === 'video' ? t.create.fileHintVideo : t.create.fileHintPhoto}
            {file && ` · ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`}
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="pub-title" className="block text-sm font-medium text-[#e3f1e9]">
            {t.create.titleLabel}
          </label>
          <input
            id="pub-title"
            type="text"
            required
            minLength={3}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.create.titlePlaceholder}
            className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="pub-desc" className="block text-sm font-medium text-[#e3f1e9]">
            {t.create.descLabel}
          </label>
          <textarea
            id="pub-desc"
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.create.descPlaceholder}
            className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="pub-cat" className="block text-sm font-medium text-[#e3f1e9]">
              {t.create.categoryLabel}
            </label>
            <select
              id="pub-cat"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name[locale]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="pub-gov" className="block text-sm font-medium text-[#e3f1e9]">
              {t.create.governorateLabel}
            </label>
            <select
              id="pub-gov"
              value={governorateSlug}
              onChange={(e) => setGovernorateSlug(e.target.value)}
              className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none"
            >
              <option value="">{t.create.optionalGovernorate}</option>
              {GOVERNORATES.map((g) => (
                <option key={g.slug} value={g.slug}>
                  {g.name[locale]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="pub-tags" className="block text-sm font-medium text-[#e3f1e9]">
            {t.create.tagsLabel}
          </label>
          <input
            id="pub-tags"
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder={t.create.tagsPlaceholder}
            className="w-full bg-[#07130d] border border-[#1f4230] focus:border-emerald-400 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-[#8fb09d] focus:outline-none"
          />
        </div>

        <div className="p-4 bg-[#07130d] border border-[#1f4230] rounded-xl space-y-2.5">
          <p className="text-xs font-semibold text-[#e3f1e9]">{t.create.securityChecklistTitle}</p>
          <ul className="space-y-1.5 text-xs text-[#9ec0ac]">
            {t.create.securityChecklist.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {uploading && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#c8ddd1] font-mono tabular-nums">
              <span>{t.create.uploadingLabel}</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full bg-[#07130d] border border-[#1f4230] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || !sessionToken}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#d90416] hover:bg-[#b80312] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          <span>{uploading ? `${uploadProgress}%` : t.create.publishButton}</span>
        </button>
      </form>
    </div>
  );
};
