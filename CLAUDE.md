# Life OS — Maede's all-in-one life dashboard

Stages 1–3 and, from stage 4, the export, calendar (iCal in/out) and Telegram bot are built (see README.md for routes, design decisions and setup). You are picking up a planning project that was done in a long claude.ai chat (Nov–Dec 2026). Everything decided there is in `docs/` and `seed/`. Read `docs/context.md` first, then `docs/build-spec.md` and `docs/roadmap.md`.

## What we're building

A personal life dashboard for Maede (and her husband Ali) that turns her 2027 Wheel-of-Life plan into a working app: from today's schedule and one-tap logging, up to yearly goals. It must look exactly like the design in `design/reference.html` (open it in a browser: vision letter, flower-shaped wheel, area pages, seasons, month-by-month checklist).

- **Platform:** a web app on Vercel, installable on Maede's Android phone as a PWA (Chrome → "Install app"). No native app, no Play Store.
- **Users:** Maede and Ali, each with their own login. Shared spaces: money, trips, date nights, the household budget. Personal spaces: each person's own areas, goals, logs and roadmap. Ali gets his own wheel (Maede wants to do a wheel-of-life session with him in December 2026).
- **Who builds:** Claude builds it. Maede reviews. She is an AI engineer (Kotlin background, Python, RAG/agents), so explain decisions briefly and technically; no hand-holding.

## Decided stack

Next.js (App Router, TypeScript) + Tailwind or plain CSS modules + Neon Postgres (via Vercel Marketplace) + Drizzle ORM + Clerk auth, deployed on Vercel. This is the same stack Maede used for her project Aprise, so she knows it. PWA via a web manifest + service worker (Serwist or hand-written), offline read of today's view, queued writes when offline.

## Non-negotiables

1. **Same design as `design/reference.html`.** Fonts Fraunces (titles, letter) + Manrope (UI). Colours: deep moss field `#2d3a22`, white ground, sage panels, marigold `#e3a72f` accent, one flower colour per area (see `seed/plan-2027.json` → `areas[].col`). Seasons: Winter `#cfdbe6`, Spring `#d6e6bd`, Summer `#f4d98e`, Autumn `#ebc2a2`. Light and dark themes. Polished, never "bare utility" styling — Maede explicitly dislikes plain checklist UIs.
2. **Goals are data, not text.** Every goal has an area, a type (count, range, milestone, boolean, money), a period (day/week/month/year) and a target. Logs fill goals automatically. Maede must be able to add, edit and remove goals and areas in the UI.
3. **Phone first.** The Today view at 7:00 on an Android phone is the most important screen. Logging a gym session, a run (km + time) or roadmap minutes must take one or two taps.
4. **Realistic numbers.** Maede prefers realistic, critical framing over optimistic. Targets use ranges where she asked for them (gym 2–3/week). Don't invent new targets; ask.

## Stages

1. **MVP:** scaffold, auth (Maede + Ali), DB schema + seed from `seed/`, Today view with quick logging, Month checklist, Year view (wheel + seasons + vision), PWA install. Deploy to Vercel.
2. Goal/area CRUD, charts (gym, runs, savings actual vs plan).
3. AI Engineering Roadmap tracker (full data in `docs/roadmap.md` and `seed/roadmap.json`: 30 sprints, each with study items, a project and an article, plus the weekly radar hour), money pots, weekly/monthly/quarterly reviews, wheel re-scoring history. Consider pulling the roadmap tracker into stage 1 if Maede wants it early: she studies every weekday morning from January.
4. Optional: Google Calendar sync, Strava for runs, a read-only endpoint/MCP server so Claude can run her quarterly review from real data.

## Open items to ask Maede about

- Answered 10 Dec 2026: roadmap order (changed 17 Dec 2026) is Azure/evaluation alternating first (S6, S10, S7, S13, S8, S12, S9, S11, S14, S15), then S1–S5, then the full Tier 4 (see `docs/roadmap.md`); every sprint ends with a small project + article, Tier 4 reading optional. Holiday pay is included in her net and paid monthly (no May lump sum). The €3,000 fixed costs cover rent, electricity, water, internet, phones, hot water and heating, and both health insurances (not contents/liability insurance or municipal/water-board taxes). Month targets may still change (January gap is being discussed).
- Ali's actual start date and salary once he signs (plan assumes February 2027, €90k gross, no 30% ruling).
- Her January baseline for the 3 lifts.
- Plan review 17 Dec 2026 (`npm run db:plan-review`, see `docs/context.md`): focus on growth at work, community, health and YouTube; strength 2×/week + two 30-min morning runs (Tue, Fri 8:00), 6 videos, roadmap ~6 h/week, curiosity box dropped as a goal.
- Dutch (added 11 Dec 2026, resized 17 Dec 2026): total beginner; two 1-hour slots a week + Duolingo, A1 by December 2027. Still to confirm: the wheel score (1 → 3 proposed), which beginner course she uses, and whether Rabobank pays for lessons (answer due end of January).
