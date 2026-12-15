export interface BotChallengeResult {
  allowed: boolean;
  mode: 'turnstile' | 'rate_limit_fallback';
  reason?: string;
}

export function isTurnstileEnabled(): boolean {
  const secret = process.env['TURNSTILE_SECRET_KEY']?.trim();
  return Boolean(secret && secret.length >= 10);
}

export async function verifyBotChallenge(
  token: string | undefined | null
): Promise<BotChallengeResult> {
  const secret = process.env['TURNSTILE_SECRET_KEY']?.trim();
  if (!secret || secret.length < 10) {
    return { allowed: true, mode: 'rate_limit_fallback' };
  }

  const trimmed = typeof token === 'string' ? token.trim() : '';
  if (!trimmed || trimmed.length > 4096) {
    return {
      allowed: false,
      mode: 'turnstile',
      reason: 'Bot verification challenge token is required.',
    };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: trimmed,
    });

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return {
        allowed: false,
        mode: 'turnstile',
        reason: 'Bot verification provider returned an unexpected error.',
      };
    }

    const parsed = (await response.json()) as { success?: boolean };
    if (parsed.success === true) {
      return { allowed: true, mode: 'turnstile' };
    }

    return {
      allowed: false,
      mode: 'turnstile',
      reason: 'Bot verification check did not pass. Please retry.',
    };
  } catch {
    return {
      allowed: false,
      mode: 'turnstile',
      reason: 'Bot verification service timed out. Please retry.',
    };
  }
}
