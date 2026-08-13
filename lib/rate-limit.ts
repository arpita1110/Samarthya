import { env } from "@/lib/env";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterMs: number; message: string };

// In-memory fallback used when Upstash Redis is not configured. This only
// enforces per-instance (single serverless function) — fine for dev/preview,
// but Redis is required for correct enforcement across multiple instances.
const buckets = new Map<string, RateLimitBucket>();

// Lazily build the Redis client only if both Upstash vars are present, so the
// app still runs without Redis (in-memory path) and never crashes on boot.
let redisClient: import("@upstash/redis").Redis | null | undefined;
let redisInit: Promise<import("@upstash/redis").Redis | null> | null = null;

async function initRedis(): Promise<import("@upstash/redis").Redis | null> {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }
  const { Redis } = await import("@upstash/redis");
  return new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
}

async function getRedis(): Promise<import("@upstash/redis").Redis | null> {
  if (redisClient !== undefined) return redisClient;
  if (!redisInit) {
    redisInit = initRedis();
  }
  redisClient = await redisInit;
  return redisClient;
}

function getBucketKey(userId: string, endpoint: string): string {
  return `${userId}:${endpoint}`;
}

function cleanupBuckets(): void {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) {
      buckets.delete(key);
    }
  }
}

function memoryCheck(
  userId: string,
  endpoint: string,
  config: RateLimitConfig
): RateLimitResult {
  cleanupBuckets();
  const key = getBucketKey(userId, endpoint);
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + config.windowMs });
    return { allowed: true };
  }

  if (bucket.count < config.maxRequests) {
    bucket.count++;
    return { allowed: true };
  }

  const retryAfterMs = bucket.resetAt - now;
  return {
    allowed: false,
    retryAfterMs,
    message: `Rate limit reached. Try again in ${Math.ceil(retryAfterMs / 1000)} seconds.`,
  };
}

async function redisCheck(
  userId: string,
  endpoint: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const redis = await getRedis();
  if (!redis) throw new Error("Redis unavailable");
  const key = `ratelimit:${userId}:${endpoint}`;
  // Fixed window: INCR, set TTL on the first request of the window.
  const count = (await redis.incr(key)) as number;
  if (count === 1) {
    await redis.expire(key, Math.ceil(config.windowMs / 1000));
  }
  if (count <= config.maxRequests) {
    return { allowed: true };
  }
  const ttl = (await redis.ttl(key)) as number;
  const retryAfterMs = Math.max(ttl, 0) * 1000;
  return {
    allowed: false,
    retryAfterMs: retryAfterMs || config.windowMs,
    message: `Rate limit reached. Try again in ${Math.ceil(retryAfterMs / 1000)} seconds.`,
  };
}

/**
 * Per-user, per-endpoint rate limit. Uses Upstash Redis when configured (so it
 * enforces correctly across multiple instances); otherwise falls back to an
 * in-memory map (single-instance only). Always keyed on the authenticated
 * user id — never on IP alone.
 */
export async function checkRateLimit(
  userId: string,
  endpoint: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  try {
    if (await getRedis()) {
      return await redisCheck(userId, endpoint, config);
    }
  } catch (error) {
    // If Redis is down, fail OPEN (allow the request) rather than lock users
    // out — but log so it's not silent.
    console.error("Redis rate-limit check failed, falling back to memory:", error);
  }
  return memoryCheck(userId, endpoint, config);
}

const ENDPOINT_LIMITS: Record<string, RateLimitConfig> = {
  ocr: { maxRequests: 5, windowMs: 60 * 60 * 1000 },
  research: { maxRequests: 15, windowMs: 60 * 60 * 1000 },
  chat: { maxRequests: 30, windowMs: 60 * 60 * 1000 },
  questionnaire: { maxRequests: 6, windowMs: 60 * 60 * 1000 },
  matching: { maxRequests: 20, windowMs: 60 * 60 * 1000 },
  // Account deletion is irreversible — allow very few attempts per hour so a
  // hijacked session can't be abused to repeatedly delete/recreate accounts.
  "account-delete": { maxRequests: 2, windowMs: 60 * 60 * 1000 },
};

export function getEndpointLimit(endpoint: string): RateLimitConfig {
  const limit = ENDPOINT_LIMITS[endpoint];
  if (!limit) {
    return { maxRequests: 30, windowMs: 60 * 60 * 1000 };
  }
  return limit;
}
