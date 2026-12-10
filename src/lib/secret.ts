import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** LINK_SECRET signs the calendar feed URL, Telegram link codes and the Telegram webhook secret. */
export function linkSecret(): string | null {
  const v = process.env.LINK_SECRET;
  return v && v.length >= 24 ? v : null;
}

export function sign(purpose: string, value: string | number, len = 24): string | null {
  const key = linkSecret();
  if (!key) return null;
  return createHmac("sha256", key).update(`${purpose}:${value}`).digest("base64url").slice(0, len);
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** "<id>.<sig>" tokens: the id is readable, the signature proves we issued it. */
export function makeToken(purpose: string, id: number, len = 24) {
  const sig = sign(purpose, id, len);
  return sig ? `${id}.${sig}` : null;
}

export function readToken(purpose: string, token: string, len = 24): number | null {
  const m = /^(\d{1,9})[._]([A-Za-z0-9_-]+)$/.exec(token);
  if (!m) return null;
  const sig = sign(purpose, Number(m[1]), len);
  return sig && safeEqual(sig, m[2]) ? Number(m[1]) : null;
}
