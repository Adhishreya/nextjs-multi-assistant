import { config } from "dotenv";
import { Redis } from "@upstash/redis";

import type { ConversionHistoryInterface } from "@/lib/requestInterface";
import { checkRateLimit } from "@/lib/rateLimit";
import { estimateConversationTokens } from "@/lib/tokenEstimate";
import {
  CONTEXT_SAFETY_LIMIT,
  GEMINI_3_5_FLASH_LITE_MODEL,
  MAX_OUTPUT_TOKENS,
  TRAVEL_AGENT_RATE_LIMIT,
} from "@/lib/constants";
import { runTravelAgent } from "./travelAgent";
import { validateInput } from "./guardrails/inputGuardrail";

config({ path: new URL("../../../../.env", import.meta.url) });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const promptText =
      typeof body.prompt === "string" ? body.prompt.trim() : "";
    const threadId =
      typeof body.threadId === "string" ? body.threadId.trim() : "";
    const sourceLocation =
      typeof body.sourceLocation === "string"
        ? body.sourceLocation.trim().slice(0, 200)
        : "";
    const locationAccessFailed = body.locationAccessFailed === true;

    if (!promptText) {
      return Response.json(
        { error: "A travel prompt is required." },
        { status: 400 },
      );
    }

    if (!threadId) {
      return Response.json(
        { error: "A travel thread ID is required." },
        { status: 400 },
      );
    }

    if (
      !process.env.UPSTASH_REDIS_REST_URL ||
      !process.env.UPSTASH_REDIS_REST_TOKEN
    ) {
      return Response.json(
        { error: "Upstash Redis environment variables are not configured" },
        { status: 500 },
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "global";
    const identifier = `travel:${ip}`;

    const rateLimit = await checkRateLimit(identifier, TRAVEL_AGENT_RATE_LIMIT);

    if (!rateLimit.success) {
      return Response.json(
        {
          error: "Rate limit exceeded. Try again later.",
          reset: rateLimit.reset,
        },
        { status: 429 },
      );
    }

    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });

    const key = `travel:thread:${threadId}`;

    const history =
      (await redis.get<Array<ConversionHistoryInterface>>(key)) || [];

    const updatedMessages = [
      ...history,
      { role: "user", content: promptText } as ConversionHistoryInterface,
    ];

    const estimatedPromptTokens = await estimateConversationTokens(
      updatedMessages,
      GEMINI_3_5_FLASH_LITE_MODEL,
    );

    if (estimatedPromptTokens + MAX_OUTPUT_TOKENS > CONTEXT_SAFETY_LIMIT) {
      return Response.json(
        {
          error: "Conversation is too long. Start a new conversation.",
        },
        { status: 413 },
      );
    }
    const inputCheck = validateInput(promptText);

    if (!inputCheck.allowed) {
      const guardrailResponse =
        inputCheck.message ?? "Please enter a valid travel-related request.";
      const updatedHistory = [
        ...history,
        { role: "user", content: promptText },
        { role: "assistant", content: guardrailResponse },
      ] as ConversionHistoryInterface[];

      await redis.set(key, updatedHistory, { ex: 60 * 60 * 24 });

      return Response.json({
        message: guardrailResponse,
        updatedHistory,
      });
    }
    
    const sourceQuestion =
      "I couldn't access your location. What city or location will you be traveling from?";
    const awaitingManualSource = history.at(-1)?.role === "assistant" &&
      history.at(-1)?.content === sourceQuestion;
    const effectiveSourceLocation = sourceLocation ||
      (awaitingManualSource ? promptText.slice(0, 200) : undefined);

    const finalResponse = locationAccessFailed && !effectiveSourceLocation
      ? sourceQuestion
      : await runTravelAgent(history, promptText, threadId, {
          sourceLocation: effectiveSourceLocation,
        });

    const updatedHistory = [
      ...history,
      { role: "user", content: promptText },
      { role: "assistant", content: finalResponse },
    ];

    await redis.set(key, updatedHistory, { ex: 60 * 60 * 24 });

    return Response.json({ updatedHistory });
  } catch (error) {
    console.error("Travel agent failed:", error);

    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Travel planning failed.",
      },
      { status: 500 },
    );
  }
}
