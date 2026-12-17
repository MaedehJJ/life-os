import { db, schema as s } from "@/db";
import { bad, handler, json, str } from "@/lib/api";
import { setVideoStage } from "@/lib/youtube";
import { dayOf, stageOf, videoFields } from "./fields";

/** Add a video, by default as an idea in the inbox (the + button sends just a title). */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return bad("Bad request");
  const f = videoFields(b);
  if (!f.title) return bad("Give it a title");
  const clientId = str(b.clientId, 64) || null;
  const [row] = await db.insert(s.videos).values({ ...f, title: f.title, userId: me.id, clientId })
    .onConflictDoNothing({ target: s.videos.clientId }).returning();
  if (!row) return json({ ok: true, duplicate: true });
  const stage = stageOf(b.stage);
  const video = stage && stage !== "idea" ? await setVideoStage(me, row, stage, dayOf(b.publishedOn)) : row;
  return json({ ok: true, video });
});
