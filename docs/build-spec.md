# Build spec

## Views

| View | Purpose | Key interactions |
| --- | --- | --- |
| Today | The day hour by hour (from `seed/week.json`), what's due today, today's one-offs | One-tap log: gym ✓, run (km, minutes), roadmap minutes, curiosity box ✓; tick one-offs |
| Week | Progress vs weekly goals: gym 2–3, runs, roadmap ≥4 h, curiosity 2×, date night, Sunday review | Sunday review form (3 non-negotiables for next week) |
| Month | The month card from the reference design: counters, fixed checks (meetup, LinkedIn post, budget check-in), savings pots, one-offs | Counters, checkboxes, "actual total €" |
| Year | Vision letter + stats, flower wheel (filled petal = now, dashed = target), seasons with items, trip calendar | Tap a petal → area page |
| Area | Goal, targets, nice-to-haves, habits, "done when", through-the-year items | Add / edit / delete goals and items; re-score the area (1–10) |
| Money | Buffer, invested, travel fund (incl. Japan), total; plan vs actual per month; Q1 house budget | Enter actuals; shared with Ali |
| Roadmap | Maede's AI Engineering Roadmap as modules → milestones, status, hours logged | Log study minutes against a module |
| Reviews | Weekly / monthly / quarterly notes; wheel scores over time | Re-score wheel monthly (first Sunday) |

Navigation: bottom tab bar on phone (Today, Week, Month, Year, More), side rail on desktop. Hash-free real routes.

## Data model (proposal — refine)

- `user` (Clerk id, name), `household` (Maede + Ali), membership.
- `area` (owner user or household, name, colour, role: push | steady | project, score_now, score_target, looks_like, goal, done_when, sort).
- `goal` (area, title, type: count | range | milestone | boolean | money, period: day | week | month | year, target_min, target_max, unit, due_date, nice_to_have bool, active).
- `habit` (area, title, schedule rule e.g. Mon/Wed/Fri 07:00).
- `log` (user, goal or habit, date, value, unit, note) — gym session = value 1; run = km + minutes in `meta` json; roadmap = minutes.
- `item` (area, title, quarter or month or date, done) — seasons and one-offs.
- `month_plan` (household, month, buffer, invested, travel, japan, how) + `month_actual`.
- `trip` (household, title, country, month, est_cost, actual_cost, leave_days, status).
- `roadmap_module` / `roadmap_milestone` (user, title, status, est_hours).
- `review` (user, period type, date, notes, wheel_scores json).
- `schedule_block` (user, weekday, start, end, label, category) seeded from `seed/week.json`.

Progress = derived from logs against goals for the current period; never stored twice.

## Seed

`seed/plan-2027.json` holds the 9 areas (with targets, habits, colours), 4 seasons, 34 season items, 12 months (gym/video targets, savings pots, one-offs) and year stats, exactly as shown in `design/reference.html`. `seed/week.json` is the hour-by-hour week. Write an idempotent seed script for Maede's account; Ali starts with an empty wheel.

## PWA

Manifest (name "Life OS", moss theme colour, maskable icons), service worker, offline cache for the app shell + today's data, background-synced writes. Test install in Chrome on Android.

## Quality bar

Matches the reference design at 360px, 720px and desktop; light and dark; 44px tap targets; no layout shift on logging; accessible labels.
