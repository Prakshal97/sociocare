import { prisma } from "@/lib/prisma";

export type WhatsAppMessageKind = "APPOINTMENT" | "FOLLOW_UP" | "REVIEW_REQUEST";

const DEFAULT_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";
const GOOGLE_REVIEW_URL = process.env.GOOGLE_REVIEW_URL;

/** The clinic's own verified number if set, else the shared default. */
function resolvePhoneNumberId(clinicPhoneNumberId: string | null | undefined): string | undefined {
  return clinicPhoneNumberId || DEFAULT_PHONE_NUMBER_ID;
}

export function isWhatsAppConfiguredForClinic(clinicPhoneNumberId: string | null | undefined): boolean {
  return Boolean(resolvePhoneNumberId(clinicPhoneNumberId) && ACCESS_TOKEN);
}

function buildMessageText(
  kind: WhatsAppMessageKind,
  ticket: { name: string; number: number; clinic: { name: string } }
): string {
  const clinicName = ticket.clinic.name;
  switch (kind) {
    case "APPOINTMENT":
      return `Hi ${ticket.name}, you're token no. ${ticket.number} at ${clinicName} today. We'll see you soon!`;
    case "FOLLOW_UP":
      return `Hi ${ticket.name}, this is a follow-up reminder from ${clinicName}. Please let us know how you're doing, or book your next visit.`;
    case "REVIEW_REQUEST":
      return GOOGLE_REVIEW_URL
        ? `Hi ${ticket.name}, thank you for visiting ${clinicName}! If you have a moment, a Google review helps us a lot: ${GOOGLE_REVIEW_URL}`
        : `Hi ${ticket.name}, thank you for visiting ${clinicName}! We'd love it if you could leave us a review.`;
  }
}

type MessageTicket = {
  id: string;
  name: string;
  number: number;
  phone: string;
  clinicId: string;
  clinic: { name: string; whatsappPhoneNumberId: string | null };
};

/** Posts one text message to the Meta WhatsApp Cloud API. Throws on failure. */
async function postMetaTextMessage(phoneNumberId: string, to: string, text: string): Promise<void> {
  const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: text },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Meta API ${res.status}: ${body.slice(0, 300)}`);
  }
}

/**
 * Sends a WhatsApp message via the Meta WhatsApp Cloud API and logs the
 * attempt. Sends from the clinic's own verified number if set, else the
 * shared default. If neither a phone number nor WHATSAPP_ACCESS_TOKEN is
 * configured, this silently records a SKIPPED_NOT_CONFIGURED entry instead
 * of failing the caller.
 */
export async function sendWhatsAppMessage(ticket: MessageTicket, kind: WhatsAppMessageKind): Promise<void> {
  const phoneNumberId = resolvePhoneNumberId(ticket.clinic.whatsappPhoneNumberId);
  if (!phoneNumberId || !ACCESS_TOKEN) {
    await prisma.whatsAppMessage.create({
      data: { ticketId: ticket.id, clinicId: ticket.clinicId, kind, status: "SKIPPED_NOT_CONFIGURED" },
    });
    return;
  }

  try {
    await postMetaTextMessage(phoneNumberId, ticket.phone, buildMessageText(kind, ticket));
    await prisma.whatsAppMessage.create({
      data: { ticketId: ticket.id, clinicId: ticket.clinicId, kind, status: "SENT" },
    });
  } catch (err) {
    await prisma.whatsAppMessage.create({
      data: {
        ticketId: ticket.id,
        clinicId: ticket.clinicId,
        kind,
        status: "FAILED",
        error: err instanceof Error ? err.message : String(err),
      },
    });
  }
}

/** Fire-and-forget wrapper so a WhatsApp send never blocks or fails an API response. */
export function sendWhatsAppMessageInBackground(ticket: MessageTicket, kind: WhatsAppMessageKind): void {
  if (!ticket.phone) return;
  sendWhatsAppMessage(ticket, kind).catch(() => {
    // already logged inside sendWhatsAppMessage
  });
}

type MessageAppointment = {
  id: string;
  name: string;
  phone: string;
  type: "CONSULTATION" | "FOLLOW_UP";
  scheduledAt: Date;
  clinicId: string;
};

/**
 * Manually-triggered (staff taps "Remind") appointment reminder — same send
 * + logging pattern as sendWhatsAppMessage, but logs against appointmentId
 * instead of ticketId since an appointment has no Ticket row.
 */
export async function sendAppointmentReminder(
  appointment: MessageAppointment,
  clinic: { name: string; whatsappPhoneNumberId: string | null }
): Promise<void> {
  const phoneNumberId = resolvePhoneNumberId(clinic.whatsappPhoneNumberId);
  const base = {
    appointmentId: appointment.id,
    clinicId: appointment.clinicId,
    kind: "APPOINTMENT" as const,
  };
  if (!phoneNumberId || !ACCESS_TOKEN) {
    await prisma.whatsAppMessage.create({ data: { ...base, status: "SKIPPED_NOT_CONFIGURED" } });
    return;
  }

  const when = appointment.scheduledAt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  const typeLabel = appointment.type === "FOLLOW_UP" ? "follow-up" : "consultation";
  const text = `Hi ${appointment.name}, reminder: you have a ${typeLabel} appointment at ${clinic.name} on ${when}.`;

  try {
    await postMetaTextMessage(phoneNumberId, appointment.phone, text);
    await prisma.whatsAppMessage.create({ data: { ...base, status: "SENT" } });
  } catch (err) {
    await prisma.whatsAppMessage.create({
      data: { ...base, status: "FAILED", error: err instanceof Error ? err.message : String(err) },
    });
  }
}
