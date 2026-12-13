import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";
import { groupTicketsByPhone } from "@/lib/patients";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 3) {
    return NextResponse.json({ patients: [] });
  }

  // clinicId is always ANDed in alongside the OR, never inside it — this is
  // the search endpoint most likely to leak across tenants if that clause
  // were ever dropped, so it's re-checked directly below too.
  const tickets = await prisma.ticket.findMany({
    where: {
      clinicId,
      OR: [{ phone: { contains: q } }, { name: { contains: q, mode: "insensitive" } }],
    },
    include: { queueDay: { select: { date: true } }, billing: true, prescription: { select: { id: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const patients = groupTicketsByPhone(
    tickets.filter((t) => t.clinicId === clinicId),
    role
  );

  await logAudit("VIEW_PATIENT_HISTORY", role, clinicId, `query="${q}", results=${patients.length}`);

  return NextResponse.json({ patients });
}
