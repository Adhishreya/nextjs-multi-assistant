import { config } from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { createReactAgent } from "@langchain/langgraph/prebuilt";

import searchTransport from "./tools/discovery/searchTransport.ts";
import searchAccommodation from "./tools/discovery/searchAccomodation.ts";
import { searchAttractions } from "./tools/discovery/searchAttractions.ts";
import searchLocalTransport from "./tools/discovery/searchLocalTransport.ts";
import { searchRestaurants } from "./tools/discovery/searchRestaurants.ts";
import { calculateBudget } from "./tools/planning/calculateBudget.ts";
import { createItinerary } from "./tools/planning/createItinerary.ts";
import { reviseItinerary } from "./tools/planning/reviseItenary.ts";
import { getWeather } from "./tools/research/getWeather.ts";
import { Redis } from "@upstash/redis";
import type { ConversionHistoryInterface } from "@/lib/requestInterface";
import { checkRateLimit } from "@/lib/rateLimit";
import { estimateConversationTokens } from "@/lib/tokenEstimate";
import {
  CONTEXT_SAFETY_LIMIT,
  GEMINI_3_5_FLASH_LITE_MODEL,
  MAX_OUTPUT_TOKENS,
  TRAVEL_AGENT_RATE_LIMIT,
  TRAVEL_AGENT_RECURSION_LIMIT,
} from "@/lib/constants";

config({ path: new URL("../../../../.env", import.meta.url) });

const model = new ChatGoogleGenerativeAI({
  model: GEMINI_3_5_FLASH_LITE_MODEL,
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  temperature: 0.3,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
});

const travelTools = [
  searchAccommodation,
  searchRestaurants,
  searchAttractions,
  searchTransport,
  searchLocalTransport,
  getWeather,
  calculateBudget,
  createItinerary,
  reviseItinerary,
];

// langraph runs the tools in loop until the stop condition is met. The stop condition is when the model returns a message that does not contain any tool calls. The model can call the tools multiple times to gather information and refine the itinerary.
const travelAgent = createReactAgent({
  llm: model,
  tools: travelTools,
  prompt: `You are a travel planning agent.
Understand the destination, duration, interests, budget, and transport preferences from the user's request.
If the user excludes any information, ask for it before proceeding, like destination, source, dates, and budget.
If a search returns no suitable results, explain the limitation and try reasonable alternatives.
Do not repeatedly call the same tool with identical inputs when no new information is available.
Do not invent prices, availability, locations, or travel information.
Prefer options that satisfy the user's budget and preferences.
Use tools to gather accommodation, attractions, restaurants, weather, and transport information.
Create an itinerary, calculate the budget, revise it when needed, and provide a clear day-by-day final plan.
Do not perform more than 2 loops for any tool. If the tool returns no results, explain the limitation and try reasonable alternatives.`,
  version: "v1",
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const promptText =
      typeof body.prompt === "string" ? body.prompt.trim() : "";
    const threadId =
      typeof body.threadId === "string" ? body.threadId.trim() : "";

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
    const identifier = `travel:${ip}:${threadId}`;

    const rateLimit = await checkRateLimit(
      identifier,
      TRAVEL_AGENT_RATE_LIMIT,
    );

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

    const messages = updatedMessages?.map(
      (entry: ConversionHistoryInterface) =>
        entry?.role === "assistant"
          ? new AIMessage(entry?.content)
          : new HumanMessage(entry?.content),
    );

    const result = await travelAgent.invoke(
      {
        messages: messages,
      },
      { recursionLimit: TRAVEL_AGENT_RECURSION_LIMIT },
    );

    const finalMessage = result.messages.at(-1);

    if (!finalMessage) {
      return Response.json(
        { error: "The travel agent returned no response." },
        { status: 500 },
      );
    }

    const updatedHistory = [
      ...history,
      { role: "user", content: promptText },
      { role: "assistant", content: String(finalMessage.content) },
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
