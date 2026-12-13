import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOrCreateTodayQueueDay, nextTicketNumber } from "@/lib/queue";
import { sendWhatsAppMessageInBackground } from "@/lib/whatsapp";
import { sessionFromHeaders } from "@/lib/session";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  age: z.coerce.number().int().min(0).max(130),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(15, "Enter a valid phone number")
    .regex(/^\+?\d{7,15}$/, "Phone number must contain only digits"),
  location: z.string().trim().max(200).optional(),
  previousVisitAt: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(1000).optional(),
  whatsappOptIn: z.coerce.boolean().optional(),
  consentGiven: z.coerce.boolean(),
});

export async function POST(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill in all fields correctly." }, { status: 400 });
  }
  const { name, age, gender, phone, location, previousVisitAt, notes, whatsappOptIn, consentGiven } = parsed.data;

  if (!consentGiven) {
    return NextResponse.json(
      { error: "Please confirm the patient's consent before adding them." },
      { status: 400 }
    );
  }

  const queueDay = await getOrCreateTodayQueueDay(clinicId);
  const number = await nextTicketNumber(queueDay.id);
  const ticket = await prisma.ticket.create({
    data: {
      number,
      name,
      age,
      gender: gender || null,
      phone,
      location: location || null,
      previousVisitAt: previousVisitAt ? new Date(previousVisitAt) : null,
      notes: notes || null,
      whatsappOptIn: whatsappOptIn ?? false,
      consentGiven: true,
      queueDayId: queueDay.id,
      clinicId,
    },
    include: { clinic: { select: { name: true, whatsappPhoneNumberId: true } } },
  });

  if (ticket.whatsappOptIn) {
    sendWhatsAppMessageInBackground(ticket, "APPOINTMENT");
  }

  return NextResponse.json({ ticketId: ticket.id, number: ticket.number });
}
