"use client";

import { useState } from "react";
import CountUp from "react-countup";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Code2,
  FileCode2,
  FolderGit2,
  GitBranch,
  LoaderCircle,
  Search,
  Sparkles,
} from "lucide-react";

interface RepositoryCard {
  label: string;
  value: number;
}

// 1. Define the TypeScript interface matching your backend stats shape
// interface RepoStats {
//   totalFiles: Record<string, Record<string, number>>;
//   components: Record<string, Record<string, number>>;
//   hooks: Record<string, Record<string, number>>;
//   apiRoutes: Record<string, Record<string, number>>;
//   tests: Record<string, Record<string, number>>;
//   configFiles: Record<string, Record<string, number>>;
// }

// interface MetricsStats {
//   averageComponentSize: Record<string, Record<string, number>>;
//   numberOfUseEffects: Record<string, Record<string, number>>;
//   maxComponentSize: Record<string, Record<string, number>>;
//   contextProviders: Record<string, Record<string, number>>;
// }

interface RenderGridProps {
  cardsObject: Record<string, Record<string, number>> | null;
  heading: string;
  description: string;
  icon: typeof FileCode2;
}

type AnalysisStage = "idle" | "cloning" | "transforming" | "complete";

const statAccentClasses = [
  "bg-violet-50 text-violet-700",
  "bg-sky-50 text-sky-700",
  "bg-emerald-50 text-emerald-700",
  "bg-amber-50 text-amber-700",
];

