import { NextRequest, NextResponse } from "next/server";
import { getOrCreateTodayQueueDay } from "@/lib/queue";
import { sessionFromHeaders } from "@/lib/session";
import { getQrDataUrl, resolveJoinUrl } from "@/lib/qrCache";

// Split out of /api/admin/today: the QR code is static for the whole queue
// day, but that route is polled every few seconds by the live dashboard — the
// client fetches this once on load instead of re-downloading the image on
// every poll.
export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const queueDay = await getOrCreateTodayQueueDay(session.clinicId);
  const joinUrl = resolveJoinUrl(req, queueDay.date, queueDay.token);
  const qrDataUrl = await getQrDataUrl(queueDay.id, joinUrl);

  return NextResponse.json({ qrDataUrl });
}
