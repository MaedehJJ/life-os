import { safeEqual, sign } from "./secret";

/** How long a "Connect Telegram" link works. Short, so a leaked or screenshotted link can't rebind the bot later. */
export const LINK_TTL_S = 60 * 60;

/** Deep-link payload for /start: "<userId>_<expiry, base36 seconds>_<sig>" (Telegram allows [A-Za-z0-9_-], max 64). */
export function linkCode(userId: number, now = Date.now()) {
  const exp = Math.floor(now / 1000 + LINK_TTL_S).toString(36);
  const sig = sign("tg-link", `${userId}:${exp}`, 20);
  return sig ? `${userId}_${exp}_${sig}` : null;
}

/** The user id from a /start payload, or null if it's forged, malformed or expired. */
export function readLinkCode(code: string, now = Date.now()): number | null {
  const m = /^(\d{1,9})_([0-9a-z]{1,10})_([A-Za-z0-9_-]{20})$/.exec(code);
  if (!m) return null;
  if (parseInt(m[2], 36) * 1000 < now) return null;
  const sig = sign("tg-link", `${m[1]}:${m[2]}`, 20);
  return sig && safeEqual(sig, m[3]) ? Number(m[1]) : null;
}
