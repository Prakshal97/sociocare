// Signed, stateless session tokens for the SocioKraft platform-admin panel
// (/platform) — completely separate from clinic sessions (lib/auth.ts):
// different cookie name, different secret, no clinicId. This is deliberately
// NOT shared code with lib/auth.ts — it's small, security-critical, and
// keeping it independent means a change to clinic auth can never accidentally
// affect platform auth or vice versa.

export const PLATFORM_SESSION_COOKIE = "platform_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

function getSecret(): string {
  const secret = process.env.PLATFORM_SESSION_SECRET;
  if (!secret) throw new Error("PLATFORM_SESSION_SECRET env var is not set");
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

export async function createPlatformSessionToken(): Promise<string> {
  const payload = JSON.stringify({ exp: Date.now() + SESSION_TTL_MS });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const sig = await hmac(payloadB64);
  return `${payloadB64}.${toBase64Url(sig)}`;
}

export async function verifyPlatformSessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return false;
  try {
    const expectedSig = await hmac(payloadB64);
    const expectedB64 = toBase64Url(expectedSig);
    if (expectedB64.length !== sigB64.length) return false;
    let diff = 0;
    for (let i = 0; i < expectedB64.length; i++) {
      diff |= expectedB64.charCodeAt(i) ^ sigB64.charCodeAt(i);
    }
    if (diff !== 0) return false;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    return typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

/** Constant-time comparison of the submitted password against PLATFORM_ADMIN_PASSWORD. */
export function checkPlatformPassword(password: string): boolean {
  const expected = process.env.PLATFORM_ADMIN_PASSWORD;
  if (!expected) throw new Error("PLATFORM_ADMIN_PASSWORD env var is not set");
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
