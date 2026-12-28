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
  const locationAttemptedRef = useRef(false);
  const startingLocationRef = useRef<string | null>(null);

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
      let locationAccessFailed = false;

      if (!startingLocationRef.current) {
        try {
          const position = await new Promise<GeolocationPosition>(
            (resolve, reject) => {
              if (!navigator.geolocation) {
                reject(new Error("Geolocation is unavailable."));
                return;
              }

              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 300000,
              });
            },
          );

          const { latitude, longitude } = position.coords;

          const reverseGeocodeResponse = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${latitude}&lon=${longitude}`,
          );

          if (!reverseGeocodeResponse.ok) {
            throw new Error(
              `Reverse geocoding failed: ${reverseGeocodeResponse.status}`,
            );
          }

          const locationData = await reverseGeocodeResponse.json();
          const address = locationData?.address ?? {};

          const city =
            address.city ??
            address.town ??
            address.village ??
            address.municipality ??
            address.county;

          const region = address.state ?? address.region;
          const country = address.country;

          const readableLocation = [city, region, country]
            .filter(
              (part, index, parts) => part && parts.indexOf(part) === index,
            )
            .join(", ");

          if (!readableLocation) {
            throw new Error("No readable location returned.");
          }

          startingLocationRef.current = readableLocation;
        } catch (locationError) {
          locationAccessFailed = true;
        }
      }
      const response = await fetch("/api/travel_agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          threadId: threadIdRef.current,
          sourceLocation: startingLocationRef.current,
          locationAccessFailed,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || "Could not generate the travel plan.");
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
    <section className="mx-auto w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-xl shadow-slate-900/[0.06]">
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950 px-6 py-8 text-white sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full bg-rose-400/20 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08] text-rose-200 shadow-inner">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-7"
            >
              <path d="M22 2 11 13" />
              <path d="m22 2-7 20-4-9-9-4Z" />
            </svg>
          </span>
          <div>
            <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-rose-200/20 bg-rose-200/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-100">
              Your personal trip planner
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              AI Travel Planner
            </h1>
            <p className="mt-1 text-sm leading-6 text-slate-300">
              Build an itinerary, then keep refining it as your plans take
              shape.
            </p>
          </div>
        </div>
      </div>

      <div className="flex max-h-[560px] min-h-80 flex-col gap-5 overflow-y-auto bg-slate-50/70 px-5 py-6 sm:px-8">
        {messages.length === 0 && !loading && (
          <div className="my-auto flex min-h-60 flex-col items-center justify-center text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-7"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
              </svg>
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Where would you like to go?
            </h2>
            <p className="mt-1 max-w-sm text-sm leading-5 text-slate-500">
              Tell your planner the destination, dates, and what kind of trip
              you have in mind.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
                A long weekend in Kyoto
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
                Family road trip in California
              </span>
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[85%] ${
                message.role === "user"
                  ? "rounded-br-md bg-indigo-600 text-white"
                  : "rounded-bl-md border border-slate-200 bg-white text-slate-950"
              }`}
            >
              {message.role === "assistant" ? (
                <div className="prose prose-slate max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0 prose-headings:tracking-tight prose-a:text-indigo-700 prose-strong:text-slate-900">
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
            <div
              className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm"
              role="status"
              aria-live="polite"
            >
              <span className="size-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
              Planning your trip…
            </div>
          </div>
        )}

        {error && (
          <p
            className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700 shadow-sm"
            role="alert"
          >
            {error}
          </p>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Share a destination, dates, or the kind of trip you’re dreaming of…"
            rows={3}
            disabled={loading}
            className="w-full resize-y rounded-2xl border border-slate-300 bg-slate-50/60 px-4 pb-14 pt-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-50"
          />

          <button
            type="submit"
            aria-label={loading ? "Planning itinerary" : "Create itinerary"}
            title={loading ? "Planning itinerary" : "Create itinerary"}
            disabled={loading || !prompt.trim()}
            className="absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-all hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-white"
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
