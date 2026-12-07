import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

const bodySchema = z.object({
  clinicName: z.string().trim().min(1).max(120),
  doctorName: z.string().trim().max(120).optional(),
  registrationNo: z.string().trim().max(60).optional(),
  address: z.string().trim().max(300).optional(),
});

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clinic = await prisma.clinic.findUniqueOrThrow({ where: { id: session.clinicId } });
  return NextResponse.json({
    settings: {
      clinicName: clinic.name,
      doctorName: clinic.doctorName,
      registrationNo: clinic.registrationNo,
      address: clinic.address,
    },
  });
}

export async function PUT(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can change clinic settings." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the clinic details." }, { status: 400 });
  }
  const { clinicName, doctorName, registrationNo, address } = parsed.data;

  const clinic = await prisma.clinic.update({
    where: { id: session.clinicId },
    data: { name: clinicName, doctorName, registrationNo, address },
  });
  return NextResponse.json({
    ok: true,
    settings: {
      clinicName: clinic.name,
      doctorName: clinic.doctorName,
      registrationNo: clinic.registrationNo,
      address: clinic.address,
    },
  });
}
