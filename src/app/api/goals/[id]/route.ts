import { handler, bad, json } from "@/lib/api";
import { deleteGoal, updateGoal } from "@/lib/wheel-store";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler<Ctx>(async (me, req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  const r = await updateGoal(me, Number(id), await req.json().catch(() => null));
  return "error" in r ? bad(r.error, r.status) : json({ ok: true });
});

/** Deletes the goal and its logs. Use active=false to hide a goal but keep history. */
export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  return (await deleteGoal(me, Number(id))) ? json({ ok: true }) : bad("Not found", 404);
});
