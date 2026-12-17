"use client";
import { useClerk } from "@clerk/nextjs";
import { clearQueue } from "@/lib/sync";

/**
 * Signs out and leaves nothing personal on the device: the offline write queue (so it can't replay under the
 * next person who signs in here) and the service worker's saved copies of app pages.
 */
export default function SignOutButton() {
  const { signOut } = useClerk();
  const out = async () => {
    clearQueue();
    try {
      navigator.serviceWorker?.controller?.postMessage("clear-pages");
      await caches?.delete("lifeos-pages-v2");
    } catch { /* no SW or Cache API: nothing to clear */ }
    await signOut({ redirectUrl: "/sign-in" });
  };
  return <button className="btn" onClick={out}>Sign out</button>;
}
