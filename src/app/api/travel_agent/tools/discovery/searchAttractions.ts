import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const searchAttractionsHandler = async (query: string): Promise<string> => {
  return await searchHandler(query);
};

const searchAttractions = tool(
  async ({ query }: { query: string }) => {
    return searchAttractionsHandler(query);
  },
  {
    name: "searchAttractions",
    description: "Search the web for information on attractions.",
    schema: z.object({
      query: z.string().describe("The search query."),
    }),
  },
);

export { searchAttractions };
