"use client";
/**
 * Writes go through `send`. If the network is down the request is queued in localStorage and
 * replayed in order when the browser is back online (or on the next app start).
 * Log creation is idempotent on clientId; the other endpoints are PUT/PATCH/DELETE, so replay is safe.
 */
type Req = { method: "POST" | "PUT" | "PATCH" | "DELETE"; url: string; body?: unknown };
const KEY = "lifeos-queue-v1";
const listeners = new Set<(n: number) => void>();

const read = (): Req[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
};
const write = (q: Req[]) => {
  localStorage.setItem(KEY, JSON.stringify(q));
  listeners.forEach((l) => l(q.length));
};

async function doFetch(r: Req) {
  return fetch(r.url, {
    method: r.method,
    headers: r.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: r.body !== undefined ? JSON.stringify(r.body) : undefined,
    credentials: "same-origin",
  });
}

/** Returns true if the server accepted it now, false if it was queued for later. */
export async function send(r: Req): Promise<boolean> {
  if (read().length || (typeof navigator !== "undefined" && !navigator.onLine)) {
    write([...read(), r]);
    return false;
  }
  try {
    const res = await doFetch(r);
    if (res.status >= 500) throw new Error(String(res.status));
    return res.ok;
  } catch {
    write([...read(), r]);
    return false;
  }
}

let flushing = false;
export async function flush(): Promise<number> {
  if (flushing) return read().length;
  flushing = true;
  try {
    let q = read();
    while (q.length) {
      try {
        const res = await doFetch(q[0]);
        if (res.status >= 500) break; // try again later
      } catch {
        break; // still offline
      }
      q = q.slice(1); // 2xx or 4xx: done (a 4xx would never succeed on retry)
      write(q);
    }
    return q.length;
  } finally {
    flushing = false;
  }
}

export function onQueue(fn: (n: number) => void) {
  listeners.add(fn);
  fn(read().length);
  return () => { listeners.delete(fn); };
}

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);

/** Drop queued writes (sign-out: they belong to the person leaving, not the next one on this device). */
export function clearQueue() {
  try { write([]); } catch { /* storage unavailable */ }
}
