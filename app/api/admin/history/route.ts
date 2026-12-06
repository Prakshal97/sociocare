import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeNowServing } from "@/lib/queue";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  if (!date) {
    return NextResponse.json({ error: "date query param is required" }, { status: 400 });
  }

  const queueDay = await prisma.queueDay.findUnique({ where: { date } });
  if (!queueDay) {
    return NextResponse.json({ date, nowServing: 0, tickets: [] });
  }

  const tickets = await prisma.ticket.findMany({
    where: { queueDayId: queueDay.id },
    orderBy: { number: "asc" },
    include: { billing: true, prescription: { select: { id: true } } },
  });

  return NextResponse.json({ date, nowServing: computeNowServing(tickets), tickets });
}
