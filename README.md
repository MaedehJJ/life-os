# Life OS

Maede's all-in-one life dashboard: daily schedule and quick logging up to yearly Wheel-of-Life goals.
Next.js 16 (App Router) + Neon Postgres + Drizzle + Clerk on Vercel, installable on Android as a PWA.

Start with `CLAUDE.md`, then `docs/context.md` and `docs/build-spec.md`. The design to replicate is
`design/reference.html`; the plan data is in `seed/`.

## Stage 1 (built)

| Route | What it does |
| --- | --- |
| `/today` | Now/next block, one-tap logging (gym, curiosity box, creative block, date night) and two-tap logging (run km + min, roadmap minutes), this week's progress on each tile, today's schedule with inline "Log" buttons, this month's checks and one-offs, undo for today's logs |
| `/month` | The month cards from the reference: gym/video counters, meetup/LinkedIn/budget checks, savings pots with an "actual total" (shared with Ali), one-offs, and the year summary tiles |
| `/year` | Vision letter + stats, the flower wheel, area rows, seasons with an area filter, trips |
| `/area/[key]` | Goal, targets, nice-to-haves, habits, done-when, through-the-year |
| `/more` | Theme (match phone / light / dark), install help, sign out |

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
4. **Schema + seed** (from your machine, with the production `DATABASE_URL` in `.env`):
   ```sh
   npm install
   npm run db:migrate   # applies drizzle/*.sql
   npm run db:seed      # idempotent: never deletes logs, ticks or savings actuals
   ```
5. **Install on Android:** open the deployed URL in Chrome → menu → "Install app".

### Local development

```sh
cp .env.example .env      # DATABASE_URL can be a local Postgres (postgres://...@localhost:5432/...)
npm run db:migrate && npm run db:seed
npm run dev
```

Without Clerk keys, `next dev` runs in a local-only mode where `DEV_USER=maede` (or `ali`) in `.env` is treated as signed in. This mode is impossible in production builds (it requires `NODE_ENV=development`).

## Scripts

`dev`, `build`, `lint` (type check), `db:generate` (new migration from `src/db/schema.ts`), `db:migrate`, `db:seed`, `icons` (re-render PNG icons).

## Next (stage 2+)

Week view and Sunday review, goal/area CRUD and re-scoring, charts (gym, runs, savings actual vs plan), roadmap tracker (`seed/roadmap.json`), money and trips pages, reviews history.
