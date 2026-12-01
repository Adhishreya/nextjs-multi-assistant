import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const searchAccommodationHandler = async (query: string) => {
  return await searchHandler(query);
};

const searchAccommodation = tool(
  async ({ query }: { query: string }) => {
    return searchAccommodationHandler(query);
  },
  {
    name: "searchAccommodation",
    description: "Search the web for information on accommodations.",
    schema: z.object({
      query: z.string().describe("The search query."),
    }),
  },
);

export default searchAccommodation;
