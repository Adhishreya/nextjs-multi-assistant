import { config } from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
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

const travelAgent = createReactAgent({
  llm: model,
  tools: travelTools,
  prompt: `You are a travel planning agent.
Follow this workflow:
1. Understand destination, duration, interests, budget, and transport preferences.
2. Gather accommodation, attractions, restaurants, weather, and local transport information using tools.
3. Create an initial itinerary with createItinerary.
4. Calculate the projected budget with calculateBudget.
5. Revise the itinerary using reviseItinerary when needed.
6. Produce the final answer with a day-by-day itinerary, accommodation, transport, attractions, dining, weather, and budget.
Do not invent prices or availability. Mark uncertain information clearly.`,
  version: "v1",
});

try {
  const prompt = new HumanMessage(
    "Please help me plan a trip to Paris for 5 days, including sightseeing, accommodation, local transport, weather, restaurants, and a budget.",
  );

  const result = await travelAgent.invoke({ messages: [prompt] });
  const finalMessage = result.messages.at(-1);

  if (finalMessage instanceof AIMessage) {
    console.log(finalMessage.content);
  } else {
    console.log(finalMessage?.content);
  }
} catch (error) {
  console.error("Travel agent failed:", error);
  process.exitCode = 1;
}
