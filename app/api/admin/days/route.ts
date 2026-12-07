import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const days = await prisma.queueDay.findMany({
    where: { clinicId: session.clinicId },
    orderBy: { date: "desc" },
    select: { date: true, _count: { select: { tickets: true } } },
  });
  return NextResponse.json({
    days: days.map((d) => ({ date: d.date, ticketCount: d._count.tickets })),
  });
}
