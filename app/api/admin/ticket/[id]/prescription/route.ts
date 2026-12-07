import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";

const medicineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  dosage: z.string().trim().max(60).optional().default(""),
  frequency: z.string().trim().max(60).optional().default(""),
  duration: z.string().trim().max(60).optional().default(""),
  instructions: z.string().trim().max(200).optional().default(""),
});

const bodySchema = z.object({
  diagnosis: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
  medicines: z.array(medicineSchema).max(30).default([]),
  photoDataUrl: z.string().max(3_000_000).optional().nullable(),
  followUpDate: z.string().trim().max(20).optional().nullable(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({ where: { id, clinicId }, select: { id: true } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  const prescription = await prisma.prescription.findUnique({ where: { ticketId: id } });
  await logAudit("VIEW_PRESCRIPTION", role, clinicId, `ticketId=${id}`);
  return NextResponse.json({ prescription });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the prescription fields." }, { status: 400 });
  }
  const { diagnosis, notes, medicines, photoDataUrl, followUpDate } = parsed.data;

  const ticket = await prisma.ticket.findUnique({ where: { id, clinicId } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  // Reception can only attach a scanned/paper prescription photo — clinical
  // fields (diagnosis, medicines, notes, follow-up) are doctor-only, and any
  // such values sent by a non-doctor session are ignored rather than trusted.
  if (role !== "DOCTOR") {
    const existing = await prisma.prescription.upsert({
      where: { ticketId: id },
      create: { ticketId: id, clinicId, photoDataUrl: photoDataUrl || null },
      update: { photoDataUrl: photoDataUrl || null },
    });
    return NextResponse.json({ ok: true, prescription: existing });
  }

  const data = {
    diagnosis,
    notes,
    medicines,
    photoDataUrl: photoDataUrl || null,
    followUpDate: followUpDate ? new Date(followUpDate) : null,
  };

  const prescription = await prisma.prescription.upsert({
    where: { ticketId: id },
    create: { ticketId: id, clinicId, ...data },
    update: data,
  });

  return NextResponse.json({ ok: true, prescription });
}
