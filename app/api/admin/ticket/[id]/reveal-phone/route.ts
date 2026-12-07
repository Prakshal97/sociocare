import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({ where: { id, clinicId }, select: { phone: true } });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  await logAudit("VIEW_PHONE", role, clinicId, `ticketId=${id}`);
  return NextResponse.json({ phone: ticket.phone });
}
