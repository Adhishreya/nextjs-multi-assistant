import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  success: boolean;
  reset: number;
  remaining: number;
  limit: number;
}

export async function checkRateLimit(
  identifier: string,
  slidingWindowSize: number = 5,
): Promise<RateLimitResult> {
  if (!identifier) {
    throw new Error("A rate-limit identifier is required.");
  }

  if (!Number.isInteger(slidingWindowSize) || slidingWindowSize < 1) {
    throw new Error("The sliding window size must be a positive integer.");
  }

  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    throw new Error("Upstash Redis environment variables are not configured.");
  }

  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  const ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(slidingWindowSize, "1 m"),
    analytics: true,
  });

  const result = await ratelimit.limit(identifier);

  return {
    success: result.success,
    reset: result.reset,
    remaining: result.remaining,
    limit: result.limit,
  };
}
