import crypto from 'node:crypto';

interface BucketRecord {
  count: number;
  resetAt: number;
}

// Ephemeral in-memory salt that never leaves RAM and never writes IP addresses to disk.
const EPHEMERAL_BUCKET_SALT = crypto.randomBytes(16).toString('hex');

export class SlidingRateLimiter {
  private readonly buckets = new Map<string, BucketRecord>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(maxAttempts: number, windowMs: number) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  public deriveEphemeralKey(rawNetworkHint: string, scope: string): string {
    return crypto
      .createHmac('sha256', EPHEMERAL_BUCKET_SALT)
      .update(`${scope}:${rawNetworkHint}`)
      .digest('hex');
  }

  public check(key: string): { allowed: boolean; retryAfterSec: number; remaining: number } {
    const now = Date.now();
    this.prune(now);

    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      return { allowed: true, retryAfterSec: 0, remaining: this.maxAttempts };
    }

    if (existing.count >= this.maxAttempts) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        remaining: 0,
      };
    }

    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxAttempts - existing.count),
    };
  }

  public consume(key: string): { allowed: boolean; retryAfterSec: number; remaining: number } {
    const now = Date.now();
    this.prune(now);

    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return {
        allowed: true,
        retryAfterSec: 0,
        remaining: Math.max(0, this.maxAttempts - 1),
      };
    }

    if (existing.count >= this.maxAttempts) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        remaining: 0,
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxAttempts - existing.count),
    };
  }

  public reset(key: string): void {
    this.buckets.delete(key);
  }

  private prune(now: number): void {
    const MAX_BUCKETS = 25000;
    if (this.buckets.size < 1000) return;
    for (const [k, record] of this.buckets.entries()) {
      if (record.resetAt <= now) {
        this.buckets.delete(k);
      }
    }
    if (this.buckets.size > MAX_BUCKETS) {
      const overflow = this.buckets.size - MAX_BUCKETS;
      let removed = 0;
      for (const k of this.buckets.keys()) {
        this.buckets.delete(k);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  }
}
