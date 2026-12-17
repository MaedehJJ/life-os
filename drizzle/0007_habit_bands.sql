-- Gym and runs are both 2–3 a week (decided 17 Dec 2026). Only touches the seeded value, never one edited in the app.
UPDATE "goal" SET "type" = 'range', "target_min" = 2, "target_max" = 3
  WHERE "key" = 'run' AND "target_min" = 3 AND "target_max" IS NULL;
--> statement-breakpoint
-- Mobility becomes a real goal with logs (it was a list of days in app_user.settings.mobilityDays).
INSERT INTO "goal" ("user_id", "area_id", "key", "title", "type", "period", "target_min", "target_max", "unit", "sort")
  SELECT a."user_id", a."id", 'mobility', '10-minute mobility', 'range', 'week', 5, 7, 'days',
         coalesce((SELECT max(g."sort") + 1 FROM "goal" g WHERE g."user_id" = a."user_id"), 0)
  FROM "area" a
  WHERE a."key" = 'health'
    AND NOT EXISTS (SELECT 1 FROM "goal" g WHERE g."user_id" = a."user_id" AND g."key" = 'mobility');
--> statement-breakpoint
INSERT INTO "log" ("user_id", "goal_id", "day", "value", "meta", "client_id")
  SELECT u."id", g."id", d.day::date, 1, '{"via":"mobility"}'::jsonb, 'mobility:' || u."id" || ':' || d.day
  FROM "app_user" u
  JOIN "goal" g ON g."user_id" = u."id" AND g."key" = 'mobility'
  CROSS JOIN LATERAL jsonb_array_elements_text(coalesce(u."settings"->'mobilityDays', '[]'::jsonb)) AS d(day)
  ON CONFLICT ("client_id") DO NOTHING;
--> statement-breakpoint
UPDATE "app_user" SET "settings" = "settings" - 'mobilityDays' WHERE "settings" ? 'mobilityDays';
