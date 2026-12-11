# Quarterly review: the Claude scheduled task

The quarterly wheel review is written by a Claude scheduled task on Maede's Claude plan (no Anthropic API key in Vercel).
It reads the app's export, writes the review, and POSTs it to `/api/ingest/quarter-review`. The app stores it as a draft on the
quarter's review (`review.data.ai`, never over what she wrote) and sends it to Telegram. On /reviews, "Use this draft" fills the form.

- **Schedule:** 28 March, June, September and December, 10:17 Europe/Amsterdam (the quarterly half day is at the end of the quarter).
- **On demand:** "Run now" on the scheduled task in Claude, or ask in the Life OS project ("run my quarterly review").
- **Auth and network:** same as the email digest. The cloud environment's network secret for `life-os-nine-red.vercel.app` adds
  `Authorization: Bearer <ingest key>`, and both `/api/export` and `/api/ingest/quarter-review` accept that key for its own user.
- **Optional:** with `ANTHROPIC_API_KEY` set in Vercel, a "Draft with Claude" button also appears on /reviews (billed to the API key).

## Prompt

```
Quarterly Life OS wheel review for Maede. Time zone Europe/Amsterdam.

1. Work out today's date in Europe/Amsterdam and the current quarter (Q1 = Jan-Mar ...). quarterDay = its first day (YYYY-MM-01).
2. GET the data: curl -sS "https://life-os-nine-red.vercel.app/api/export?year=<quarter's year>" -o /tmp/export.json
   Do NOT add an Authorization header; the environment's network secret adds it. On 401 or a network refusal, stop and report it in one line.
3. Read /tmp/export.json fully (areas with score history and targets, goals with per-month totals, runs, items, weekly/monthly
   reviews, roadmap sprints and hours, money plan vs actual, vision letter). Compute this quarter's numbers per goal against
   its target and period (e.g. weekly gym 2-3 over the quarter's weeks so far).
4. Write the review. Rules:
   - Realistic but encouraging: name what slipped plainly, with numbers, and give real credit for what held. No empty praise, no guilt.
   - Every claim rests on the export: cite actual numbers against targets ("gym 17 of 24-36 sessions").
   - Never invent goals, targets or numbers. Suggest changing a target only as a question or option.
   - Little data (quarter just started, logging gaps)? Say so and don't over-interpret. A logging gap is not the same as not doing the thing.
   - Suggested area scores 1-10, compared with the area's latest score; move a score only with evidence.
   - The "2026 lesson" isn't stored: use the closing line of the vision letter as the lesson the plan is built on, and say so.
   - The joy is small and concrete, fits the coming season, ideally from her own items, trips or habits.
   - Write in her voice ("I"), plain text, short sentences, no markdown headings, no emojis; "- " for lists.
5. Write /tmp/review.json with a heredoc:
   { "quarterDay": "<YYYY-MM-01>",
     "headline": "2-3 sentences: the honest state of the quarter with the key numbers",
     "lesson": "answer to: reread the 2026 lesson, what does it say about this quarter?",
     "joy": "one small joy for the coming season, under 200 characters",
     "adjust": "2-5 '- ' points: what to adjust in the plan, each tied to evidence",
     "notes": "one line per area with the numbers behind it",
     "areas": [ { "key": "<area key from the export>", "score": 1-10, "why": "one sentence of evidence" } ] }
6. POST it: curl -sS -X POST -H 'content-type: application/json' --data @/tmp/review.json https://life-os-nine-red.vercel.app/api/ingest/quarter-review
   Expect 200 with telegram:true. On 401/404/network refusal, stop and report in one line; don't retry in a loop.
7. Finish with one line: the quarter, how many areas scored, and whether Telegram was sent.
```
