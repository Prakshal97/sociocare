import QRCode from "qrcode";

// The join QR code is static for an entire queue day. Shared across the
// /api/admin/today poll (every few seconds) and the dedicated /api/admin/today/qr
// endpoint so it's only ever generated once per queue day, however many
// requests touch it.
const qrCache = new Map<string, string>();

export async function getQrDataUrl(queueDayId: string, joinUrl: string): Promise<string> {
  let qrDataUrl = qrCache.get(queueDayId);
  if (!qrDataUrl) {
    qrDataUrl = await QRCode.toDataURL(joinUrl, { margin: 1, width: 320 });
    qrCache.set(queueDayId, qrDataUrl);
  }
  return qrDataUrl;
}

export function resolveJoinUrl(req: Request, date: string, token: string): string {
  // Prefer forwarded headers: a reverse proxy/tunnel (e.g. cloudflared) often
  // rewrites the Host header to the local origin, which would otherwise bake
  // an unreachable address (like localhost:3000) into the QR code.
  const headers = (req as { headers: Headers }).headers;
  const forwardedHost = headers.get("x-forwarded-host") ?? headers.get("host");
  const forwardedProto = headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  const origin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : new URL(req.url).origin;
  return new URL(`/join/${date}/${token}`, origin).toString();
}
