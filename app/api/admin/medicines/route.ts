import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

type StoredMedicine = { name?: unknown };

// Every medicine name this clinic has ever prescribed, deduplicated
// case-insensitively (keeping the first-seen casing) — powers the
// type-ahead suggestions in PrescriptionEditor. Built from prescription
// history instead of a separate maintained list, so it grows automatically
// as doctors write prescriptions.
export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const prescriptions = await prisma.prescription.findMany({
    where: { clinicId },
    select: { medicines: true },
  });

  const seen = new Map<string, string>(); // lowercase -> original casing
  for (const p of prescriptions) {
    const list = Array.isArray(p.medicines) ? (p.medicines as StoredMedicine[]) : [];
    for (const m of list) {
      const name = typeof m?.name === "string" ? m.name.trim() : "";
      if (!name) continue;
      const key = name.toLowerCase();
      if (!seen.has(key)) seen.set(key, name);
    }
  }

  const medicines = Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  return NextResponse.json({ medicines });
}
