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
| `/dutch` | Dutch roadmap, separate from the AI one: 12 stages from total beginner to A1 (stages 1–6, ≈ 100 h) and A2 (7–12, ≈ 220 h in total), each with study topics to tick and one real-life task. Today's Dutch minutes go to the current stage (`log.meta.stage`); the forecast uses the Dutch goal's weekly pace minus one week in seven. Content is static in `src/lib/dutch-plan.ts` and ticks live in `users.settings.dutchDone`, so there's no migration or seed |
| `/money` | Plan vs actual chart, pots by month with editable actuals, Q1 house budget with spending entries, trips with status and actual cost (all household-shared) |
| `/health` | Food and weight. Log a meal with a photo (resized on the phone to ~150 KB) and/or a description, or type the calories. Photo meals wait as "pending" until the Claude scheduled task estimates calories, protein, carbs and fat every 6 hours (`docs/food-estimate-task.md`, endpoints `/api/ingest/food`, same ingest key as the email digest); the full photo is dropped after estimating, the thumbnail stays. Shows today against the calorie and protein targets (default 1,750 kcal / 120 g, editable, in `users.settings`), a 14-day calorie chart, morning weight as weekly averages, waist, and this week's gym and runs from the existing logs. Today has a small Food card. Tables `food_entry`, `body_measure` (migration `0003_health`) |
| `/health/train` | 12-week training block (content in `src/lib/training-plan.ts`, start date in `users.settings.trainingStart`, default Mon 21 Dec 2026): strength A Mon + B Wed at the gym, 30-min run/walk Tue + Fri at 8:00 outside, daily 10-minute mobility; built around lumbar hyperlordosis and sciatica. Guided screens: `/health/train/a|b` (warm-up timers, sets with kg/reps pre-filled from last time, rest timer, finish with effort/pain/notes → a `gym` log with `meta.sets`), `/health/train/run` (interval timer on timestamps with beeps, vibration, spoken cues and a screen wake lock → a `run` log), `/health/train/mobility` (one log per day on the `mobility` goal, 5–7 days a week; migration `0007_habit_bands` moved the old `users.settings.mobilityDays` into logs). Training card on Today. `GET /api/ingest/training` (ingest key) gives Claude the last 28 days for coaching |
| `/health/runs`, `/health/body`, `/health/train/posture` | Runs: every run with distance, time, pace, plan, effort and (when GPS was on in the run timer) the route over OpenStreetMap tiles, plus progress toward 5 km. Body: a front and side photo per month (resized on the phone, table `progress_photo`, served only to the owner by `/api/health/photos/<id>`), month-vs-month compare, waist and hips (`body_measure.hips_cm`, migration `0004_progress`). Desk break: a 2-minute guided routine, linked from weekday Google Calendar reminders. `/health` also shows the weekly check-in card, Claude's Sunday coaching note (`docs/health-checkin-task.md`, `POST /api/ingest/coach-note`) and a data-based Health score (`src/lib/health-week.ts`) that the Sunday cron writes to the Health area from week 3 of the block |
| `/money/learn` | Money learning track (separate from the AI roadmap): 29 personal-finance topics as a prerequisite graph (NL-specific: box 3 and its reform, the 30%/27% ruling, StiPP pension, jaarruimte, starters' exemption, mortgages), round 1 basics / round 2 deep, a month-by-month order with "now" highlighted, a book list. Tap a topic for what to learn and why; "Mark as learned" is per person in `users.settings.moneyLearned` (no migration). Content lives in `src/lib/money-learning.ts`; tax figures checked 11 Dec 2026 |
| `/roadmap/youtube` | YouTube (Creativity area, a lifestyle channel). **Pipeline**: each video moves Idea → Script → Film → Edit → Published with one tap; the Idea column is an inbox you can also fill from the + button ("YouTube idea"). Moving a video to Published logs 1 on the `video` goal (`video.log_id`), so the Month checklist and the 12-video year goal fill; moving it back or deleting it removes that log. Published videos are numbered Entry 01, 02… by publish date. **Roadmap**: 8 static stages in `src/lib/youtube-plan.ts` (set up the channel → 12th video), each due in the month her plan has it (Entry 01 by 31 March), ticks in `users.settings.youtubeDone`. Table `video`, migration `0006_youtube` |
| `/progress` | Gym per week against the 2–3 band, runs with pace, Dutch hours per week against its range plus hours toward A1 and the Duolingo streak, savings actual vs plan, honest KPIs (average, longest gap, longest run, best 5 km) |
| `/reviews` | Wheel history (small multiples), monthly re-score of every area, quarterly review (looking back, small joy, adjustments), history |
| `/more` | Hub for the pages above, theme, install help, sign out |
| `/connections` | Google Calendar in (paste the calendar's secret iCal address: today's events stream into Today) and out (subscribe to `/api/calendar/feed/<signed>.ics`: the weekly plan as recurring events from 4 Jan 2027, plus sprint forecast ends). Telegram bot: set webhook, link chat via a signed `/start` deep link, send a test brief |
| `/inbox` | Email digest: today's summary (needs you / waiting / FYI), newsletter cards, earlier digests, and tasks (from email or typed) with due dates and a link back to the Gmail thread. Open tasks also show on Today |
| `POST /api/ingest/email-digest` | Written by the daily Claude scheduled task (prompt in `docs/email-digest-task.md`). `Authorization: Bearer <ingest key>`: a per-user key signed with `LINK_SECRET`, copied from Connections. Upserts the day's digest, adds tasks idempotently (`source_ref`), sends the digest to the linked Telegram chat |
| `POST /api/tasks`, `PATCH/DELETE /api/tasks/[id]` | Add, tick off, edit or delete tasks |
| `POST /api/telegram/webhook` | Bot commands `/today`, `/gym`, `/run 5.2 31`, `/study 45`, `/dutch 30`, `/duo`, `/log <key> [value]`, `/undo`. Authenticated by Telegram's `secret_token` (derived from `LINK_SECRET`) |
| `POST /api/ingest/quarter-review` | Written by the quarterly Claude scheduled task on Maede's Claude plan (prompt in `docs/quarterly-review-task.md`). It reads `GET /api/export` with the same per-user ingest key as the email digest, then posts the review. Stored as `review.data.ai` on the quarter (never over what she wrote); sent to Telegram; "Use this draft" on `/reviews` fills the form and suggested scores |
| `POST /api/reviews/draft` | Optional: only with `ANTHROPIC_API_KEY` in Vercel, a "Draft with Claude" button that does the same in-app (billed to the API key) |
| `GET /api/cron/sunday` | Vercel Cron, Sundays 17:00 UTC (18:00–19:59 Amsterdam): week tally against weekly goals, this week's non-negotiables, and a nudge to set next week's with `/plan a; b; c` (Monday = this week, otherwise next week) |
| `GET /api/cron/morning` | Vercel Cron, daily 05:00 UTC (06:00–07:00 Amsterdam on Hobby's hourly precision): morning brief to every linked chat. `Authorization: Bearer $CRON_SECRET` |
| `POST /api/mcp/<link>` | **Claude connector** (MCP, Streamable HTTP, stateless JSON): each person adds their own link from Connections as a custom connector in Claude, so their own Claude can run a wheel-of-life session and save it. Tools: `get_wheel`, `upsert_area`, `remove_area`, `upsert_goal`, `remove_goal`, `set_vision`, `log`, `get_week`, `get_year`. The link is `<userId>.<sig>` signed with `LINK_SECRET` and `users.settings.mcpRev`; "Reset link" bumps the revision and revokes the old one. Every tool acts as that person only (partner data is invisible except shared goals). Write logic is shared with the API routes in `src/lib/wheel-store.ts` |
| `GET /api/export` | Read-only JSON of a year (areas + score history, goals by month, runs, reviews, roadmap, money) for Claude's quarterly review. `Authorization: Bearer $EXPORT_TOKEN`; off unless `EXPORT_TOKEN` (24+ chars) is set |

Open plan questions are kept as data rather than hardcoded: roadmap tier order and pace are per-user settings, money plans are rows in `month_plan`, and goals/targets are editable. Tier 4 study-item hours aren't in the seed (they're in `rabobank-learning-tracker.html`), so Tier 4 forecasts count only project and article hours and the UI says so.

Not built from stage 4: Strava sync (needs an OAuth app; the `log` table already takes runs with km + minutes, so an importer would just write logs). Calendar uses iCal (secret address in, subscribed feed out) instead of the Google Calendar API, so there's no Google Cloud OAuth app to verify or tokens to refresh; the trade-off is that Google refreshes subscribed feeds every few hours.

The roadmap's **Python spread** (default on, toggle on `/roadmap`): S1's five study items are handed one per sprint to the next five sprints in the chosen order (Pydantic with LangChain, typing with Azure foundations, asyncio with statistics, FastAPI async with Azure OpenAI, pytest with LLM-as-judge), and S1 shrinks to its llm-call-kit project and article right after them. Tier 4's B1 (Python depth) is spread over the Tier 4 sprints after it the same way. It's computed in `getRoadmap`, so item ticks and hours don't move in the DB.

**Speed:** page data loads in parallel (`Promise.all`; each Neon HTTP query is a round trip), tab switches show a prefetched skeleton (`(app)/loading.tsx`) immediately, and the client router keeps visited pages for 30 s (`staleTimes.dynamic`; every write calls `router.refresh()`, so nothing goes stale after logging). The biggest remaining factor is distance: set the Vercel Function Region to the Neon database's region.

Design decisions worth knowing:

- **Progress is derived, never stored.** Every tick and counter is a `log` row against a `goal`. The month "Gym +" adds a log (dated today in the current month, otherwise the month's first or last day); "−" removes the latest one in that month. Weekly tiles and month counters read the same rows.
- **Goals are data** (`goal.key` links quick-log buttons to goals; type/period/target_min/target_max). The goal/area editing UI is stage 2.
- **Access** is an invite list: the seed creates Maede and Ali with `MAEDE_EMAIL` / `ALI_EMAIL`. The first Clerk sign-in with a verified matching email links the account. Anyone else sees "Not invited". Checks happen in the `(app)` layout and every API handler (Clerk's middleware only attaches the session, per Clerk's current guidance).
- **Offline:** a hand-written service worker (`public/sw.js`) serves the last copy of app pages when offline. Writes go through `src/lib/sync.ts`, which queues them in localStorage and replays them when back online; log creation is idempotent on a client-generated `clientId`.
- **Shared vs personal:** month plans, savings actuals and trips belong to the household; areas, goals, logs, items and the schedule belong to a person. Ali starts with an empty wheel, which he fills in the app or through his own Claude connector.
- **Together goals:** a goal with `shared = true` stays in its owner's wheel but shows on both people's Today and Week (with a "together" tag), and logs from either person count toward it (a log row keeps the logger's `user_id`; progress sums by goal). Toggle it in the goal editor. If both people have a goal with the same key, your own wins on Today, so sharing a goal whose key the partner already uses is refused, and new goals avoid the partner's shared keys.
- **Settings writes are single statements** (`src/lib/settings.ts`: `settings || patch`, `jsonb_set` for list ticks and revisions). Never spread a stale `me.settings` into an update, or two writes close together lose one.
- **Secrets are revocable one by one.** The ingest key and the calendar feed carry a revision (`ingestRev`, `calRev`, like `mcpRev`); "Reset" on Connections bumps it (`POST /api/connections/reset`). Revision 0 signs exactly as before, so existing keys kept working. The Telegram connect link expires after an hour. One key serves all of Claude's scheduled tasks because the cloud environment injects a single `Authorization` header per host.
- **Training targets come from the goals:** the Health page, the Health score and the check-in read gym, runs and mobility bands from `goal.target_min/max` (gym 2, runs 2, mobility 5–7 a week; `npm run db:plan-review` sets gym and runs to 2). Reaching the low end counts as full.
- **Offline:** the service worker shows the saved copy of an app page if the network hasn't answered in 2.5 s, trims old static chunks, and sign-out clears saved pages and the write queue.

## Setup

1. **Database:** in Vercel, add Neon from the Marketplace to the project. It sets `DATABASE_URL`.
2. **Auth:** create a Clerk application (email sign-in is enough). Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to Vercel. In Clerk → Configure → Restrictions, turn on the allowlist (or "Restricted" sign-up mode) with the two emails, so strangers can't even create accounts.
3. **Env:** also set `MAEDE_EMAIL`, `ALI_EMAIL`, and `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`. See `.env.example`.
4. **Optional:** `EXPORT_TOKEN` to enable the read-only export. For Connections: `LINK_SECRET` (24+ chars), `TELEGRAM_BOT_TOKEN` (from @BotFather) and `CRON_SECRET`; optional `ANTHROPIC_API_KEY` for the in-app draft button (the quarterly review itself runs as a Claude scheduled task, no key). Then open More → Connections on the production URL and tap "Set webhook" and "Connect Telegram".
5. **Schema + seed** (from your machine, with the production `DATABASE_URL` in `.env`):
   ```sh
   npm install
   npm run db:migrate   # applies drizzle/*.sql
   npm run db:seed      # idempotent: never deletes logs, ticks or savings actuals
   ```
   On a database seeded before 11 Dec 2026, `npm run db:dutch` adds just the Dutch area (goals `dutch`, `duolingo`, `dutchA1`, season items, the Dutch evenings and nightly Duolingo in the week) without overwriting areas or goals edited in the app.
6. **Install on Android:** open the deployed URL in Chrome → menu → "Install app".

### Local development

```sh
cp .env.example .env      # DATABASE_URL can be a local Postgres (postgres://...@localhost:5432/...)
npm run db:migrate && npm run db:seed
npm run dev
```

Without Clerk keys, `next dev` runs in a local-only mode where `DEV_USER=maede` (or `ali`) in `.env` is treated as signed in. This mode is impossible in production builds (it requires `NODE_ENV=development`).

## Scripts

`dev`, `build`, `lint` (type check), `test` (Vitest: dates, goal bands, training plan, Dutch stages, signed tokens and the Telegram link), `db:generate` (new migration from `src/db/schema.ts`), `db:migrate`, `db:seed`, `db:dutch` (adds only the Dutch area to an existing database), `icons` (re-render PNG icons).

