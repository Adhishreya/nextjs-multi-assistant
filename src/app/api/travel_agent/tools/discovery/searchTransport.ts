import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";
import {
  INVALID_TRAVEL_DATE_MESSAGE,
  validateTravelDate,
} from "../../guardrails/toolGuardrail.ts";

const searchTransportHandler = async (query: string) => {
  return await searchHandler(query);
};

const searchTransport = tool(
  async ({
    source,
    destination,
    date,
  }: {
    source: string;
    destination: string;
    date: string;
  }) => {
    if (!validateTravelDate(date)) {
      return INVALID_TRAVEL_DATE_MESSAGE;
    }

    return searchTransportHandler(
      `Search for transport options from ${source} to ${destination} on ${date}`,
    );
  },
  {
    name: "searchTransport",
    description: "Search available transport options.",
    schema: z.object({
      source: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .describe("The source location."),
      destination: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .describe("The destination location."),
      date: z
        .string()
        .describe(
          "Travel date in YYYY-MM-DD format. " +
            "Infer the next upcoming date using the current date context.",
        ),
    }),
  },
);

export default searchTransport;
