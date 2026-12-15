import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

// Read session signing key from process.env with a secure ephemeral in-memory fallback.
const SESSION_SIGNING_SECRET =
  process.env.TGZ_SESSION_SECRET && process.env.TGZ_SESSION_SECRET.length >= 32
    ? process.env.TGZ_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const ADJECTIVES = [
  'atlas',
  'medina',
  'carthage',
  'sahara',
  'sahel',
  'olive',
  'cedar',
  'djerba',
  'capbon',
  'kroumir',
  'sirocco',
  'cobalt',
  'amber',
  'quiet',
  'lumen',
  'north',
];

const NOUNS = [
  'falcon',
  'gazelle',
  'lantern',
  'horizon',
  'compass',
  'fennec',
  'cedar',
  'wave',
  'ridge',
  'star',
  'echo',
  'harbor',
  'oasis',
  'wind',
  'pulse',
  'voice',
];

export function generateRandomPseudonym(): string {
  const adj = ADJECTIVES[crypto.randomInt(0, ADJECTIVES.length)];
  const noun = NOUNS[crypto.randomInt(0, NOUNS.length)];
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${adj}_${noun}_${suffix}`;
}

export function generateRecoverySecret(): string {
  // 16 random bytes (128 bits) formatted as TGZ-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
  const hex = crypto.randomBytes(16).toString('hex').toUpperCase();
  const groups = hex.match(/.{1,4}/g) ?? [hex];
  return `TGZ-${groups.join('-')}`;
}

export function normalizeRecoverySecret(raw: string): string {
  return raw.trim().toUpperCase();
}

export async function hashRecoverySecret(secret: string): Promise<string> {
  const normalized = normalizeRecoverySecret(secret);
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(normalized, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyRecoverySecret(secret: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  const normalized = normalizeRecoverySecret(secret);
  const derived = (await scryptAsync(normalized, salt, 64)) as Buffer;
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

export function createSignedSessionToken(sessionId: string): string {
  const nonce = crypto.randomBytes(18).toString('base64url');
  const payload = `${sessionId}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedSessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const [sessionId, nonce, providedSig] = parts;
  if (!sessionId || !nonce || !providedSig) {
    return null;
  }
  const payload = `${sessionId}.${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return sessionId;
}

export function digestSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
