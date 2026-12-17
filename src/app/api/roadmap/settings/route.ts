import { patchSettings } from "@/lib/settings";
import { handler, bad, json, num } from "@/lib/api";

/** Tier order (e.g. [1,3,2,4] = evaluation before Azure) and sprint hours per week. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const settings: Parameters<typeof patchSettings>[1] = {};
  const remove: "roadmapSequence"[] = [];
  if (b?.tierOrder !== undefined) {
    const t = b.tierOrder;
    if (!Array.isArray(t) || t.length !== 4 || [...t].sort().join() !== "1,2,3,4") return bad("tierOrder must be a permutation of 1-4");
    settings.roadmapTierOrder = t;
  }
  if (typeof b?.interleave === "boolean") settings.roadmapInterleave = b.interleave;
  if (typeof b?.pythonSpread === "boolean") settings.pythonSpread = b.pythonSpread;
  if (b?.sequence !== undefined) {
    if (b.sequence === null) remove.push("roadmapSequence");
    else if (Array.isArray(b.sequence) && b.sequence.every((k: unknown) => typeof k === "string" && /^[a-z0-9]{1,8}$/.test(k)) && b.sequence.length <= 60) settings.roadmapSequence = b.sequence;
    else return bad("sequence must be a list of sprint keys like \"s1\"");
  }
  // Picking a tier-based order clears a custom sequence.
  if (b?.tierOrder !== undefined || b?.interleave !== undefined) if (b?.sequence === undefined) remove.push("roadmapSequence");
  if (b?.pace !== undefined) {
    const p = num(b.pace);
    if (p == null || p < 0.5 || p > 40) return bad("pace 0.5-40 h/week");
    settings.sprintHoursPerWeek = p;
  }
  return json({ ok: true, settings: await patchSettings(me.id, settings, remove) });
});
