import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { roleFromHeaders } from "@/lib/session";

const bodySchema = z.object({
  clinicName: z.string().trim().min(1).max(120),
  doctorName: z.string().trim().max(120).optional(),
  registrationNo: z.string().trim().max(60).optional(),
  address: z.string().trim().max(300).optional(),
});

export async function GET() {
  const settings = await prisma.clinicSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton" },
    update: {},
  });
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const role = roleFromHeaders(req.headers);
  if (role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can change clinic settings." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the clinic details." }, { status: 400 });
  }
  const settings = await prisma.clinicSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...parsed.data },
    update: parsed.data,
  });
  return NextResponse.json({ ok: true, settings });
}
