import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const searchTransportHandler = async (query: string) => {
  return await searchHandler(query);
};

const searchTransport = tool(
  async ({ query }: { query: string }) => {
    return searchTransportHandler(query);
  },
  {
    name: "searchTransport",
    description: "Search the web for information on transportation.",
    schema: z.object({
      query: z.string().describe("The search query."),
    }),
  },
);

export default searchTransport;
