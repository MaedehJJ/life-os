import "server-only";
import { NextResponse } from "next/server";
import { getMe } from "./me";
import type { User } from "@/db/schema";

export const bad = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });

export function handler<C = unknown>(fn: (me: User, req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    const me = await getMe();
    if (!me) return bad("Not signed in or not invited", 403);
    try {
      return await fn(me, req, ctx);
    } catch (e) {
      console.error(e);
      return bad("Server error", 500);
    }
  };
}

export const isISODate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
