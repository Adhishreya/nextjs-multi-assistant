"use client";

import { useCompletion } from "@ai-sdk/react";
import ReactMarkdown from "react-markdown";

export default function BlogGenerator() {
  const {
    completion,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    complete,
  } = useCompletion({
    api: "/api/generate-blog",
    streamProtocol: "text",
  });

  return (
    <section className="mx-auto w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-xl shadow-slate-900/[0.06]">
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 px-6 py-9 text-white sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 size-64 rounded-full bg-rose-400/10 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08] text-amber-200 shadow-inner">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-7">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
              <path d="m15 5 4 4" />
            </svg>
          </span>
          <div>
            <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-amber-200/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-100">
              AI writing studio
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Blog Generator</h1>
            <p className="mt-1 text-sm leading-6 text-slate-300">Turn a spark of an idea into a clear, engaging first draft.</p>
          </div>
        </div>
      </div>

      <div className="space-y-6 bg-slate-50/70 p-5 sm:p-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-950">What should we write about?</h2>
            <p className="mt-1 text-sm text-slate-500">Add a topic, angle, or working title to get started.</p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <input
              value={input}
              onChange={handleInputChange}
              placeholder="e.g. A beginner’s guide to sustainable travel"
              aria-label="Blog topic"
              className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50/60 px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  complete(e.currentTarget.value);
                }
              }}
            />
            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-500/20 disabled:cursor-not-allowed disabled:bg-slate-400"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Generating…
                </>
              ) : (
                <>
                  Generate draft
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </>
              )}
            </button>
          </form>
          <p className="mt-3 text-xs text-slate-500">Your result is a starting point—review and make it your own.</p>
        </div>

        {error && (
          <p className="rounded-2xl border border-red-200 bg-white px-5 py-4 text-sm text-red-700 shadow-sm" role="alert">
            {error.message}
          </p>
        )}

        <div className="min-h-64 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          {completion ? (
            <div className="prose prose-slate max-w-none prose-headings:tracking-tight prose-a:text-amber-700 prose-blockquote:border-amber-300 prose-strong:text-slate-900">
              <ReactMarkdown>{completion}</ReactMarkdown>
            </div>
          ) : isLoading ? (
            <div className="mx-auto flex min-h-52 max-w-sm flex-col items-center justify-center text-center" role="status" aria-live="polite">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                <span className="size-5 animate-spin rounded-full border-2 border-amber-200 border-t-amber-700" />
              </span>
              <p className="mt-4 text-sm font-semibold text-slate-900">Crafting your first draft</p>
              <p className="mt-1 text-sm text-slate-500">A little inspiration is on its way.</p>
            </div>
          ) : (
            <div className="mx-auto flex min-h-52 max-w-sm flex-col items-center justify-center text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-6">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
                  <path d="M8 7h8M8 11h6" />
                </svg>
              </span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">Your article will appear here</h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">Enter a topic above and generate a draft to bring your idea to life.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
