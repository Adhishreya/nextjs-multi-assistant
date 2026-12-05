"use client";

type ComponentKey = "search" | "blog" | "chat" | "migrate" | "travel";

import { useState } from "react";
import ChatUI from "./components/ChatUI";
import BlogGenerator from "./components/BlogGenerator";
import Search from "./components/Search";
import Migrate from "./components/Migrate";
import TravelPlanner from "./components/TravelPlanner";

export default function HomePage() {
  const [typeValue, setTypeValue] = useState<ComponentKey | null>(null);

  const componentToRender: Record<ComponentKey, React.ComponentType> = {
    search: Search,
    blog: BlogGenerator,
    chat: ChatUI,
    migrate: Migrate,
    travel: TravelPlanner,
  };
  const userOptions = [
    { text: "Blog Generator", value: "blog" },
    // { text: "Search", value: "search" },
    // { text: "Chat", value: "chat" },
    { text: "Migrate Code", value: "migrate" },
    { text: "Travel Planner", value: "travel" },
  ];

  const Component = typeValue ? componentToRender[typeValue] : null;
  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start w-full">
        <div className="flex flex-col gap-4 w-full">
          <div className="flex flex-wrap gap-2">
            {userOptions.map((option) => (
              <button
                key={option.value}
                className="rounded bg-black px-4 py-2 text-white"
                onClick={() => setTypeValue(option.value as ComponentKey)}
              >
                {option.text}
              </button>
            ))}
          </div>
          {Component && <Component />}
        </div>
      </main>
      <footer className="row-start-3 flex gap-[24px] flex-wrap items-center justify-center" />
      {/* <a
          className="flex items-center gap-2 hover:underline hover:underline-offset-4"
          href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image
            aria-hidden
            src="/file.svg"
            alt="File icon"
            width={16}
            height={16}
          />
          Learn
        </a> */}{" "}
    </div>
  );
}
