import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";
import {
  INVALID_TRAVEL_DATE_MESSAGE,
  validateTravelDate,
} from "../../guardrails/toolGuardrail.ts";

const searchAttractionsHandler = async (query: string): Promise<string> => {
  return await searchHandler(query);
};

const searchAttractions = tool(
  async ({ destination, duration, date }: { destination: string; duration: string; date: string }) => {
    if (!validateTravelDate(date)) {
      return INVALID_TRAVEL_DATE_MESSAGE;
    }

    return searchAttractionsHandler(`Search for attractions and events in ${destination} for ${duration} days on ${date}`);
  },
  {
    name: "searchAttractions",
    description: "Search the web for information on attractions.",
    schema: z.object({
      destination: z.string().trim().min(1).max(200).describe("The destination location."),
      duration: z.string().trim().min(1).max(200).describe("The duration of the stay."),
      date: z.string().trim().min(1).max(200).describe("The travel date."),
    }),
  },
);

export { searchAttractions };
