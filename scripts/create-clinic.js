// Provisions a new clinic (tenant) on the SocioCare platform.
//
// Usage:
//   node scripts/create-clinic.js <slug> "<Clinic Name>" ["Doctor Name"]
//
// Generates a strong random Doctor's Desk and Receptionist Desk password,
// stores only their bcrypt hashes, and prints the plaintext passwords once
// so you can hand them to the clinic securely. They are never logged or
// written anywhere else.

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function randomPassword() {
  // 16 chars, URL-safe, no ambiguous characters needed since it's shown once and typed carefully.
  return crypto.randomBytes(12).toString("base64url");
}

async function main() {
  const [slug, name, doctorName] = process.argv.slice(2);
  if (!slug || !name) {
    console.error('Usage: node scripts/create-clinic.js <slug> "<Clinic Name>" ["Doctor Name"]');
    process.exit(1);
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    console.error("Slug must be lowercase letters, numbers and hyphens only (used in the login URL).");
    process.exit(1);
  }

  const existing = await prisma.clinic.findUnique({ where: { slug } });
  if (existing) {
    console.error(`A clinic with slug "${slug}" already exists.`);
    process.exit(1);
  }

  const doctorPassword = randomPassword();
  const receptionPassword = randomPassword();
  const doctorPasswordHash = await bcrypt.hash(doctorPassword, 12);
  const receptionPasswordHash = await bcrypt.hash(receptionPassword, 12);

  const clinic = await prisma.clinic.create({
    data: {
      slug,
      name,
      doctorName: doctorName || null,
      doctorPasswordHash,
      receptionPasswordHash,
    },
  });

  console.log("\nClinic created:");
  console.log(`  Name:          ${clinic.name}`);
  console.log(`  Login link:    /admin/login/${clinic.slug}`);
  console.log(`  Doctor's Desk password:      ${doctorPassword}`);
  console.log(`  Receptionist Desk password:  ${receptionPassword}`);
  console.log("\nHand these passwords to the clinic over a secure channel now — they are not stored");
  console.log("anywhere in plaintext and cannot be recovered or displayed again.\n");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
