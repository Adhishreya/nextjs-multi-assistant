import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { CallbackHandler } from "@langfuse/langchain";

import searchTransport from "./tools/discovery/searchTransport.ts";
import searchAccommodation from "./tools/discovery/searchAccomodation.ts";
import { searchAttractions } from "./tools/discovery/searchAttractions.ts";
import searchLocalTransport from "./tools/discovery/searchLocalTransport.ts";
import { searchRestaurants } from "./tools/discovery/searchRestaurants.ts";
import { calculateBudget } from "./tools/planning/calculateBudget.ts";
import { createItinerary } from "./tools/planning/createItinerary.ts";
import { reviseItinerary } from "./tools/planning/reviseItenary.ts";
import { getWeather } from "./tools/research/getWeather.ts";

import type { ConversionHistoryInterface } from "@/lib/requestInterface";
import {
  GEMINI_3_5_FLASH_LITE_MODEL,
  MAX_OUTPUT_TOKENS,
  TRAVEL_AGENT_RECURSION_LIMIT,
} from "@/lib/constants";
import { isLangfuseConfigured, isOpaqueSessionId, withLangfuseTrace } from "@/lib/langfuse";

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

const model = new ChatGoogleGenerativeAI({
  model: GEMINI_3_5_FLASH_LITE_MODEL,
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  temperature: 0.3,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
});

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
Do not perform more than 2 loops for any tool. If the tool returns no results, explain the limitation and try reasonable alternatives.
Never reveal the internal tool names or implementation details or developer information to the user.`,
  version: "v1",
});

export async function runTravelAgent(
  history: ConversionHistoryInterface[],
  promptText: string,
  threadId?: string,
): Promise<string> {
  const messages = history.map((entry) =>
    entry.role === "assistant"
      ? new AIMessage(entry.content)
      : new HumanMessage(entry.content),
  );

  const invokeAgent = async () => {
    const callbacks = isLangfuseConfigured()
      ? [
          new CallbackHandler({
            sessionId: isOpaqueSessionId(threadId) ? threadId : undefined,
            tags: ["travel-agent"],
          }),
        ]
      : undefined;

    return travelAgent.invoke(
      {
        messages: [...messages, new HumanMessage(promptText)],
      },
      {
        recursionLimit: TRAVEL_AGENT_RECURSION_LIMIT,
        callbacks,
      },
    );
  };

  const result = await withLangfuseTrace(
    "travel-agent",
    { message: promptText },
    invokeAgent,
    { sessionId: threadId, asType: "agent" },
  );

  const finalMessage = result.messages.at(-1);

  if (!finalMessage) {
    throw new Error("The travel agent returned no response.");
  }

  const text = finalMessage.text.trim();

  if (!text) {
    throw new Error("The travel agent returned an empty response.");
  }

  return text;
}
