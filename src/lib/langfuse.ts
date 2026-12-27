import { propagateAttributes, startActiveObservation } from "@langfuse/tracing";

export function isLangfuseConfigured(): boolean {
  return Boolean(
    process.env.LANGFUSE_PUBLIC_KEY &&
      process.env.LANGFUSE_SECRET_KEY &&
      (process.env.LANGFUSE_BASE_URL || process.env.LANGFUSE_HOST),
  );
}

export function isOpaqueSessionId(value?: string): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      ),
  );
}

function redactString(value: string): string {
  return value
    .replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      "[REDACTED_EMAIL]",
    )
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, "[REDACTED_CARD]")
    .replace(
      /(?<!\w)(?:\+?\d{1,3}[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?!\w)/g,
      "[REDACTED_PHONE]",
    )
    .replace(
      /\b(?:sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{30,})\b/g,
      "[REDACTED_KEY]",
    );
}

export function maskSensitiveTraceData(value: unknown): unknown {
  if (typeof value === "string") {
    return redactString(value);
  }

  if (Array.isArray(value)) {
    return value.map(maskSensitiveTraceData);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        maskSensitiveTraceData(item),
      ]),
    );
  }

  return value;
}

interface TraceOptions {
  sessionId?: string;
  asType?: "agent" | "span";
}

export async function withLangfuseTrace<T>(
  name: string,
  input: unknown,
  task: () => Promise<T>,
  options: TraceOptions = {},
): Promise<T> {
  if (!isLangfuseConfigured()) {
    return task();
  }

  const sessionId = isOpaqueSessionId(options.sessionId)
    ? options.sessionId
    : undefined;

  return propagateAttributes(
    {
      traceName: name,
      sessionId,
      environment:
        process.env.NODE_ENV === "production" ? "production" : "development",
      metadata: { feature: name },
    },
    () =>
      startActiveObservation(
        name,
        async (observation) => {
          observation.update({ input: maskSensitiveTraceData(input) });

          try {
            const output = await task();
            observation.update({ output: maskSensitiveTraceData(output) });
            return output;
          } catch (error) {
            observation.update({
              level: "ERROR",
              statusMessage: "Request failed. See server logs for details.",
            });
            throw error;
          }
        },
        { asType: options.asType ?? "span" },
      ),
  );
}