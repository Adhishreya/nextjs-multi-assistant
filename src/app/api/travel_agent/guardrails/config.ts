export const GUARDRAILS_CONFIG = {
  maxInputLength: 5000,
  maxExecutionTime: 60_000,
  allowedTools: [
    "searchAccommodation",
    "searchAttractions",
    "searchRestaurants",
    "searchTransport",
    "searchLocalTransport",
    "getWeather",
    "calculateBudget",
    "createItinerary",
    "reviseItinerary",
  ],
};