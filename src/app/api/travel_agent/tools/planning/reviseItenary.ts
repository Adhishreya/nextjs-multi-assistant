import { tool } from "@langchain/core/tools";
import { z } from "zod";

const reviseItineraryHandler = async (
  itinerary: string,
  preferences: string
): Promise<string> => {
  return `Revised itinerary based on preferences: ${preferences}\n\nOriginal itinerary:\n${itinerary}`;
};

const reviseItinerary = tool(
  async ({ itinerary, preferences }: { itinerary: string; preferences: string }) => {
    return reviseItineraryHandler(itinerary, preferences);
  },
  {
    name: "reviseItinerary",
    description: "Revise an itinerary based on user preferences.",
    schema: z.object({
      itinerary: z.string().describe("The current itinerary to be revised."),
      preferences: z
        .string()
        .describe("User preferences for revising the itinerary."),
    }),
  }
);

export { reviseItinerary };
