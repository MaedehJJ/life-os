import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json, num, str } from "@/lib/api";
import { isJpegDataUrl, isMeal, PHOTO_MAX, THUMB_MAX } from "@/lib/health";
import { todayISO } from "@/lib/dates";

export const maxDuration = 20;

/**
 * Log a meal: a photo (resized on the phone), a short description, or typed numbers.
 * Without kcal it waits as "pending" until the Claude food task estimates it (every 6 hours).
 */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return bad("Bad request");
  const meal = isMeal(b.meal) ? b.meal : null;
  if (!meal) return bad("Pick breakfast, lunch, dinner or snack");
  const note = str(b.note, 400) || null;
  const photo = b.photo == null ? null : isJpegDataUrl(b.photo, PHOTO_MAX) ? b.photo : undefined;
  const thumb = b.thumb == null ? null : isJpegDataUrl(b.thumb, THUMB_MAX) ? b.thumb : undefined;
  if (photo === undefined || thumb === undefined) return bad("That photo couldn't be read. Try another one.");
  const kcal = num(b.kcal);
  const protein = num(b.protein_g);
  if (kcal != null && (kcal < 0 || kcal > 6000)) return bad("Calories look off");
  if (!photo && !note && kcal == null) return bad("Add a photo, a description or the calories");
  const [row] = await db.insert(s.foodEntries).values({
    userId: me.id, day: isISODate(b.day) ? b.day : todayISO(me.timezone), meal, note, photo, thumb,
    status: kcal != null ? "manual" : "pending", kcal: kcal != null ? Math.round(kcal) : null,
    proteinG: protein != null && protein >= 0 && protein <= 400 ? protein : null,
    clientId: str(b.clientId, 64) || null,
  }).onConflictDoNothing().returning({ id: s.foodEntries.id, status: s.foodEntries.status });
  return json(row ?? { duplicate: true }, 201);
});
