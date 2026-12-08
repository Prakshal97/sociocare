import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/auth";

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export function randomPassword(): string {
  // 16 chars, URL-safe, no ambiguous characters needed since it's shown once and typed carefully.
  return crypto.randomBytes(12).toString("base64url");
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

/**
 * Creates a new clinic with freshly generated Doctor's/Receptionist Desk
 * passwords. The plaintext passwords are returned exactly once — only their
 * bcrypt hashes are ever stored — so the caller must hand them off (and
 * display them) immediately; they can never be recovered afterward.
 */
export async function provisionClinic(slug: string, name: string, doctorName?: string | null) {
  const doctorPassword = randomPassword();
  const receptionPassword = randomPassword();
  const [doctorPasswordHash, receptionPasswordHash] = await Promise.all([
    bcrypt.hash(doctorPassword, 12),
    bcrypt.hash(receptionPassword, 12),
  ]);

  const clinic = await prisma.clinic.create({
    data: { slug, name, doctorName: doctorName || null, doctorPasswordHash, receptionPasswordHash },
  });

  return { clinic, doctorPassword, receptionPassword };
}

/**
 * Overwrites one of a clinic's two passwords with a freshly generated one.
 * Returns the new plaintext password exactly once, same rule as above.
 */
export async function regenerateClinicPassword(clinicId: string, role: Role) {
  const password = randomPassword();
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.clinic.update({
    where: { id: clinicId },
    data: role === "DOCTOR" ? { doctorPasswordHash: passwordHash } : { receptionPasswordHash: passwordHash },
  });
  return password;
}
