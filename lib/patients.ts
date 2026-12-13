import type { Role } from "@/lib/auth";
import { maskPhone } from "@/lib/session";
import { prisma } from "@/lib/prisma";

type TicketForGrouping = {
  id: string;
  phone: string;
  name: string;
  age: number;
  gender: string | null;
  location: string | null;
  createdAt: Date;
  number: number;
  status: string;
  queueDay: { date: string };
  billing: { amount: number; method: string } | null;
  prescription: { id: string } | null;
};

/**
 * Groups a clinic's tickets into "one patient per phone number" summaries,
 * each with its visits sorted oldest-to-newest. Shared by the search and
 * overview endpoints so both represent a patient identically.
 */
export function groupTicketsByPhone(tickets: TicketForGrouping[], role: Role) {
  const byPhone = new Map<string, TicketForGrouping[]>();
  for (const t of tickets) {
    const list = byPhone.get(t.phone) || [];
    list.push(t);
    byPhone.set(t.phone, list);
  }

  return Array.from(byPhone.entries()).map(([phone, visits]) => {
    const sorted = [...visits].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const latest = sorted[sorted.length - 1];
    return {
      phone: role === "DOCTOR" ? phone : maskPhone(phone),
      name: latest.name,
      age: latest.age,
      gender: latest.gender,
      location: latest.location,
      lastVisitDate: latest.queueDay.date,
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
}

/**
 * Clinic-wide new vs. returning patient counts, by distinct phone number — a
 * patient is "returning" if they have more than one ticket ever at this
 * clinic. Same definition as groupTicketsByPhone's isReturning flag, just
 * aggregated across the whole clinic instead of the recent-tickets sample.
 */
export async function countNewReturning(clinicId: string): Promise<{ newCount: number; returningCount: number }> {
  const perPhone = await prisma.ticket.groupBy({
    by: ["phone"],
    where: { clinicId },
    _count: { _all: true },
  });
  let newCount = 0;
  let returningCount = 0;
  for (const p of perPhone) {
    if (p._count._all > 1) returningCount++;
    else newCount++;
  }
  return { newCount, returningCount };
}
