import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const createItineraryHandler = async (
  destination: string,
  days: number,
): Promise<string> => {
  // Implement your itinerary creation logic here
  return await searchHandler(destination);
};

const createItinerary = tool(
  async ({ destination, days }: { destination: string; days: number }) => {
    return createItineraryHandler(destination, days);
  },
  {
    name: "createItinerary",
    description:
      "Create a travel itinerary for a given destination and number of days.",
    schema: z.object({
      destination: z.string().describe("The travel destination."),
      days: z.number().describe("Number of days for the itinerary."),
    }),
  },
);

export { createItinerary };
