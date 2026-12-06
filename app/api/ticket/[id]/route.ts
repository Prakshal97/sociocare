import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeNowServing } from "@/lib/queue";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  const dayTickets = await prisma.ticket.findMany({
    where: { queueDayId: ticket.queueDayId },
    select: { number: true, status: true },
  });

  return NextResponse.json({
    number: ticket.number,
    status: ticket.status,
    nowServing: computeNowServing(dayTickets),
  });
}
