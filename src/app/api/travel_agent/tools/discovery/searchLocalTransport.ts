import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const searchLocalTransportHandler = async (query: string): Promise<string> => {
  return await searchHandler(query);
};

const searchLocalTransport = tool(
  async ({ query }: { query: string }) => {
    return searchLocalTransportHandler(query);
  },
  {
    name: "searchLocalTransport",
    description: "Search the web for information on local transportation.",
    schema: z.object({
      query: z.string().describe("The search query."),
    }),
  },
);

export default searchLocalTransport;
