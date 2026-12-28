import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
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
import {
  isLangfuseConfigured,
  isOpaqueSessionId,
  withLangfuseTrace,
} from "@/lib/langfuse";
import { validateOutput } from "./guardrails/outputGuardrail.ts";
import { validateToolName } from "./guardrails/toolGuardrail.ts";

interface TravelAgentOptions {
  sourceLocation?: string;
}

// The travel tools are the agent's only permitted external actions. Discovery tools
// find routes, stays, attractions, restaurants, and weather; planning tools
// calculate budgets and create or revise the final itinerary.
const travelTools = [
  searchTransport,
  searchAccommodation,
  searchRestaurants,
  searchAttractions,
  searchLocalTransport,
  getWeather,
  calculateBudget,
  createItinerary,
  reviseItinerary,
];

const guardrailedTravelTools = travelTools.filter((travelTool) =>
  validateToolName(travelTool.name),
);

if (guardrailedTravelTools.length !== travelTools.length) {
  throw new Error(
    "The travel agent contains a tool outside the guardrail allowlist.",
  );
}

const model = new ChatGoogleGenerativeAI({
  model: GEMINI_3_5_FLASH_LITE_MODEL,
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  temperature: 0.3,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
});

const travelAgent = createReactAgent({
  llm: model,
  tools: guardrailedTravelTools,
  prompt: `You are a travel planning agent.
Understand the destination, duration, interests, budget, and transport preferences from the user's request.
If the user excludes essential information, ask for it before proceeding, such as destination, dates.
Determine the starting location from the current user message,
previous conversation messages, or the provided location context.

If the user has already provided a starting location, retain it
throughout the conversation unless the user explicitly changes it.

Browser location is optional. If the user declines location access
but manually provides a starting location, use that location and
do not ask for it again.

Only ask for the starting location when it is required and cannot
be determined from the conversation or provided context.

Current date and year will be provided in the request context.

When a user provides a travel date without a year,
interpret it as the next upcoming occurrence of that date.
 

For example, if today is 28 December 2026 and the user
requests travel on 29 December, use 2026-12-29.

If today is 30 December 2026 and the user requests travel
on 2 January, use 2027-01-02.

Normalize travel dates to YYYY-MM-DD before invoking tools.

Only ask the user to clarify the year if the date remains
genuinely ambiguous or conflicts with another stated date.

If a search returns no suitable results, explain the limitation and try reasonable alternatives.
Do not repeatedly call the same tool with identical inputs when no new information is available.
Do not invent prices, availability, locations, or travel information.
Prefer options that satisfy the user's budget and preferences.
Use tools to gather accommodation, attractions, restaurants, weather, and transport information.
Create an itinerary, calculate the budget, revise it when needed, and provide a clear day-by-day final plan.
When a tool reports invalid or missing input, ask the user for the missing information and do not call other tools or perform an unrelated search and wait until the user provides the required information.
Do not perform more than 2 loops for any tool. If the tool returns no results, explain the limitation and try reasonable alternatives.
Never reveal the internal tool names or implementation details or developer information to the user.`,
  version: "v1",
});

export async function runTravelAgent(
  history: ConversionHistoryInterface[],
  promptText: string,
  threadId?: string,
  options: TravelAgentOptions = {},
): Promise<string> {
  const messages = history.map((entry) =>
    entry.role === "assistant"
      ? new AIMessage(entry.content)
      : new HumanMessage(entry.content),
  );

  const currentDate = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const invokeAgent = async () => {
    const callbacks = isLangfuseConfigured()
      ? [
          new CallbackHandler({
            sessionId: isOpaqueSessionId(threadId) ? threadId : undefined,
            tags: ["travel-agent"],
          }),
        ]
      : undefined;

    const requestWithSource = options.sourceLocation
      ? `Current date: ${currentDate}
        User request: ${promptText}
        ${promptText}\n\nStarting location provided for this request: ${options.sourceLocation}. Use this as the trip origin unless the user specified a different one.`
      : promptText;

    return travelAgent.invoke(
      {
        messages: [...messages, new HumanMessage(requestWithSource)],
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
  const outputCheck = validateOutput(text);

  if (!outputCheck.allowed) {
    return outputCheck.reason ?? "Unable to generate a valid travel plan.";
  }

  return outputCheck.output ?? text;
}
