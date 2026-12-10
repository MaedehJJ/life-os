"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { flush, onQueue } from "@/lib/sync";

/** Registers the service worker, replays queued writes when online, and shows an offline pill. */
export default function SyncAgent() {
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [queued, setQueued] = useState(0);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    setOnline(navigator.onLine);
    const off = onQueue(setQueued);
    const goOnline = async () => {
      setOnline(true);
      const left = await flush();
      if (left === 0) router.refresh();
    };
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    const onVisible = () => { if (document.visibilityState === "visible" && navigator.onLine) goOnline(); };
    document.addEventListener("visibilitychange", onVisible);
    if (navigator.onLine) flush();
    return () => {
      off();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  if (online && !queued) return null;
  return (
    <div className="offline" role="status">
      {!online ? `Offline${queued ? ` · ${queued} change${queued > 1 ? "s" : ""} waiting` : " · showing saved data"}` : `Syncing ${queued}…`}
    </div>
  );
}
