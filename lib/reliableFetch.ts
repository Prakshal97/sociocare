"use client";

/**
 * Wraps fetch for write actions that must not get silently lost on a brief
 * network drop (admin marking a status, saving billing/prescription). If the
 * request fails due to a network error, it's queued in localStorage and
 * retried automatically once the browser reports it's back online, or every
 * few seconds in the background. The queue survives a page reload.
 */

const STORAGE_KEY = "sociocare_pending_actions";

type QueuedAction = {
  id: string;
  url: string;
  method: string;
  body?: string;
};

type Listener = (count: number) => void;
const listeners = new Set<Listener>();

function readQueue(): QueuedAction[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedAction[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  listeners.forEach((l) => l(queue.length));
}

export function onPendingCountChange(listener: Listener): () => void {
  listeners.add(listener);
  listener(readQueue().length);
  return () => listeners.delete(listener);
}

export function pendingCount(): number {
  return readQueue().length;
}

/**
 * Drops any queued-but-not-yet-sent writes. Call this on logout/login —
 * every queued action targets a specific clinic-scoped ticket, but retries
 * run under whatever session cookie is active *then*, not when the action
 * was queued. Without this, a write queued while offline as one clinic could
 * silently retry (and silently fail, losing the update) under a different
 * clinic's session if the device switches clinics before reconnecting.
 */
export function clearPendingQueue() {
  writeQueue([]);
}

async function tryFlush() {
  const queue = readQueue();
  if (queue.length === 0) return;
  const remaining: QueuedAction[] = [];
  for (const action of queue) {
    try {
      const res = await fetch(action.url, {
        method: action.method,
        headers: action.body ? { "Content-Type": "application/json" } : undefined,
        body: action.body,
      });
      if (!res.ok && res.status >= 500) {
        remaining.push(action); // server hiccup — retry later
      }
    } catch {
      remaining.push(action); // still offline — retry later
    }
  }
  writeQueue(remaining);
}

if (typeof window !== "undefined") {
  window.addEventListener("online", tryFlush);
  setInterval(tryFlush, 8000);
}

/**
 * Fire a write request. On a network error it's queued for retry instead of
 * throwing, so the UI can optimistically proceed. Returns `queued: true` when
 * it couldn't be sent immediately.
 */
export async function reliableFetch(
  url: string,
  options: { method: string; body?: string }
): Promise<{ ok: boolean; queued: boolean; data?: unknown }> {
  try {
    const res = await fetch(url, {
      method: options.method,
      headers: options.body ? { "Content-Type": "application/json" } : undefined,
      body: options.body,
    });
    const data = await res.json().catch(() => undefined);
    return { ok: res.ok, queued: false, data };
  } catch {
    const queue = readQueue();
    queue.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      url,
      method: options.method,
      body: options.body,
    });
    writeQueue(queue);
    return { ok: true, queued: true };
  }
}
