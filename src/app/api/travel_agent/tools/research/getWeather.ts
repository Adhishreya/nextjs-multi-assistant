import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchHandler } from "../libs/searchHandler.ts";

const getWeatherHandler = async (location: string) => {
  return await searchHandler(location);
};

const getWeather = tool(
  async ({ location }: { location: string }) => {
    return getWeatherHandler(location);
  },
  {
    name: "getWeather",
    description: "Get the weather information for a specific location.",
    schema: z.object({
      location: z.string().describe("The location for which to get weather information."),
    }),
  },
);

export { getWeather };