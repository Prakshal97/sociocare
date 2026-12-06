import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  amount: z.coerce.number().min(0).max(1_000_000),
  method: z.enum(["CASH", "UPI"]),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid amount and payment method." }, { status: 400 });
  }
  const { amount, method } = parsed.data;

  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const billing = await prisma.billing.upsert({
    where: { ticketId: id },
    create: { ticketId: id, amount, method },
    update: { amount, method, paidAt: new Date() },
  });

  return NextResponse.json({ ok: true, billing });
}
