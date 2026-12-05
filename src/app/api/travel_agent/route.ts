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
import { version } from "process";
import { Redis } from "@upstash/redis";
import { ConversionHistoryInterface } from "@/requestInterface.ts";

config({ path: new URL("../../../../.env", import.meta.url) });

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  temperature: 0.3,
  maxOutputTokens: 2048,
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
If the user excludes any information, ask for it before proceeding , like destination, source, dates, budget.
If a search returns no suitable results, explain the limitation and try reasonable alternatives.
Do not repeatedly call the same tool with identical inputs when no new information is available.
Do not invent prices, availability, locations or travel information.
Prefer options that satisfy the user's budget and preferences.
Use tools to gather accommodation, attractions, restaurants, weather, and transport information.
Create an itinerary, calculate the budget, revise it when needed, and provide a clear day-by-day final plan.
Do not invent prices or availability. Mark uncertain information clearly.Do not perform more than 2 loops for any tool. If the tool returns no results, explain the limitation and try reasonable alternatives.`,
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

    const key = `travel:thread:${threadId}`;

    const history =
      (await redis.get<Array<ConversionHistoryInterface>>(key)) || [];

    const messages = history?.map((entry: ConversionHistoryInterface) =>
      entry?.role === "assistant"
        ? new AIMessage(entry?.content)
        : new HumanMessage(entry?.content),
    );
    const result = await travelAgent.invoke(
      {
        messages: [
          ...messages,
          new HumanMessage(promptText),
        ],
      },
      { recursionLimit: 25 },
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

    return Response.json(
      { updatedHistory },
      {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      },
    );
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
