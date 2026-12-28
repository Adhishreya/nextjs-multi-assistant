export function validateOutput(output: unknown): {
  allowed: boolean;
  reason?: string;
  output?: string;
} {
  if (typeof output !== "string" || !output.trim()) {
    return {
      allowed: false,
      reason: "Unable to generate a valid travel plan.",
    };
  }

  return {
    allowed: true,
    output,
  };
}
