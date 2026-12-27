# Next.js Multi-AI Assistant

A Next.js 15 application containing multiple AI-powered tools for blog generation, code migration and multi-tool travel planning.

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/adhishreya/nextjs-multi-assistant?utm_source=readme&utm_medium=badge)

## Features

- **AI Blog Generator**: Generates Markdown blog posts with Gemini, Upstash Redis caching, and sliding-window rate limiting.
<!-- - **Web Search**: Uses Gemini and Vercel AI SDK tools for web search and content extraction. -->
- **Code Migration** — [![Status: In Progress](https://img.shields.io/badge/status-in%20progress-yellow)](#features): Analyzes repository structure and source files and requests a JavaScript migration result.
- **LangGraph Travel Planner** — [![Status: In Progress](https://img.shields.io/badge/status-in%20progress-yellow)](#features): Uses a Gemini-powered ReAct agent with tools for accommodation, restaurants, attractions, transport, weather, budgeting, itinerary creation, and itinerary revision.
- **Redis Conversation History**: Stores travel conversations by thread ID for follow-up prompts.
- **Context Guard**: Estimates conversation tokens before invoking the travel agent and rejects oversized conversations.
- **Reusable Utilities**: Shared constants, rate limiting, token counting, Redis helpers, and request types under `src/lib`.

## Architecture

```text
Browser UI
  -> Next.js API Route
  -> Upstash Redis / Rate Limiter
  -> Provider SDK or LangGraph Agent
  -> Tools and Search Handler
  -> Final Response
```

The travel workflow uses LangGraph's `createReactAgent` with Gemini. The agent repeatedly chooses and executes tools until it produces a response without additional tool calls or reaches the recursion limit.

```text
User prompt
  -> HumanMessage
  -> LangGraph ReAct agent
  -> Tool calls
  -> Tool results
  -> Final day-by-day itinerary
```

## Tech Stack

- Next.js 15 with the App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Vercel AI SDK
- LangChain Core and LangGraph
- Google Gemini
- OpenAI
- Anthropic Claude
- Groq
- Upstash Redis and Ratelimit
- Zod
- React Markdown
- `js-tiktoken` and provider-native token counting

## Getting Started

### Prerequisites

- Node.js 22 or newer
- npm
- API keys for the providers you plan to use
- Optional: an Upstash Redis database

### Installation

```bash
git clone https://github.com/adhishreya/nextjs-multi-assistant.git
cd nextjs-multi-assistant
npm install
```

### Environment Variables

Create `.env.local` in the project root:

```env
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
GROQ_API_KEY=your_groq_api_key
GOOGLE_GENERATIVE_AI_API_KEY=your_google_gemini_api_key
UPSTASH_REDIS_REST_URL=your_upstash_redis_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_token
NEXT_PUBLIC_APP_URL=http://localhost:3000
LANGFUSE_PUBLIC_KEY=your_langfuse_public_key
LANGFUSE_SECRET_KEY=your_langfuse_secret_key
LANGFUSE_BASE_URL=https://cloud.langfuse.com
```

Langfuse tracing is optional; when the three Langfuse variables are absent, the app runs without sending traces. Use your Langfuse project keys and the base URL for your data region. Do not commit real API keys or Redis tokens.

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available UI Tools

The main page provides:

- Blog Generator
- Code Migration — [![Status: In Progress](https://img.shields.io/badge/status-in%20progress-yellow)](#features)
- AI Travel Planner — [![Status: In Progress](https://img.shields.io/badge/status-in%20progress-yellow)](#features)

The travel planner accepts a natural-language prompt and can continue an existing Redis-backed conversation through a generated thread ID.

## API Routes

| Route | Purpose |
| --- | --- |
| `/api/travel_agent` | LangGraph multi-tool travel planning |
| `/api/generate-blog` | Gemini blog generation with cache and rate limiting |
| `/api/search` | AI web search and extraction |
| `/api/gemini_agent` | Gemini agent testing and tool calls |
| `/api/migrate/clone` | Repository cloning support |
| `/api/migrate/transform` | Code migration processing |

## Travel Agent

The travel agent is split into route and agent responsibilities:

- `src/app/api/travel_agent/route.ts`: validates requests, applies rate limits, reads/writes Redis history, checks context limits, and returns HTTP responses.
- `src/app/api/travel_agent/travelAgent.ts`: initializes the Gemini model, registers tools, creates the LangGraph agent, and runs the conversation.
- `src/app/api/travel_agent/tools`: contains discovery, research, and planning tools.

Example request:

```json
{
  "prompt": "Plan a 5-day budget-friendly trip to Paris with sightseeing and public transport.",
  "threadId": "unique-thread-id"
}
```

```bash
curl -X POST http://localhost:3000/api/travel_agent \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Plan a 5-day trip to Paris","threadId":"demo-thread"}'
```

## Shared Libraries

The `src/lib` directory contains shared application infrastructure:

- `constants.ts`: model, token, recursion, and rate-limit constants.
- `rateLimit.ts`: reusable Upstash sliding-window rate limiting.
- `tokenEstimate.ts`: provider-aware prompt token calculation.
- `requestInterface.ts`: conversation history types.
- `utils.ts`: repository structure and file payload helpers.

## Scripts

```bash
npm run dev
npm run build
npm run start
npx tsc --noEmit
```

## Deployment

Deploy with Vercel or any platform that supports Next.js App Router applications.

Configure the required environment variables in the deployment platform and ensure the Redis URL and token are available at runtime.

## Security

- Keep API keys in server-side environment variables.
- Never expose private keys with `NEXT_PUBLIC_` prefixes.
- Rotate credentials if they are committed or shared accidentally.
- Apply rate limits and context limits before expensive model or tool calls.