"use client";

// A session can expire mid-shift (see SESSION_TTL_MS in lib/auth.ts). Every
// admin page's read fetch should go through this so an expired session sends
// staff back to a login screen instead of leaving the page stuck on
// "Loading..." or silently showing empty data as if there were none.

const SLUG_STORAGE_KEY = "sociocare_clinic_slug";

export function rememberClinicSlug(slug: string | null | undefined) {
  if (typeof window === "undefined" || !slug) return;
  window.localStorage.setItem(SLUG_STORAGE_KEY, slug);
}

export function getRememberedClinicSlug(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SLUG_STORAGE_KEY);
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  const slug = window.localStorage.getItem(SLUG_STORAGE_KEY);
  const next = encodeURIComponent(window.location.pathname);
  window.location.href = slug ? `/admin/login/${slug}?next=${next}` : `/admin/login?next=${next}`;
}

/**
 * For callers that need to branch on other statuses (e.g. 403 "wrong
 * desk") themselves and so can't use adminFetchJson directly. Call this
 * first with the raw fetch Response; if it returns true, a redirect to
 * login is already underway and the caller should stop processing.
 */
export function redirectIfUnauthorized(res: Response): boolean {
  if (res.status === 401) {
    redirectToLogin();
    return true;
  }
  return false;
}

/**
 * Fetches JSON from an /api/admin/* route. On a 401 (expired/invalid
 * session) it redirects to this clinic's login page and returns null instead
 * of resolving with an error payload the caller might otherwise render as if
 * it were real (empty) data.
 */
export async function adminFetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T | null> {
  const res = await fetch(url, init);
  if (res.status === 401) {
    redirectToLogin();
    return null;
  }
  return res.json().catch(() => null);
}
