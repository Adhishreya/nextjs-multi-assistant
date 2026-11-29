import { config } from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, ToolMessage } from "@langchain/core/messages";
import { get_stock_price } from "./tools/stock_calculator.ts";
import { match } from "assert";

config({ path: new URL("../../../../.env", import.meta.url) });

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  temperature: 0.7,
  maxOutputTokens: 1024,
  maxRetries: 0,
});

const tools = [get_stock_price];
const modelWithTools = model.bindTools(tools);

try {
  console.log("Requesting Gemini response...");
  const prompt = new HumanMessage("What is the current TCS stock price?");
  const response = await modelWithTools.invoke([prompt], {
    signal: AbortSignal.timeout(30000),
  });

  if (response.tool_calls?.length) {
    console.log(
      "Gemini requested tool calls. Invoking tools...",
      response.tool_calls,
    );
    // response.tool_calls contains the arguments.
    const toolMessages: ToolMessage[] = [];

    for (const call of response.tool_calls) {
      const toolResult = await get_stock_price.invoke(call);
      console.log("Tool result:", toolResult);
      // the toolResult is a ToolMessage that can be passed back to Gemini for the final response.
      // and the tool_call_id it returns must match the tool_call_id in the original response.tool_calls array.
      toolMessages.push(toolResult as ToolMessage);
    }
    // Gemini uses that result to produce the final human-readable answer.
    const finalResponse = await modelWithTools.invoke(
      [prompt, response, ...toolMessages],
      { signal: AbortSignal.timeout(30000) },
    );

    console.log(finalResponse.content);
  } else {
    console.log(response.content);
  }
} catch (error) {
  console.error("Gemini request failed:", error);
  process.exitCode = 1;
}
