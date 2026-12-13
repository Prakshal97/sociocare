import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";
import { groupTicketsByPhone, countNewReturning } from "@/lib/patients";

// The Patients page's default (pre-search) view — a total count and a
// recently-active patient list, instead of a blank screen until 3+
// characters are typed into search.
export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const [distinctPhones, recentTickets, { newCount, returningCount }] = await Promise.all([
    prisma.ticket.findMany({ where: { clinicId }, distinct: ["phone"], select: { phone: true } }),
    prisma.ticket.findMany({
      where: { clinicId },
      include: { queueDay: { select: { date: true } }, billing: true, prescription: { select: { id: true } } },
      orderBy: { createdAt: "desc" },
      take: 100, // enough rows to cover ~20 distinct patients even with repeat visitors
    }),
    countNewReturning(clinicId),
  ]);

  const recent = groupTicketsByPhone(recentTickets, role)
    .sort((a, b) => (a.lastVisitDate < b.lastVisitDate ? 1 : -1))
    .slice(0, 20);

  return NextResponse.json({ totalPatients: distinctPhones.length, newCount, returningCount, recent });
}
