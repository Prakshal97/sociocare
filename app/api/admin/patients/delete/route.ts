import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { roleFromHeaders } from "@/lib/session";

const bodySchema = z.object({ phone: z.string().trim().min(5).max(20) });

export async function POST(req: NextRequest) {
  const role = roleFromHeaders(req.headers);
  if (role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can delete patient data." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "A phone number is required." }, { status: 400 });
  }
  const { phone } = parsed.data;

  const tickets = await prisma.ticket.findMany({ where: { phone }, select: { id: true } });
  const ticketIds = tickets.map((t) => t.id);

  await prisma.$transaction([
    prisma.whatsAppMessage.deleteMany({ where: { ticketId: { in: ticketIds } } }),
    prisma.billing.deleteMany({ where: { ticketId: { in: ticketIds } } }),
    prisma.prescription.deleteMany({ where: { ticketId: { in: ticketIds } } }),
    prisma.ticket.deleteMany({ where: { id: { in: ticketIds } } }),
  ]);

  await logAudit("DELETE_PATIENT_DATA", role, `phone=${phone}, visits_deleted=${ticketIds.length}`);

  return NextResponse.json({ ok: true, deleted: ticketIds.length });
}
