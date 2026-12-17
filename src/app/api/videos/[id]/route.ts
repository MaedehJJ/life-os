import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, json } from "@/lib/api";
import { deleteVideo, setVideoStage } from "@/lib/youtube";
import { dayOf, stageOf, videoFields } from "../fields";

type Ctx = { params: Promise<{ id: string }> };
async function find(meId: number, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) return null;
  const [v] = await db.select().from(s.videos).where(and(eq(s.videos.id, Number(id)), eq(s.videos.userId, meId)));
  return v ?? null;
}

/** Edit a video or move it through the pipeline ({ stage, publishedOn? }). */
export const PATCH = handler<Ctx>(async (me, req, ctx) => {
  const v = await find(me.id, ctx);
  if (!v) return bad("Not found", 404);
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return bad("Bad request");
  const f = videoFields(b);
  const stage = stageOf(b.stage);
  if (b.stage !== undefined && !stage) return bad("Unknown stage");
  let row = v;
  if (Object.keys(f).length) [row] = await db.update(s.videos).set(f).where(eq(s.videos.id, v.id)).returning();
  if (stage) row = await setVideoStage(me, row, stage, dayOf(b.publishedOn));
  return json({ ok: true, video: row });
});

/** Remove a video (and its "published" log, if any). */
export const DELETE = handler<Ctx>(async (me, _req, ctx) => {
  const v = await find(me.id, ctx);
  if (!v) return bad("Not found", 404);
  await deleteVideo(me, v);
  return json({ ok: true });
});
