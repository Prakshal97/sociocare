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
  ticket: { name: string; number: number }
): string {
  switch (kind) {
    case "APPOINTMENT":
      return `Hi ${ticket.name}, you're token no. ${ticket.number} at SocioCare today. We'll see you soon!`;
    case "FOLLOW_UP":
      return `Hi ${ticket.name}, this is a follow-up reminder from SocioCare. Please let us know how you're doing, or book your next visit.`;
    case "REVIEW_REQUEST":
      return GOOGLE_REVIEW_URL
        ? `Hi ${ticket.name}, thank you for visiting SocioCare! If you have a moment, a Google review helps us a lot: ${GOOGLE_REVIEW_URL}`
        : `Hi ${ticket.name}, thank you for visiting SocioCare! We'd love it if you could leave us a review.`;
  }
}

/**
 * Sends a WhatsApp message via the Meta WhatsApp Cloud API and logs the
 * attempt. If WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN aren't set
 * (the add-on hasn't been configured yet), this silently records a
 * SKIPPED_NOT_CONFIGURED entry instead of failing the caller.
 */
export async function sendWhatsAppMessage(
  ticket: { id: string; name: string; number: number; phone: string },
  kind: WhatsAppMessageKind
): Promise<void> {
  if (!isConfigured()) {
    await prisma.whatsAppMessage.create({
      data: { ticketId: ticket.id, kind, status: "SKIPPED_NOT_CONFIGURED" },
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
      data: { ticketId: ticket.id, kind, status: "SENT" },
    });
  } catch (err) {
    await prisma.whatsAppMessage.create({
      data: {
        ticketId: ticket.id,
        kind,
        status: "FAILED",
        error: err instanceof Error ? err.message : String(err),
      },
    });
  }
}

/** Fire-and-forget wrapper so a WhatsApp send never blocks or fails an API response. */
export function sendWhatsAppMessageInBackground(
  ticket: { id: string; name: string; number: number; phone: string },
  kind: WhatsAppMessageKind
): void {
  if (!ticket.phone) return;
  sendWhatsAppMessage(ticket, kind).catch(() => {
    // already logged inside sendWhatsAppMessage
  });
}
