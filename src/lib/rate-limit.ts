export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const GLOBAL_BUCKETS = globalThis as unknown as {
  __gc_rate_limit_buckets?: Map<string, BucketEntry>;
};

function getBucketMap(): Map<string, BucketEntry> {
  if (!GLOBAL_BUCKETS.__gc_rate_limit_buckets) {
    GLOBAL_BUCKETS.__gc_rate_limit_buckets = new Map();
  }
  return GLOBAL_BUCKETS.__gc_rate_limit_buckets;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-client";
}

/**
 * Sliding-window in-memory rate limiter for auth, AI, and public write endpoints.
 */
export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  const buckets = getBucketMap();

  // Opportunistic pruning if map grows large
  if (buckets.size > 2000) {
    for (const [k, entry] of buckets.entries()) {
      const fresh = entry.timestamps.filter((t) => now - t < params.windowMs);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else {
        entry.timestamps = fresh;
      }
    }
  }

  const existing = buckets.get(params.key) || { timestamps: [] };
  const validTimestamps = existing.timestamps.filter(
    (t) => now - t < params.windowMs
  );

  if (validTimestamps.length >= params.limit) {
    const oldest = validTimestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((params.windowMs - (now - oldest)) / 1000)
    );
    existing.timestamps = validTimestamps;
    buckets.set(params.key, existing);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  validTimestamps.push(now);
  existing.timestamps = validTimestamps;
  buckets.set(params.key, existing);

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - validTimestamps.length),
    retryAfterSeconds: 0,
  };
}
