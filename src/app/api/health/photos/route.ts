import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json } from "@/lib/api";
import { isJpegDataUrl } from "@/lib/health";
import { todayISO } from "@/lib/dates";

export const maxDuration = 20;

/** Add a progress photo (front or side), resized on the phone to ~1080 px. */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  if (b.pose !== "front" && b.pose !== "side") return bad("Front or side?");
  if (!isJpegDataUrl(b.photo, 900_000)) return bad("That photo couldn't be read. Try another one.");
  const [row] = await db.insert(s.progressPhotos).values({ userId: me.id, day: isISODate(b.day) ? b.day : todayISO(me.timezone), pose: b.pose, photo: b.photo })
    .returning({ id: s.progressPhotos.id });
  return json(row, 201);
});
