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
      transport: z.object({
        mode: z.string(),
        estimatedCost: z.number().describe("Estimated transport cost."),
      }),

      accommodation: z
        .object({
          name: z.string(),
          estimatedCost: z.number().describe("Estimated accommodation cost."),
        })
        .describe("Accommodation details."),

      activities: z
        .array(
          z.object({
            day: z.number().describe("Itinerary day number."),
            places: z.array(z.string()),
          }),
        )
        .describe("List of activities for each day."),
    }),
  },
);

export { createItinerary };
