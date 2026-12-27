import { SEARCH_API_RATE_LIMIT } from "@/lib/constants";
import { checkRateLimit } from "@/lib/rateLimit";
import { google } from "@ai-sdk/google";
import { extractTool, searchTool } from "@parallel-web/ai-sdk-tools";
import { generateText } from "ai";
import { withLangfuseTrace } from "@/lib/langfuse";

export async function POST(req: Request) {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const prompt =
    typeof body === "object" && body !== null && "prompt" in body &&
    typeof body.prompt === "string"
      ? body.prompt.trim()
      : "";

  if (!prompt) {
    return Response.json({ error: "A search prompt is required." }, { status: 400 });
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("GOOGLE_GENERATIVE_AI_API_KEY is not configured");
    return Response.json({ error: "Search service unavailable." }, { status: 500 });
  }

  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    console.error("Upstash Redis environment variables are not configured");
    return Response.json({ error: "Search service unavailable." }, { status: 500 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  try {
    const { success, reset } = await checkRateLimit(
      `search:${ip}`,
      SEARCH_API_RATE_LIMIT,
    );

    if (!success) {
      return Response.json(
        {
          error: "Too many search requests. Please try again shortly.",
          reset,
        },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(0, Math.ceil((reset - Date.now()) / 1000))) },
        },
      );
    }

    const { text } = await withLangfuseTrace(
      "web-search",
      { query: prompt },
      async () => {
        const result = await generateText({
          model: google("gemini-3.5-flash-lite"),
          tools: {
            google_search: google.tools.googleSearch({}),
            webSearch: searchTool,
            webExtract: extractTool,
          },
          prompt,
          experimental_telemetry: {
            isEnabled: true,
            recordInputs: false,
            recordOutputs: false,
            functionId: "web-search",
          },
        });
        return { text: result.text };
      },
    );

    return new Response(text, {
      headers: { "Content-Type": "text/plain" },
    });
  } catch (error) {
    console.error("Search request failed:", error);
    return Response.json({ error: "Search service unavailable." }, { status: 500 });
  }
}
