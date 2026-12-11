import { handler, bad, json } from "@/lib/api";
import { deleteArea, ownArea, updateArea } from "@/lib/wheel-store";

type Ctx = { params: Promise<{ id: string }> };
const own = (userId: number, id: string) => (/^\d+$/.test(id) ? ownArea(userId, { id: Number(id) }) : null);

export const PATCH = handler<Ctx>(async (me, req, { params }) => {
  const area = await own(me.id, (await params).id);
  if (!area) return bad("Not found", 404);
  const r = await updateArea(me, area, await req.json().catch(() => null));
  return "error" in r ? bad(r.error) : json({ ok: true });
});

/** Deletes the area with its goals and their logs. Season items stay, unlinked. */
export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const area = await own(me.id, (await params).id);
  if (!area) return bad("Not found", 404);
  await deleteArea(area.id);
  return json({ ok: true });
});
