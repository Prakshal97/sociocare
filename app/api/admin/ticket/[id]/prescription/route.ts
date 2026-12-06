import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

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
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const prescription = await prisma.prescription.findUnique({ where: { ticketId: id } });
  return NextResponse.json({ prescription });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the prescription fields." }, { status: 400 });
  }
  const { diagnosis, notes, medicines } = parsed.data;

  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const prescription = await prisma.prescription.upsert({
    where: { ticketId: id },
    create: { ticketId: id, diagnosis, notes, medicines },
    update: { diagnosis, notes, medicines },
  });

  return NextResponse.json({ ok: true, prescription });
}
