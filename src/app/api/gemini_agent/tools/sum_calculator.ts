import { tool } from "@langchain/core/tools";
import { z } from "zod";

const get_sum = tool(
  async ({ num1,num2 }: { num1: number; num2: number }) => {
    return num1 + num2;
  },
  {
    name: "get_sum",
    description: "Get the sum of two numbers.",
    schema: z.object({
      num1: z.number().describe("First number"),
      num2: z.number().describe("Second number"),
    }),
  }
);

export { get_sum };