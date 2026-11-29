import { tool } from "@langchain/core/tools";
import { z } from "zod";

const get_stock_price = tool(
  async ({ name }: { name: string }) => {
    const stockPrices: Record<string, number> = {
      TCS: 3718.0,
      infy: 4210.0,
    };

    return stockPrices[name.toUpperCase()] ??
      stockPrices[name] ??
      1000.0;
  },
  {
    name: "get_stock_price",
    description: "Get the stock price for a company ticker or name.",
    schema: z.object({
      name: z.string().describe("Stock name or ticker, for example TCS or infy"),
    }),
  }
);

export { get_stock_price };
