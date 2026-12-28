import { GUARDRAILS_CONFIG } from "./config";

export const INVALID_TRAVEL_DATE_MESSAGE =
  "Please provide a valid future travel date.";

export function validateToolName(toolName: string) {
  return GUARDRAILS_CONFIG.allowedTools.includes(toolName);
}

export function validateTravelDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return parsedDate >= today;
}