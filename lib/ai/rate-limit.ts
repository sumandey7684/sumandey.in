/**
 * Best-effort in-memory sliding-window rate limiter keyed by client IP.
 *
 * Designed for zero-dependency abuse protection in Node.js runtimes.
 * In serverless environments, state is scoped per warm instance and resets on cold starts.
 */

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
  maxTrackedKeys?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check: (key: string, now?: number) => RateLimitResult;
  reset: () => void;
}

const DEFAULT_MAX_TRACKED_KEYS = 2_000;

export function createRateLimiter(config: RateLimitConfig): RateLimiter {
  const { limit, windowMs, maxTrackedKeys = DEFAULT_MAX_TRACKED_KEYS } = config;
  const buckets = new Map<string, number[]>();

  function pruneStaleEntries(now: number): void {
    const cutoff = now - windowMs;
    for (const [key, timestamps] of buckets) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
    }
  }

  function check(key: string, now: number = Date.now()): RateLimitResult {
    if (buckets.size >= maxTrackedKeys && !buckets.has(key)) {
      pruneStaleEntries(now);
      if (buckets.size >= maxTrackedKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
    }

    const cutoff = now - windowMs;
    const existing = buckets.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= limit) {
      const oldestActive = recent[0] ?? now;
      const resetAt = oldestActive + windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
      buckets.set(key, recent);
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }

    recent.push(now);
    buckets.set(key, recent);

    const oldestActive = recent[0] ?? now;
    const resetAt = oldestActive + windowMs;
    return {
      allowed: true,
      remaining: Math.max(0, limit - recent.length),
      resetAt,
      retryAfterSeconds: 0,
    };
  }

  function reset(): void {
    buckets.clear();
  }

  return { check, reset };
}

/**
 * Extracts a best-effort client IP address from standard proxy headers.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstHop = forwardedFor.split(",")[0]?.trim();
    if (firstHop) return firstHop;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

/** Shared limiter for `/api/portfolio-chat`: 20 requests per minute per IP. */
export const portfolioChatRateLimiter = createRateLimiter({
  limit: 20,
  windowMs: 60_000,
});
