import { prisma } from "@/lib/prisma";

export type WhatsAppMessageKind = "APPOINTMENT" | "FOLLOW_UP" | "REVIEW_REQUEST";

const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";
const GOOGLE_REVIEW_URL = process.env.GOOGLE_REVIEW_URL;

function isConfigured() {
  return Boolean(PHONE_NUMBER_ID && ACCESS_TOKEN);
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
  clinic: { name: string };
};

/**
 * Sends a WhatsApp message via the Meta WhatsApp Cloud API and logs the
 * attempt. If WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN aren't set
 * (the add-on hasn't been configured yet), this silently records a
 * SKIPPED_NOT_CONFIGURED entry instead of failing the caller.
 */
export async function sendWhatsAppMessage(ticket: MessageTicket, kind: WhatsAppMessageKind): Promise<void> {
  if (!isConfigured()) {
    await prisma.whatsAppMessage.create({
      data: { ticketId: ticket.id, clinicId: ticket.clinicId, kind, status: "SKIPPED_NOT_CONFIGURED" },
    });
    return;
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: ticket.phone,
          type: "text",
          text: { body: buildMessageText(kind, ticket) },
        }),
      }
    );
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Meta API ${res.status}: ${body.slice(0, 300)}`);
    }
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
