import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { maskPhone, roleFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 3) {
    return NextResponse.json({ patients: [] });
  }
  const role = roleFromHeaders(req.headers);

  const tickets = await prisma.ticket.findMany({
    where: {
      OR: [{ phone: { contains: q } }, { name: { contains: q, mode: "insensitive" } }],
    },
    include: { queueDay: { select: { date: true } }, billing: true, prescription: { select: { id: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  // Group by phone number — each phone is "one patient" across visits.
  const byPhone = new Map<string, typeof tickets>();
  for (const t of tickets) {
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

  await logAudit("VIEW_PATIENT_HISTORY", role, `query="${q}", results=${patients.length}`);

  return NextResponse.json({ patients });
}
