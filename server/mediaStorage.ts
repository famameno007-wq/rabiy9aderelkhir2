import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const MEDIA_SIGNING_SECRET =
  process.env.TGZ_MEDIA_SIGNING_SECRET && process.env.TGZ_MEDIA_SIGNING_SECRET.length >= 32
    ? process.env.TGZ_MEDIA_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

export const MEDIA_ROOT = path.resolve(process.cwd(), '.data', 'media');
const MEDIA_URL_TTL_MS = 15 * 60 * 1000; // 15 minutes

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export type DetectedMediaFormat = 'jpeg' | 'png' | 'webp' | 'mp4' | 'webm';

function ensureMediaDir(): void {
  if (!fs.existsSync(MEDIA_ROOT)) {
    fs.mkdirSync(MEDIA_ROOT, { recursive: true, mode: 0o700 });
  }
}

export function detectMediaFormat(buffer: Buffer): DetectedMediaFormat | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  // WebM: EBML header 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return 'webm';
  }

  // MP4 / ISO Base Media: 'ftyp' at offset 4
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return 'mp4';
  }

  return null;
}

export function resolveStoragePath(storageKey: string): string {
  // Strictly permit safe generated filenames only (no slashes or traversal)
  if (!/^[a-zA-Z0-9._-]+$/.test(storageKey)) {
    throw new Error('Invalid storage key.');
  }
  const resolved = path.resolve(MEDIA_ROOT, storageKey);
  if (!resolved.startsWith(MEDIA_ROOT + path.sep)) {
    throw new Error('Path traversal blocked.');
  }
  return resolved;
}

export async function storeStrippedPhoto(buffer: Buffer): Promise<{
  storageKey: string;
  thumbnailKey: string;
  mimeType: string;
  fileSizeBytes: number;
}> {
  const format = detectMediaFormat(buffer);
  if (format !== 'jpeg' && format !== 'png' && format !== 'webp') {
    throw new Error('Unsupported photo format. Allowed: JPG, PNG, WebP.');
  }
  if (buffer.length > MAX_PHOTO_BYTES) {
    throw new Error('Photo exceeds 10 MB size limit.');
  }

  ensureMediaDir();
  const baseId = crypto.randomUUID();
  const storageKey = `photo_${baseId}.webp`;
  const thumbnailKey = `thumb_${baseId}.webp`;

  // .rotate() normalizes orientation; omitting .withMetadata() strips all EXIF, GPS, IPTC, and XMP tags.
  const optimizedBuffer = await sharp(buffer)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const thumbBuffer = await sharp(buffer)
    .rotate()
    .resize({ width: 520, height: 390, fit: 'cover' })
    .webp({ quality: 75 })
    .toBuffer();

  fs.writeFileSync(resolveStoragePath(storageKey), optimizedBuffer, { mode: 0o600 });
  fs.writeFileSync(resolveStoragePath(thumbnailKey), thumbBuffer, { mode: 0o600 });

  return {
    storageKey,
    thumbnailKey,
    mimeType: 'image/webp',
    fileSizeBytes: optimizedBuffer.length,
  };
}

export async function storeValidatedVideo(
  buffer: Buffer,
  posterBuffer: Buffer | null
): Promise<{
  storageKey: string;
  thumbnailKey: string | null;
  mimeType: string;
  fileSizeBytes: number;
}> {
  const format = detectMediaFormat(buffer);
  if (format !== 'mp4' && format !== 'webm') {
    throw new Error('Unsupported video format. Allowed: MP4 and WebM.');
  }
  if (buffer.length > MAX_VIDEO_BYTES) {
    throw new Error('Video exceeds 50 MB size limit.');
  }

  ensureMediaDir();
  const baseId = crypto.randomUUID();
  const ext = format === 'mp4' ? 'mp4' : 'webm';
  const mimeType = format === 'mp4' ? 'video/mp4' : 'video/webm';
  const storageKey = `video_${baseId}.${ext}`;

  fs.writeFileSync(resolveStoragePath(storageKey), buffer, { mode: 0o600 });

  let thumbnailKey: string | null = null;
  if (posterBuffer && posterBuffer.length > 0 && posterBuffer.length <= 4 * 1024 * 1024) {
    const posterFmt = detectMediaFormat(posterBuffer);
    if (posterFmt === 'jpeg' || posterFmt === 'png' || posterFmt === 'webp') {
      const cleanThumb = await sharp(posterBuffer)
        .rotate()
        .resize({ width: 640, height: 360, fit: 'cover' })
        .webp({ quality: 76 })
        .toBuffer();
      thumbnailKey = `vthumb_${baseId}.webp`;
      fs.writeFileSync(resolveStoragePath(thumbnailKey), cleanThumb, { mode: 0o600 });
    }
  }

  return {
    storageKey,
    thumbnailKey,
    mimeType,
    fileSizeBytes: buffer.length,
  };
}

export function signMediaUrl(mediaId: string, kind: 'asset' | 'thumb'): string {
  const exp = String(Date.now() + MEDIA_URL_TTL_MS);
  const payload = `${mediaId}:${kind}:${exp}`;
  const sig = crypto
    .createHmac('sha256', MEDIA_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `/api/media/${encodeURIComponent(mediaId)}?kind=${kind}&exp=${exp}&sig=${sig}`;
}

export function verifyMediaSignature(
  mediaId: string,
  kind: 'asset' | 'thumb',
  expStr: string,
  sigStr: string
): boolean {
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) {
    return false;
  }
  const payload = `${mediaId}:${kind}:${expStr}`;
  const expectedSig = crypto
    .createHmac('sha256', MEDIA_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(sigStr);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function readMediaBufferForModeration(storageKey: string | null): Buffer | null {
  if (!storageKey) return null;
  try {
    const filePath = resolveStoragePath(storageKey);
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (stat.size <= 0 || stat.size > 2 * 1024 * 1024) return null;
    return fs.readFileSync(filePath);
  } catch {
    return null;
  }
}

