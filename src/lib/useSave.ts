"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** For forms that need a server answer (validation), not the offline queue. */
export function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const call = async (method: string, url: string, body?: unknown): Promise<Record<string, unknown> | null> => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(url, {
        method, headers: body !== undefined ? { "content-type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError((data as { error?: string }).error ?? `Couldn't save (${res.status})`); return null; }
      router.refresh();
      return data as Record<string, unknown>;
    } catch {
      setError("You're offline. This form needs a connection.");
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { call, busy, error, setError };
}
