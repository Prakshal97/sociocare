import type { Role } from "@/lib/auth";

/** Reads the role middleware already verified and forwarded as a header. */
export function roleFromHeaders(headers: Headers): Role {
  return headers.get("x-session-role") === "DOCTOR" ? "DOCTOR" : "RECEPTION";
}

/** Masks a phone number for reception view: keeps first 2 and last 3 digits. */
export function maskPhone(phone: string): string {
  if (phone.length <= 5) return phone;
  const head = phone.slice(0, 2);
  const tail = phone.slice(-3);
  return `${head}${"X".repeat(phone.length - 5)}${tail}`;
}
