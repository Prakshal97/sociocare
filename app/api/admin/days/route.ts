import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const days = await prisma.queueDay.findMany({
    orderBy: { date: "desc" },
    select: { date: true, _count: { select: { tickets: true } } },
  });
  return NextResponse.json({
    days: days.map((d) => ({ date: d.date, ticketCount: d._count.tickets })),
  });
}
