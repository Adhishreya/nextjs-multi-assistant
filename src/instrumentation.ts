let registration: Promise<void> | undefined;

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  registration ??= (async () => {
    const [
      { isLangfuseConfigured, maskSensitiveTraceData },
      { NodeSDK },
      { LangfuseSpanProcessor },
    ] = await Promise.all([
      import("@/lib/langfuse"),
      import("@opentelemetry/sdk-node"),
      import("@langfuse/otel"),
    ]);

    if (!isLangfuseConfigured()) {
      return;
    }

    const sdk = new NodeSDK({
      spanProcessors: [
        new LangfuseSpanProcessor({
          publicKey: process.env.LANGFUSE_PUBLIC_KEY,
          secretKey: process.env.LANGFUSE_SECRET_KEY,
          baseUrl: process.env.LANGFUSE_BASE_URL ?? process.env.LANGFUSE_HOST,
          // Serverless functions can freeze shortly after returning a response.
          exportMode: "immediate",
          mask: ({ data }) => maskSensitiveTraceData(data),
        }),
      ],
    });

    sdk.start();
  })();

  await registration;
}