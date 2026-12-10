import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, num } from "@/lib/api";

/** Tier order (e.g. [1,3,2,4] = evaluation before Azure) and sprint hours per week. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const settings = { ...(me.settings ?? {}) };
  if (b?.tierOrder !== undefined) {
    const t = b.tierOrder;
    if (!Array.isArray(t) || t.length !== 4 || [...t].sort().join() !== "1,2,3,4") return bad("tierOrder must be a permutation of 1-4");
    settings.roadmapTierOrder = t;
  }
  if (typeof b?.interleave === "boolean") settings.roadmapInterleave = b.interleave;
  if (typeof b?.pythonSpread === "boolean") settings.pythonSpread = b.pythonSpread;
  if (b?.sequence !== undefined) {
    if (b.sequence === null) delete settings.roadmapSequence;
    else if (Array.isArray(b.sequence) && b.sequence.every((k: unknown) => typeof k === "string" && /^[a-z0-9]{1,8}$/.test(k)) && b.sequence.length <= 60) settings.roadmapSequence = b.sequence;
    else return bad("sequence must be a list of sprint keys like \"s1\"");
  }
  // Picking a tier-based order clears a custom sequence.
  if (b?.tierOrder !== undefined || b?.interleave !== undefined) if (b?.sequence === undefined) delete settings.roadmapSequence;
  if (b?.pace !== undefined) {
    const p = num(b.pace);
    if (p == null || p < 0.5 || p > 40) return bad("pace 0.5-40 h/week");
    settings.sprintHoursPerWeek = p;
  }
  await db.update(s.users).set({ settings }).where(eq(s.users.id, me.id));
  return json({ ok: true, settings });
});
