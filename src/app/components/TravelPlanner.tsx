"use client";

import { FormEvent, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function TravelPlanner() {
  const [prompt, setPrompt] = useState("");
  const [itinerary, setItinerary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!prompt.trim()) return;

    setLoading(true);
    setError("");
    setItinerary("");

    try {
      const response = await fetch("/api/travel_agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Could not generate the itinerary.");
      }

      setItinerary(await response.text());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not generate the itinerary.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold text-zinc-950">AI Travel Planner</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Describe your destination, dates, interests, budget, and preferences.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Plan a 5-day trip to Paris for a couple, with museums, local food, and a medium budget."
          rows={5}
          className="w-full resize-y rounded-xl border border-zinc-300 px-4 py-3 text-zinc-950 outline-none focus:border-zinc-900"
        />

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="rounded-lg bg-zinc-950 px-5 py-2.5 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Planning trip..." : "Create itinerary"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {itinerary && (
        <article className="prose prose-zinc mt-6 max-w-none border-t border-zinc-200 pt-6">
          <ReactMarkdown>{itinerary}</ReactMarkdown>
        </article>
      )}
    </section>
  );
}
