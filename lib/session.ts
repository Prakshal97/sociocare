import type { Role } from "@/lib/auth";

/**
 * Reads the session middleware already verified and forwarded as headers.
 * Returns null if either piece is missing — callers must treat that as
 * unauthenticated rather than guessing a clinic.
 */
export function sessionFromHeaders(
  headers: { get(name: string): string | null }
): { role: Role; clinicId: string } | null {
  const clinicId = headers.get("x-session-clinic-id");
  if (!clinicId) return null;
  const role: Role = headers.get("x-session-role") === "DOCTOR" ? "DOCTOR" : "RECEPTION";
  return { role, clinicId };
}

/** Masks a phone number for reception view: keeps first 2 and last 3 digits. */
export function maskPhone(phone: string): string {
  if (phone.length <= 5) return phone;
  const head = phone.slice(0, 2);
  const tail = phone.slice(-3);
  return `${head}${"X".repeat(phone.length - 5)}${tail}`;
}
