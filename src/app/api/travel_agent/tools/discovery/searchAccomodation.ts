import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";
import {
  INVALID_TRAVEL_DATE_MESSAGE,
  validateTravelDate,
} from "../../guardrails/toolGuardrail.ts";

const searchAccommodationHandler = async (query: string) => {
  return await searchHandler(query);
};

const searchAccommodation = tool(
  async ({ duration, destination, date }: { duration: string; destination: string; date: string }) => {
    if (!validateTravelDate(date)) {
      return INVALID_TRAVEL_DATE_MESSAGE;
    }

    return searchAccommodationHandler(`Search for accommodations for ${duration} days in ${destination} on ${date}`);
  },
  {
    name: "searchAccommodation",
    description: "Search the web for information on accommodations.",
    schema: z.object({
      duration: z.string().trim().min(1).max(200).describe("The duration of the stay."),
      destination: z.string().trim().min(1).max(200).describe("The destination location."),
      date: z.string().trim().min(1).max(200).describe("The travel date."),
    }),
  },
);

export default searchAccommodation;
