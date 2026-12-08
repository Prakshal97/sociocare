import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

const bodySchema = z.object({
  clinicName: z.string().trim().min(1).max(120),
  doctorName: z.string().trim().max(120).optional(),
  registrationNo: z.string().trim().max(60).optional(),
  address: z.string().trim().max(300).optional(),
  // Omitted = leave the logo unchanged; null = remove it; a data URL = replace it.
  // Client-side compression keeps this well under the cap, but it's enforced
  // here too since this is a public write endpoint.
  logoDataUrl: z.string().max(3_000_000, "That logo is too large — try a smaller image.").nullable().optional(),
});

function toSettings(clinic: {
  name: string;
  doctorName: string | null;
  registrationNo: string | null;
  address: string | null;
  logoDataUrl: string | null;
}) {
  return {
    clinicName: clinic.name,
    doctorName: clinic.doctorName,
    registrationNo: clinic.registrationNo,
    address: clinic.address,
    logoDataUrl: clinic.logoDataUrl,
  };
}

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clinic = await prisma.clinic.findUniqueOrThrow({ where: { id: session.clinicId } });
  return NextResponse.json({ settings: toSettings(clinic) });
}

export async function PUT(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can change clinic settings." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Please check the clinic details.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const { clinicName, doctorName, registrationNo, address, logoDataUrl } = parsed.data;

  const clinic = await prisma.clinic.update({
    where: { id: session.clinicId },
    data: { name: clinicName, doctorName, registrationNo, address, logoDataUrl },
  });
  return NextResponse.json({ ok: true, settings: toSettings(clinic) });
}
