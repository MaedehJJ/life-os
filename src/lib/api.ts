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

export const str = (v: unknown, max = 500): string | null =>
  typeof v === "string" ? v.trim().slice(0, max) : null;
export const intIn = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : null;
export const strList = (v: unknown, maxItems = 30, max = 500): string[] | null =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, maxItems).map((x) => (x as string).trim().slice(0, max)) : null;
export const isColour = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
export const slugify = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "area";
export const json = (data: unknown, status = 200) => Response.json(data, { status });
