import { google } from "@ai-sdk/google";
import { Redis } from "@upstash/redis";
import { streamText } from "ai";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  BLOG_GENERATOR_RATE_LIMIT,
  GEMINI_3_5_FLASH_LITE_MODEL,
} from "@/lib/constants";

export const runtime = "edge";

export async function POST(req: Request) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return new Response(
      JSON.stringify({
        error: "GOOGLE_GENERATIVE_AI_API_KEY is not configured",
      }),
      { status: 500 },
    );
  }
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    return new Response(
      JSON.stringify({
        error: "Upstash Redis environment variables are not configured",
      }),
      { status: 500 },
    );
  }
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  const { prompt } = await req.json();

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const key = `blog:${prompt}`;

  const { success, reset } = await checkRateLimit(
    `blog-generator:${ip}`,
    BLOG_GENERATOR_RATE_LIMIT,
  );

  if (!success) {
    return new Response(
      JSON.stringify({
        error: "Rate limit exceeded Try again later",
        reset,
      }),
      {
        status: 429,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const cached = await redis.get<string>(key);
  if (cached) {
    return new Response(cached, {
      headers: { "Content-Type": "text/plain" },
    });
  }

  const result = await streamText({
    model: google(GEMINI_3_5_FLASH_LITE_MODEL),
    prompt: `Generate a detailed and engaging blog post based on this topic: ${prompt}. The output should be markdown with a title.`,
  });

  let final = "";
  for await (const chunk of result.textStream) {
    final += chunk;
  }
  await redis.set(key, final, { ex: 60 * 60 * 24 });

  return new Response(final, {
    headers: { "Content-Type": "text/plain" },
  });
  // return result.toTextStreamResponse();
}
