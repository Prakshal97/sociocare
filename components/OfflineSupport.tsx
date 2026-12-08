"use client";

import { useEffect, useState } from "react";

/**
 * Registers the offline-cache service worker (public/sw.js) and shows a
 * banner when the browser reports it's offline. Scoped to the admin area
 * only — mounted once inside AdminShell, not on the public patient-facing
 * pages.
 */
export default function OfflineSupport() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline caching is a nice-to-have, not a hard requirement —
        // if registration fails (e.g. unsupported browser), the app just
        // behaves as it always did without it.
      });
    }
  }, []);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="sticky top-0 z-30 bg-amber-500 text-amber-950 text-xs sm:text-sm font-medium text-center py-1.5 px-3">
      You&apos;re offline — showing the last data loaded while connected. Changes won&apos;t save until you&apos;re back online.
    </div>
  );
}

/** Tells the service worker to drop its cached data — call this on logout. */
export function clearOfflineCache() {
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage("clear-cache");
  }
}
