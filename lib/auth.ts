// Signed, stateless admin session tokens using HMAC-SHA256 via Web Crypto
// (works in both the Edge middleware runtime and Node route handlers).
//
// Every session is scoped to exactly one clinic — there is no "global
// admin" anymore. A token always carries clinicId alongside role, and
// every protected route must use both.

export const SESSION_COOKIE = "clinic_admin_session";
// Covers a full clinic shift with buffer. The cookie's own maxAge (set
// wherever this cookie is issued) must match this, or the cookie expires
// out from under a still-valid signed token.
export const SESSION_TTL_MS = 16 * 60 * 60 * 1000;

export type Role = "RECEPTION" | "DOCTOR";
export type Session = { clinicId: string; role: Role };

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET env var is not set");
  return secret;
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let str = "";
  for (const b of arr) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const str = atob(b64);
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i);
  return arr;
}

async function hmac(data: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
}

export async function createSessionToken(clinicId: string, role: Role): Promise<string> {
  const payload = JSON.stringify({ clinicId, role, exp: Date.now() + SESSION_TTL_MS });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const sig = await hmac(payloadB64);
  return `${payloadB64}.${toBase64Url(sig)}`;
}

/** Verifies the token's signature and expiry, returning its clinic + role if valid. */
export async function verifySessionToken(token: string | undefined | null): Promise<Session | null> {
  if (!token) return null;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;
  try {
    const expectedSig = await hmac(payloadB64);
    const expectedB64 = toBase64Url(expectedSig);
    if (expectedB64.length !== sigB64.length) return null;
    // constant-time-ish comparison
    let diff = 0;
    for (let i = 0; i < expectedB64.length; i++) {
      diff |= expectedB64.charCodeAt(i) ^ sigB64.charCodeAt(i);
    }
    if (diff !== 0) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (typeof payload.exp !== "number" || payload.exp <= Date.now()) return null;
    if (typeof payload.clinicId !== "string" || !payload.clinicId) return null;
    return { clinicId: payload.clinicId, role: payload.role === "DOCTOR" ? "DOCTOR" : "RECEPTION" };
  } catch {
    return null;
  }
}

/** Reads and verifies the session from a Next.js cookies() store (server components/routes). */
export async function getSession(
  cookieStore: { get(name: string): { value: string } | undefined }
): Promise<Session | null> {
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}
