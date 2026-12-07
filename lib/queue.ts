import { prisma } from "@/lib/prisma";

const CLINIC_TZ = process.env.CLINIC_TZ || "Asia/Kolkata";

/** Today's date as "YYYY-MM-DD" in the clinic's local timezone. */
export function todayDateStr(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

/** Finds today's QueueDay for a clinic, creating it (with a fresh QR token) if it doesn't exist yet. */
export async function getOrCreateTodayQueueDay(clinicId: string) {
  const date = todayDateStr();
  const existing = await prisma.queueDay.findUnique({ where: { clinicId_date: { clinicId, date } } });
  if (existing) return existing;
  try {
    return await prisma.queueDay.create({ data: { date, clinicId } });
  } catch {
    // Lost a create race to a concurrent request; the row now exists.
    return prisma.queueDay.findUniqueOrThrow({ where: { clinicId_date: { clinicId, date } } });
  }
}

/**
 * Atomically assigns the next sequential ticket number for a queue day.
 * Uses an atomic UPDATE ... RETURNING so concurrent submissions can never
 * be handed the same number. Scoped by clinicId belongs to whoever already
 * resolved queueDayId (via a clinic-scoped lookup above), so no extra
 * clinic check is needed on this raw update.
 */
export async function nextTicketNumber(queueDayId: string): Promise<number> {
  const rows = await prisma.$queryRaw<{ lastNumber: number }[]>`
    UPDATE "QueueDay"
    SET "lastNumber" = "lastNumber" + 1
    WHERE "id" = ${queueDayId}
    RETURNING "lastNumber"
  `;
  if (!rows[0]) throw new Error("QueueDay not found");
  return rows[0].lastNumber;
}

/** The number currently being served: the highest ticket number that's been called at all. */
export function computeNowServing(tickets: { number: number; status: string }[]): number {
  let max = 0;
  for (const t of tickets) {
    if ((t.status === "CHECKED_IN" || t.status === "COMPLETED") && t.number > max) {
      max = t.number;
    }
  }
  return max;
}
