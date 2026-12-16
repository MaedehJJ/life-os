import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { ingestCaller } from "../../auth";

/** The meal photo as an image file, for the Claude food task (same ingest key). Gone once the meal is estimated. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await ingestCaller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("not found", { status: 404 });
  const [row] = await db.select({ photo: s.foodEntries.photo }).from(s.foodEntries)
    .where(and(eq(s.foodEntries.id, id), eq(s.foodEntries.userId, me.id)));
  const m = row?.photo ? /^data:(image\/[a-z]+);base64,(.+)$/.exec(row.photo) : null;
  if (!m) return new Response("not found", { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": "private, no-store" } });
}
