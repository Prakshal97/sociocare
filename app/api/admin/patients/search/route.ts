import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { maskPhone, sessionFromHeaders } from "@/lib/session";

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
  // were ever dropped, so it's the one place we double-check it directly
  // below too.
  const tickets = await prisma.ticket.findMany({
    where: {
      clinicId,
      OR: [{ phone: { contains: q } }, { name: { contains: q, mode: "insensitive" } }],
    },
    include: { queueDay: { select: { date: true } }, billing: true, prescription: { select: { id: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  // Group by phone number — each phone is "one patient" across visits
  // within this clinic. (Two different clinics can coincidentally share a
  // patient's phone number; they must never be merged into one record.)
  const byPhone = new Map<string, typeof tickets>();
  for (const t of tickets) {
    if (t.clinicId !== clinicId) continue; // belt-and-suspenders, see comment above
    const list = byPhone.get(t.phone) || [];
    list.push(t);
    byPhone.set(t.phone, list);
  }

  const patients = Array.from(byPhone.entries()).map(([phone, visits]) => {
    const sorted = [...visits].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const latest = sorted[sorted.length - 1];
    return {
      phone: role === "DOCTOR" ? phone : maskPhone(phone),
      name: latest.name,
      age: latest.age,
      location: latest.location,
      visitCount: sorted.length,
      isReturning: sorted.length > 1,
      visits: sorted.map((v) => ({
        ticketId: v.id,
        date: v.queueDay.date,
        number: v.number,
        status: v.status,
        billing: v.billing,
        hasPrescription: Boolean(v.prescription),
      })),
    };
  });

  await logAudit("VIEW_PATIENT_HISTORY", role, clinicId, `query="${q}", results=${patients.length}`);

  return NextResponse.json({ patients });
}
