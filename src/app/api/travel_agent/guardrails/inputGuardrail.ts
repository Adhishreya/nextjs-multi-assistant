import { GUARDRAILS_CONFIG } from "./config";

const validateInput = (
  input: string,
): { allowed: boolean; message?: string } => {
  const { maxInputLength } = GUARDRAILS_CONFIG;

  if (typeof input !== "string") {
    return {
      allowed: false,
      message: "Please enter a travel-related request.",
    };
  }

  const normalizedInput = input.trim();

  if (!normalizedInput) {
    return {
      allowed: false,
      message: "Please enter a travel-related request.",
    };
  }

  if (input.length > maxInputLength) {
    return { allowed: false, message: "Your request is too long." };
  }

  if (/^\d+(?:[\s.,/-]+\d+)*$/.test(normalizedInput)) {
    return {
      allowed: false,
      message: "Please describe your travel request in words.",
    };
  }

  const looksLikeUrl =
    /^https?:\/\/\S+$/i.test(normalizedInput) ||
    /^www\.\S+$/i.test(normalizedInput);

  if (looksLikeUrl) {
    try {
      const url = new URL(
        /^https?:\/\//i.test(normalizedInput)
          ? normalizedInput
          : `https://${normalizedInput}`,
      );

      if (url.protocol === "http:" || url.protocol === "https:") {
        return {
          allowed: false,
          message:
            "Looks like there has been a mistake in your request. Please describe what you need instead of entering only a URL.",
        };
      }
    } catch {
      // Continue validation; malformed URL text is handled by the agent guardrail.
      return {
        allowed: false,
        message:
          "Looks like there has been a mistake in your request. Please describe what you need instead of entering only a URL.",
      };
    }
  }

  return { allowed: true };
};

export { validateInput };
