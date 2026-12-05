import { GoogleGenAI } from "@google/genai";
import { ConversionHistoryInterface } from "./requestInterface";

export async function estimateConversationTokens(
  messages: ConversionHistoryInterface[],
  model = "gemini-3.5-flash-lite",
): Promise<number> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  });

  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  const result = await ai.models.countTokens({
    model,
    contents,
  });

  return result.totalTokens ?? 0;
}
