import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { roleFromHeaders } from "@/lib/session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const role = roleFromHeaders(req.headers);
  const ticket = await prisma.ticket.findUnique({ where: { id }, select: { phone: true } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  await logAudit("VIEW_PHONE", role, `ticketId=${id}`);
  return NextResponse.json({ phone: ticket.phone });
}
