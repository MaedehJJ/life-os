# Daily email digest: the Claude scheduled task

Gmail is read by a Claude scheduled task (a fresh cloud session every morning, Gmail connector attached), not by the app:
no Google OAuth app or LLM key to manage in Vercel. The task POSTs its result to `/api/ingest/email-digest`; the app stores it,
adds tasks and sends the Telegram message.

- **Schedule:** daily, 06:41 Europe/Amsterdam.
- **Auth:** the cloud environment has a *network secret* for the app's host that adds `Authorization: Bearer <ingest key>`
  (key from More → Connections → Email digest). The key never appears in a prompt or a log.
- **Network:** the app's host must be in the environment's allowed domains.

## Prompt

```
Daily Life OS email digest for Maede. Time zone Europe/Amsterdam.

1. Get the threads earlier digests already covered:
   curl -sS https://life-os-nine-red.vercel.app/api/ingest/email-digest  ->  { "seen_thread_ids": [...] }
   (no Authorization header, the environment's network secret adds it). If that call fails, search "newer_than:1d -in:sent" instead
   and keep every thread.
   With the Gmail connector, search_threads query "newer_than:3d -in:sent", pageSize 50 (page through if needed).
   Keep a thread if its newest message is from the last 24 hours OR its id is not in seen_thread_ids; drop the rest.
   Why 3 days: mail from her other account (label "majj2000.mail@gmail.com", e.g. AlphaSignal, The Batch,
   roadmap.sh, daily.dev, Margins) is fetched into Gmail hours late and keeps its original date, and often skips
   the inbox. Include it like any other mail.
   Read each kept thread with get_thread (PLAIN_TEXT; MINIMAL is enough for obvious promotions).
   Never send, reply, label, archive or delete anything. Read only.
2. Classify every thread:
   - Needs you: a person expects a reply, decision, payment or action from Maede.
   - Waiting on others: Maede already replied or someone promised to come back.
   - FYI: worth knowing, no action.
   - Newsletters: subscriptions/articles (Medium, Substack, course and blog newsletters).
   - Skip: pure promotions, notifications with no content. Mention them only as one "Skipped: …" line in FYI.
   Mail may be in Dutch; write everything in English.
3. Write summary_md in this markdown subset only: "## Heading", "- bullet", **bold**, [text](https://…).
   Sections in order: ## Needs you, ## Waiting on others, ## FYI. One bullet per thread, one or two sentences,
   who + what + what Maede should do, ending with [Open](<thread viewUrl>). Write "- Nothing today." for an empty section.
   Be concrete and realistic, no filler. Keep it under 2,500 characters.
4. newsletters: one item per newsletter: { sender, title, summary (2-3 sentences: the actual takeaway, and why it matters
   for her AI-engineering roadmap if it does), url (thread viewUrl) }.
5. tasks: only real actions for Maede (reply to X, pay Y, book Z, follow up if no answer by a date).
   { title (imperative, under 80 chars), due (YYYY-MM-DD or null; only when the mail implies one),
     source_ref ("gmail:<threadId>:<2-4 word slug>", stable so reruns don't duplicate), source_url (thread viewUrl) }.
6. thread_refs: every thread read: { id, url, subject }.
7. POST the JSON to https://life-os-nine-red.vercel.app/api/ingest/email-digest with
   curl -sS -X POST -H 'content-type: application/json' --data @/tmp/digest.json <url>
   (write the file with a heredoc; do NOT add an Authorization header, the environment's network secret adds it).
   Body: { "day": "<today in Europe/Amsterdam>", "summary_md", "newsletters", "thread_refs", "tasks" }.
   Expect 200 with tasks_created, newsletters and telegram:true. Newsletters go to Telegram as a second message.
   On 401, 404 or a network refusal, stop and report it in one line; don't retry in a loop.
8. Finish with one line: how many threads, newsletters, tasks created, and whether Telegram was sent.
```
