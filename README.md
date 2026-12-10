# Life OS

Maede's all-in-one life dashboard: daily schedule and quick logging up to yearly Wheel-of-Life goals.
Next.js 16 (App Router) + Neon Postgres + Drizzle + Clerk on Vercel, installable on Android as a PWA.

Start with `CLAUDE.md`, then `docs/context.md` and `docs/build-spec.md`. The design to replicate is
`design/reference.html`; the plan data is in `seed/`.

## What's built (stages 1–4)

| Route | What it does |
| --- | --- |
| `/today` | Now/next block, this week's three non-negotiables, quick-log tiles for every goal with a `log_kind` (one tap, minute presets, or km + minutes), weekly progress on each tile, the day's schedule with inline "Log", this month's checks and one-offs, undo |
| `/week` | Weekly goals by day (Mon–Sun), totals vs target, prev/next week, Sunday review (wins, next week's three non-negotiables, notes) |
| `/month` | The month cards from the reference: counters, checks, savings pots with an "actual total" (shared with Ali), one-offs, year summary |
| `/year` | Vision letter + stats (editable at `/year/vision`), flower wheel, area rows, seasons with filter, trips, current roadmap sprint |
| `/area/[key]` | Goal, targets, habits, done-when, goals with live progress (milestones tickable), through-the-year; `/area/[key]/edit` edits everything and re-scores; `/areas/new` |
| `/goals` | All areas and goals: add, edit, hide, delete; choose what appears on Today |
| `/roadmap` | 30 sprints (+ parked Bedrock): study items, project shipped + link, article published + link, logged study hours (Today's roadmap minutes go to the current sprint), park/unpark, rolling forecast, "Azure first / Evaluation first" order and 3/4/5 h pace switches, weekly radar with Adopt/Watch/Skip and an 8-week streak |
| `/money` | Plan vs actual chart, pots by month with editable actuals, Q1 house budget with spending entries, trips with status and actual cost (all household-shared) |
| `/progress` | Gym per week against the 2–3 band, runs with pace, savings actual vs plan, honest KPIs (average, longest gap, longest run, best 5 km) |
| `/reviews` | Wheel history (small multiples), monthly re-score of every area, quarterly review (2026 lesson, small joy, adjustments), history |
| `/more` | Hub for the pages above, theme, install help, sign out |
| `GET /api/export` | Read-only JSON of a year (areas + score history, goals by month, runs, reviews, roadmap, money) for Claude's quarterly review. `Authorization: Bearer $EXPORT_TOKEN`; off unless `EXPORT_TOKEN` (24+ chars) is set |

Open plan questions are kept as data rather than hardcoded: roadmap tier order and pace are per-user settings, money plans are rows in `month_plan`, and goals/targets are editable. Tier 4 study-item hours aren't in the seed (they're in `rabobank-learning-tracker.html`), so Tier 4 forecasts count only project and article hours and the UI says so.

Not built from stage 4: Google Calendar and Strava sync (they need OAuth apps on your accounts; the `log` table already takes runs with km + minutes, so a Strava importer would just write logs).

Design decisions worth knowing:

- **Progress is derived, never stored.** Every tick and counter is a `log` row against a `goal`. The month "Gym +" adds a log (dated today in the current month, otherwise the month's first or last day); "−" removes the latest one in that month. Weekly tiles and month counters read the same rows.
- **Goals are data** (`goal.key` links quick-log buttons to goals; type/period/target_min/target_max). The goal/area editing UI is stage 2.
- **Access** is an invite list: the seed creates Maede and Ali with `MAEDE_EMAIL` / `ALI_EMAIL`. The first Clerk sign-in with a verified matching email links the account. Anyone else sees "Not invited". Checks happen in the `(app)` layout and every API handler (Clerk's middleware only attaches the session, per Clerk's current guidance).
- **Offline:** a hand-written service worker (`public/sw.js`) serves the last copy of app pages when offline. Writes go through `src/lib/sync.ts`, which queues them in localStorage and replays them when back online; log creation is idempotent on a client-generated `clientId`.
- **Shared vs personal:** month plans, savings actuals and trips belong to the household; areas, goals, logs, items and the schedule belong to a person. Ali starts with an empty wheel.
- `email_digest` and `task` tables exist but are unused (backlog: email control panel).

## Setup

1. **Database:** in Vercel, add Neon from the Marketplace to the project. It sets `DATABASE_URL`.
2. **Auth:** create a Clerk application (email sign-in is enough). Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to Vercel. In Clerk → Configure → Restrictions, turn on the allowlist (or "Restricted" sign-up mode) with the two emails, so strangers can't even create accounts.
3. **Env:** also set `MAEDE_EMAIL`, `ALI_EMAIL`, and `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`. See `.env.example`.
4. **Optional:** `EXPORT_TOKEN` to enable the read-only export.
5. **Schema + seed** (from your machine, with the production `DATABASE_URL` in `.env`):
   ```sh
   npm install
   npm run db:migrate   # applies drizzle/*.sql
   npm run db:seed      # idempotent: never deletes logs, ticks or savings actuals
   ```
6. **Install on Android:** open the deployed URL in Chrome → menu → "Install app".

### Local development

```sh
cp .env.example .env      # DATABASE_URL can be a local Postgres (postgres://...@localhost:5432/...)
npm run db:migrate && npm run db:seed
npm run dev
```

Without Clerk keys, `next dev` runs in a local-only mode where `DEV_USER=maede` (or `ali`) in `.env` is treated as signed in. This mode is impossible in production builds (it requires `NODE_ENV=development`).

## Scripts

`dev`, `build`, `lint` (type check), `db:generate` (new migration from `src/db/schema.ts`), `db:migrate`, `db:seed`, `icons` (re-render PNG icons).