function RenderGrid({
  cardsObject,
  heading,
  description,
  icon: Icon,
}: RenderGridProps) {
  if (!cardsObject || Object.keys(cardsObject).length === 0) return null;

  const cards: RepositoryCard[] = Object.entries(cardsObject).flatMap(
    ([key, values]) => {
      const entry = Object.entries(values)[0];
      return entry ? [{ label: entry[0] || key, value: entry[1] }] : [];
    },
  );

  if (cards.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-semibold text-slate-950">{heading}</h3>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => (
          <article
            key={card.label}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:bg-white"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-600">
                {card.label}
              </span>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${statAccentClasses[index % statAccentClasses.length]}`}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
            </div>
            <CountUp
              className="mt-4 block text-3xl font-semibold tracking-tight text-slate-950"
              end={card.value}
              duration={1.2}
              separator=","
            />
          </article>
        ))}
      </div>
    </section>
  );
}

const stages: { id: Exclude<AnalysisStage, "idle">; label: string }[] = [
  { id: "cloning", label: "Inspect repository" },
  { id: "transforming", label: "Prepare migration" },
  { id: "complete", label: "Review results" },
];

export default function Migrate() {
  // 2. Track traditional loading, error, and stats state manually
  const [stats, setStats] = useState<Record<
    string,
    Record<string, number>
  > | null>(null);
  const [metrics, setMetrics] = useState<Record<
    string,
    Record<string, number>
  > | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [stage, setStage] = useState<AnalysisStage>("idle");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const gitHubUrl = input.trim();
    if (!gitHubUrl || isLoading) return;

    setIsLoading(true);
    setError(null);
    setStats(null);
    setMetrics(null);
    setStage("cloning");

    try {
      // 3. Make a standard HTTP POST request to your API route
      const response = await fetch("/api/migrate/clone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gitHubUrl }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || "Could not inspect this repository.");
      }

      if (!data?.filePaths || !data?.filesWithContent) {
        throw new Error("The repository analysis returned incomplete data.");
      }

      setStats(data.stats ?? null);
      setMetrics(data.metrics ?? null);
      setStage("transforming");

      const transformResponse = await fetch("/api/migrate/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filesWithContent: data.filesWithContent,
          filePaths: data.filePaths,
        }),
      });
      const transformData = await transformResponse.json().catch(() => null);

      if (!transformResponse.ok) {
        throw new Error(
          transformData?.error ||
            "Repository analysis succeeded, but migration preparation failed.",
        );
      }
      // 4. Store the returned stats in your React state

      setStage("complete");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "An unexpected error occurred while analyzing the repository.",
      );
      setStage("idle");
    } finally {
      setIsLoading(false);
    }
  };

  const totalFiles = stats?.totalFiles?.[Object.keys(stats.totalFiles)[0]] ?? 0;

  return (
    <section className="mx-auto w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-xl shadow-slate-900/[0.06]">
      <div className="relative isolate overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-6 py-9 text-white sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 size-64 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-300/10 px-3 py-1.5 text-xs font-medium text-indigo-100">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Repository intelligence · Code migration
            </span>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Understand your codebase
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
              Get a quick structural audit and prepare your repository for a
              JavaScript migration.
            </p>
          </div>
          <div className="hidden size-24 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.06] shadow-inner backdrop-blur sm:flex">
            <FolderGit2
              className="size-10 text-indigo-200"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <div className="space-y-7 bg-slate-50/70 p-5 sm:p-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <GitBranch className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                Start with a repository
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Paste a public GitHub URL to inspect its structure and migration
                readiness.
              </p>
            </div>
          </div>
          <form onSubmit={onSubmit} className="space-y-3">
            <label
              htmlFor="repository-url"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              GitHub repository URL
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <GitBranch
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="repository-url"
                  type="url"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="https://github.com/owner/repository"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50/60 pl-11 pr-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-50"
                  disabled={isLoading}
                  required
                  aria-describedby="repository-help"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
              >
                {isLoading ? (
                  <>
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Working…
                  </>
                ) : (
                  <>
                    <Search className="size-4" aria-hidden="true" />
                    Analyze repository
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
            <p
              id="repository-help"
              className="text-xs leading-5 text-slate-500"
            >
              Public GitHub repositories are supported. Analysis may take a
              little while for larger projects.
            </p>
          </form>
          {/* 5. Handle Error Displays */}
        </div>

        {isLoading && (
          <div
            className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm">
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {stage === "cloning"
                    ? "Inspecting your repository"
                    : "Preparing migration"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {stage === "cloning"
                    ? "Cloning files and measuring the project structure."
                    : "Sending repository files for migration analysis."}
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {stages.map((item, index) => {
                const activeIndex = stages.findIndex(
                  (entry) => entry.id === stage,
                );
                const complete = index < activeIndex;
                const active = item.id === stage;

                return (
                  <div key={item.id} className="flex items-center gap-2">
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                        complete ||
                        (item.id === "complete" && stage === "complete")
                          ? "bg-emerald-500 text-white"
                          : active
                            ? "bg-indigo-600 text-white"
                            : "bg-white text-slate-400"
                      }`}
                    >
                      {complete ||
                      (item.id === "complete" && stage === "complete") ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span
                      className={`hidden text-xs sm:inline ${active ? "font-semibold text-slate-900" : "text-slate-500"}`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <div
            className="flex gap-3 rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-800 shadow-sm"
            role="alert"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Repository analysis failed</p>
              <p className="mt-1 leading-5 text-red-700">{error}</p>
            </div>
          </div>
        )}

        {stage === "complete" && !error && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white p-5 text-sm text-emerald-900 shadow-sm">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">Repository analysis complete</p>
              <p className="mt-0.5 text-emerald-800">
                {totalFiles.toLocaleString()} source files were inspected.
              </p>
            </div>
          </div>
        )}

        {isLoading && !stats && (
          <div
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        )}
        {/* 6. Render the calculated stats cleanly once they arrive */}

        {!isLoading && !stats && !error && stage === "idle" && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center shadow-sm">
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
              <Code2 className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Your repository report will appear here
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-slate-500">
              Paste a repository URL above to see file counts, component
              structure, hooks, tests, and code metrics.
            </p>
          </div>
        )}

        {stats && (
          <div className="space-y-5">
            <RenderGrid
              cardsObject={stats}
              heading="Repository overview"
              description="A structural snapshot of the files and patterns in this project."
              icon={FileCode2}
            />
            <RenderGrid
              cardsObject={metrics}
              heading="Code metrics"
              description="Component size and React usage measurements."
              icon={Code2}
            />
          </div>
        )}
      </div>
    </section>
  );
}
