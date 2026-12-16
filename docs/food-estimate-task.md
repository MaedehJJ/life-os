# Food photo estimates: the Claude scheduled task

Maede logs a meal on `/health` with a photo and/or a short description. The app stores it as `pending`. A Claude
scheduled task (a fresh cloud session every 6 hours) looks at the photos, estimates calories and macros, and POSTs them
back. No LLM key in Vercel: the estimating is done by Claude in the task.

- **Schedule:** every 6 hours (07:00, 13:00, 19:00, 01:00 Europe/Amsterdam).
- **Auth:** the same per-user ingest key as the email digest. The cloud environment's network secret for the app's host
  already adds `Authorization: Bearer <ingest key>`, so this needs no new secret.
- **Endpoints:**
  - `GET /api/ingest/food` → `{ person, targets: { kcal, protein }, pending: [{ id, day, meal, note, logged_at, photo_url }] }`
    (pending meals of the last 7 days)
  - `GET /api/ingest/food/<id>/photo` → the JPEG (deleted from the database once the meal is estimated; the thumbnail stays)
  - `POST /api/ingest/food` with `{ estimates: [{ id, kcal, protein_g, carbs_g, fat_g, items: [{ name, grams, kcal, protein }], confidence, note }], notify: true }`
    Only rows that are still `pending` are updated, so a meal she corrected by hand is never overwritten. With `notify`, the
    app sends one Telegram message with the estimates and today's total.

## Prompt

```
Life OS food estimates for Maede (Europe/Amsterdam). Run quietly; never ask questions.

1. curl -sS https://life-os-nine-red.vercel.app/api/ingest/food
   (no Authorization header: the environment's network secret adds it).
   If "pending" is empty, reply "No meals waiting." and stop.

2. For each pending meal:
   - If photo_url is set: curl -sS -o /tmp/food/<id>.jpg "<photo_url>" (mkdir -p /tmp/food first), then look at the
     image with the Read tool.
   - Her "note" is her own explanation of the meal: read it first and follow it. What the food is, amounts
     ("1 cup rice", "2 skewers"), cooking fat ("1 tbsp oil"), what she left or shared ("ate half") and anything
     hidden (sauce, butter, sugar in tea) all override what the photo seems to show. Use the photo only for what
     the note doesn't say, mostly portion size (assume a standard ~26 cm dinner plate unless something in the photo
     says otherwise). Mention in your one-sentence note when her note changed the estimate.
   - No photo: estimate from the note alone, confidence "low" unless the note gives amounts.

3. Estimate each meal: list the components as items [{ name, grams, kcal, protein }], then totals kcal, protein_g,
   carbs_g, fat_g, a confidence ("low" | "medium" | "high") and a one-sentence note on the main uncertainty.
   - She mostly eats Persian home cooking: khoresht (ghormeh sabzi, gheymeh, fesenjan) made with a fair amount of oil,
     rice cooked with oil or butter, tahdig, kabab, kuku, mast-o-khiar, salads, bread with feta and walnuts. Also
     Italian and other international food. No raw meat.
   - Count cooking oil, butter, dressings and sauces explicitly: they are the usual blind spot.
   - She wants realistic numbers, not flattering ones: when unsure between two values, pick the higher one.
   - Use per-100 g values from standard nutrition tables (NEVO / USDA) for the components.

4. curl -sS -X POST https://life-os-nine-red.vercel.app/api/ingest/food -H 'content-type: application/json' \
     -d '{"estimates":[...], "notify": true}'
   Reply with the response JSON and one line per meal (meal, kcal, protein).
```
