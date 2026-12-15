import crypto from 'node:crypto';

const PRESENCE_SIGNING_SECRET =
  process.env.TGZ_PRESENCE_SIGNING_SECRET && process.env.TGZ_PRESENCE_SIGNING_SECRET.length >= 32
    ? process.env.TGZ_PRESENCE_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

const DIGEST_PEPPER =
  process.env.TGZ_PRESENCE_DIGEST_PEPPER && process.env.TGZ_PRESENCE_DIGEST_PEPPER.length >= 32
    ? process.env.TGZ_PRESENCE_DIGEST_PEPPER
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function createSignedPresenceToken(): { token: string; tokenId: string } {
  const tokenId = crypto.randomUUID();
  const exp = String(Date.now() + TOKEN_TTL_MS);
  const payload = `${tokenId}.${exp}`;
  const sig = crypto
    .createHmac('sha256', PRESENCE_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, tokenId };
}

export function verifySignedPresenceToken(token: string): string | null {
  if (!token || typeof token !== 'string' || token.length > 256) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [tokenId, expStr, sig] = parts;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tokenId)) {
    return null;
  }
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;

  const expectedSig = crypto
    .createHmac('sha256', PRESENCE_SIGNING_SECRET)
    .update(`${tokenId}.${expStr}`)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return tokenId;
}

/**
 * Derives a one-way cryptographic digest for regional participation deduplication.
 * Intentionally irreversible so regional_participation rows can never be joined back
 * to anonymous_identities or guest tokens, while still supporting transparent updates.
 */
export function deriveParticipationDigest(scope: 'identity' | 'guest', rawId: string): string {
  return crypto
    .createHmac('sha256', DIGEST_PEPPER)
    .update(`${scope}:${rawId}`)
    .digest('hex');
}
