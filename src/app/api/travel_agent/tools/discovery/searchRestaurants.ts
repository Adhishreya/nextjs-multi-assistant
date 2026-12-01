import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const searchRestaurantsHandler = async (query: string): Promise<string> => {
  return await searchHandler(query);
};

const searchRestaurants = tool(
  async ({ query }: { query: string }) => {
    return searchRestaurantsHandler(query);
  },
  {
    name: "searchRestaurants",
    description: "Search the web for information on restaurants.",
    schema: z.object({
      query: z.string().describe("The search query."),
    }),
  },
);

export { searchRestaurants };
