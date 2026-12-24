# ChaiSonic

An AI-powered email and calendar workspace built with Next.js, Supabase, Drizzle ORM, and Corsair. It connects to your Gmail and Google Calendar so you can triage your inbox, draft replies, and manage your schedule from one place.

## What it does

- **Gmail sync & triage** — Pulls your threads and labels from Gmail, lets you archive, label, and reply using a rich-text editor (Tiptap), or ask the AI to draft/summarize.
- **Google Calendar sync** — Fetches your primary calendar events and lets you create or update events with natural language.
- **AI Assistant & Command Bar** — Uses Vercel AI SDK + OpenRouter so you can run actions across both mail and calendar from a single prompt.
- **Encrypted OAuth tokens** — Uses Corsair to handle Google OAuth and store encrypted per-user access/refresh tokens in Postgres.

## How it works

1. **Auth:** Users sign in with Supabase Auth.
2. **Integrations:** Connecting Gmail or Google Calendar hits `/api/corsair/connect?plugin=...`, redirects through Google OAuth, and saves encrypted tokens via `/api/corsair/callback`.
3. **Sync:** `/api/sync/gmail` and `/api/sync/calendar` fetch live data from Google APIs using the user's Corsair tenant client and store it in Postgres via Drizzle.
4. **AI:** `/api/assistant` and `/api/chat` stream responses via OpenRouter and trigger mail/calendar actions.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Database:** PostgreSQL (Supabase) + Drizzle ORM
- **Auth:** Supabase SSR
- **Integrations:** Corsair (`@corsair-dev/gmail`, `@corsair-dev/googlecalendar`)
- **AI:** Vercel AI SDK + OpenRouter
- **UI:** Tailwind CSS, Radix UI / shadcn, Tiptap, TanStack Query

## Getting Started

1. **Install dependencies:**

```bash
npm install
```

2. **Set up environment variables:**

Create a `.env.local` file in the project root with your own credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
DATABASE_URL=your_postgres_connection_string
OPENROUTER_API_KEY=your_openrouter_api_key
CORSAIR_KEK=your_32_byte_hex_encryption_key
```

> Make sure your Google Cloud OAuth client has `http://localhost:3000/api/corsair/callback` added as an authorized redirect URI.

3. **Push the database schema:**

```bash
npm run db:push
```

4. **Run the dev server:**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Useful Scripts

- `npm run dev` — Start the Next.js dev server
- `npm run build` — Build for production
- `npm run lint` — Run Biome checks
- `npm run db:push` — Push Drizzle schema changes to Postgres
- `npm run db:studio` — Open Drizzle Studio
