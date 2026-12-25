"use client";

type ComponentKey = "blog" | "migrate" | "travel";

import { useState } from "react";
import { ArrowUpRight, Code2, Newspaper, Plane, Sparkles } from "lucide-react";
import BlogGenerator from "./components/BlogGenerator";
import TravelPlanner from "./components/TravelPlanner";
import Migrate from "./components/Migrate";

export default function HomePage() {
  const [typeValue, setTypeValue] = useState<ComponentKey | null>(null);

  const componentToRender: Record<ComponentKey, React.ComponentType> = {
    blog: BlogGenerator,
    migrate: Migrate,
    travel: TravelPlanner,
  };

  const userOptions = [
    {
      text: "Blog Generator",
      description: "Turn a topic into a polished, ready-to-edit article.",
      value: "blog",
      icon: Newspaper,
      iconStyle: "bg-amber-50 text-amber-700",
      disabled: false,
      status: "Ready to use",
    },
    {
      text: "Code Migration",
      description: "Analyze a codebase and help transform its files.",
      value: "migrate",
      icon: Code2,
      iconStyle: "bg-emerald-50 text-emerald-700",
      status: "In progress",
    },
    {
      text: "Travel Planner",
      description: "Build and refine a trip plan with a multi-tool AI agent.",
      value: "travel",
      icon: Plane,
      iconStyle: "bg-rose-50 text-rose-700",
      status: "In progress",
    },
  ];

  const Component = typeValue ? componentToRender[typeValue] : null;
  const availableTools = userOptions.filter(
    (option) => !option.disabled,
  ).length;

  return (
    <div className="min-h-screen bg-[#f7f8fc] font-[family-name:var(--font-geist-sans)] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a
            href="#home"
            className="flex items-center gap-3"
            aria-label="AI Workspace home"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/20">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight">
                AI Workspace
              </span>
              <span className="block text-xs text-slate-500">
                Your workspace for AI
              </span>
            </span>
          </a>
          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:inline-flex">
            Multi-model assistant
          </span>
        </div>
      </header>

      <main
        id="home"
        className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 py-10 sm:px-8 sm:py-14"
      >
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-9 text-white shadow-xl shadow-slate-900/10 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="pointer-events-none absolute -right-16 -top-28 size-80 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-8rem] right-1/3 size-64 rounded-full bg-sky-400/10 blur-3xl" />
          <div className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 rotate-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl backdrop-blur sm:block lg:right-16 lg:p-7">
            <div className="grid size-40 grid-cols-3 gap-2 lg:size-48 lg:gap-3">
              {Array.from({ length: 9 }, (_, index) => (
                <span
                  key={index}
                  className={`rounded-2xl border border-white/10 ${index === 4 ? "bg-indigo-400/80 shadow-lg shadow-indigo-400/30" : index % 2 === 0 ? "bg-white/10" : "bg-white/[0.04]"}`}
                />
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-300">
              <span className="size-2 rounded-full bg-emerald-400" />
              Ideas into action
            </div>
          </div>
          <div className="relative max-w-2xl sm:pr-56 lg:pr-64">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200">
              <Sparkles className="size-3.5" aria-hidden="true" />
              One workspace, many possibilities
            </span>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
              What would you like to create today?
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
              Your ideas deserve a great starting point. Pick a workspace to
              write, transform code, or map out your next adventure.
            </p>
            <a
              href="#tools-heading"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-indigo-50"
            >
              Explore workspaces{" "}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        <section aria-labelledby="tools-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="tools-heading"
                className="text-xl font-semibold tracking-tight sm:text-2xl"
              >
                Explore your tools
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a workspace to begin.
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm">
              {availableTools} workspaces
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {userOptions.map((option) => {
              const Icon = option.icon;
              const selected = typeValue === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={option.disabled}
                  aria-pressed={selected}
                  onClick={() => setTypeValue(option.value as ComponentKey)}
                  className={`group relative flex min-h-56 flex-col items-start overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-sm transition-all duration-200 sm:p-6 ${
                    option.disabled
                      ? "cursor-not-allowed border-slate-200 opacity-60"
                      : selected
                        ? "border-indigo-500 ring-4 ring-indigo-500/10 shadow-md"
                        : "border-slate-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-950/5"
                  }`}
                >
                  <div className="flex w-full items-start justify-between">
                    <span
                      className={`flex size-11 items-center justify-center rounded-xl ${option.iconStyle}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${option.status === "Ready to use" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
                    >
                      {option.status}
                    </span>
                  </div>
                  <span className="mt-5 text-base font-semibold tracking-tight text-slate-900">
                    {option.text}
                  </span>
                  <span className="mt-1 text-sm leading-5 text-slate-500">
                    {option.description}
                  </span>
                  <span
                    className={`mt-auto inline-flex items-center gap-2 pt-5 text-xs font-semibold ${selected ? "text-indigo-700" : "text-slate-500 group-hover:text-indigo-700"}`}
                  >
                    {selected ? "Workspace selected" : "Open workspace"}
                    <ArrowUpRight
                      className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-live="polite" className="min-h-20">
          {Component ? (
            <Component />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold">
                Your next idea starts here
              </h2>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Choose one of the tools above and its workspace will appear
                here.
              </p>
            </div>
          )}
        </section>
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-semibold text-slate-700">AI Workspace</p>
            <p className="mt-1">
              A collection of thoughtful, AI-powered workspaces.
            </p>
          </div>
          <p>Built with Next.js, LangChain, and Gemini</p>
        </div>
      </footer>
    </div>
  );
}
