# Weekly health check-in: the Claude scheduled task

Every Sunday evening a Claude scheduled task reads Maede's week and writes a short coaching note. The app stores it
(`users.settings.coachNotes`, shown on `/health`) and sends it to Telegram. Same ingest key and network secret as the
email digest and food estimates.

- **Schedule:** Sundays 19:47 Europe/Amsterdam (after the 18:00 Vercel cron that updates the Health score).
- **Read:** `GET /api/ingest/training` → sessions of the last 28 days (sets, effort, pain, notes; no GPS tracks),
  mobility days, weights, 14 days of food totals, `checkin_week` (the numbers on the check-in card), `health_score`,
  the last 3 coach notes.
- **Write:** `POST /api/ingest/coach-note` with `{ week: "<Monday of the week reviewed>", text, notify: true }`.

## Prompt

```
Weekly Life OS health check-in for Maede (Europe/Amsterdam). Run quietly; never ask questions.

1. curl -sS https://life-os-nine-red.vercel.app/api/ingest/training
   (no Authorization header: the environment's network secret adds it). If it fails, reply with the error and stop.

2. Read it as her coach. Context: 26, 74 kg, 1.67 m, never ran before, 12-week block (the feed's "plan" field is the
   current schedule; since 17 Dec: strength A Mon + B Wed at Basic-Fit, 30-min run/walk Tue + Fri mornings outside, daily 10-min mobility), lumbar hyperlordosis and right-side sciatica,
   goal ~0.5 kg a week at ~1,750 kcal and 110–130 g protein. She wants realistic, critical feedback, not cheerleading.

3. Write the note (plain text, max ~140 words, short lines, "- " bullets):
   - one line on how the week went, with the real numbers (sessions vs plan, runs, mobility days, kcal/protein, weight trend);
   - 2–4 concrete adjustments for next week, e.g. "goblet squat 10 → 12 kg (all sets 10 reps at effort ≤6)",
     "repeat run week 2 (effort 8 last Thursday)", "protein was 80 g: add skyr at breakfast";
   - if any pain ≥ 3, or leg numbness/tingling is mentioned: say what to change (swap or drop the exercise) and
     that she should tell her physio if it persists. Never diagnose.
   - if there's no data at all, one friendly line that the week is empty and the smallest next step.

4. curl -sS -X POST https://life-os-nine-red.vercel.app/api/ingest/coach-note -H 'content-type: application/json' \
     -d '{"week":"<checkin_week.from>","text":"<note>","notify":true}'
   (build the JSON with python or jq so quotes and newlines are escaped). Reply with the response and the note.
```
