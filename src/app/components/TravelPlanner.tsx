"use client";

import { ConversionHistoryInterface } from "@/lib/requestInterface";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function TravelPlanner() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ConversionHistoryInterface[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const threadIdRef = useRef(
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `thread-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || loading) return;

    setLoading(true);
    setError("");
    setMessages((current) => [
      ...current,
      { role: "user", content: trimmedPrompt },
    ]);
    setPrompt("");

    try {
      const response = await fetch("/api/travel_agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          threadId: threadIdRef.current,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || "Could not generate the itinerary.");
      }

      if (!Array.isArray(data?.updatedHistory)) {
        throw new Error("The travel agent returned an invalid response.");
      }

      setMessages(data.updatedHistory as ConversionHistoryInterface[]);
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

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <section className="w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-200 px-6 py-5">
        <h1 className="text-2xl font-semibold text-zinc-950">
          AI Travel Planner
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Plan a trip and continue refining it in this conversation.
        </p>
      </div>

      <div className="flex max-h-[520px] min-h-72 flex-col gap-5 overflow-y-auto px-6 py-5">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                message.role === "user"
                  ? "rounded-br-md bg-zinc-950 text-white"
                  : "rounded-bl-md border border-zinc-200 bg-zinc-50 text-zinc-950"
              }`}
            >
              {message.role === "assistant" ? (
                <div className="prose prose-zinc max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0">
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-500">
              <span className="size-3 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700" />
              Planning your trip...
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-zinc-200 p-4">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Plan a 5-day solo trip to Paris..."
            rows={3}
            disabled={loading}
            className="w-full resize-y rounded-2xl border border-zinc-300 px-4 pb-14 pt-3 text-zinc-950 outline-none transition-colors focus:border-zinc-900 disabled:bg-zinc-50"
          />

          <button
            type="submit"
            aria-label={loading ? "Planning itinerary" : "Create itinerary"}
            title={loading ? "Planning itinerary" : "Create itinerary"}
            disabled={loading || !prompt.trim()}
            className="absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-full bg-zinc-950 text-white transition-all hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-100"
          >
            {loading ? (
              <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M12 19V5" />
                <path d="m5 12 7-7 7 7" />
              </svg>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
