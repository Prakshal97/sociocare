import { prisma } from "@/lib/prisma";
import { todayDateStr } from "@/lib/queue";
import JoinForm from "@/components/JoinForm";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ date: string; token: string }>;
}) {
  const { date, token } = await params;

  // token is globally unique across every clinic, so this alone is enough
  // to resolve the right queue day without needing a clinic slug in the URL.
  const queueDay = await prisma.queueDay.findUnique({ where: { token } });
  const isExpired = date !== todayDateStr();
  const isValid = queueDay && queueDay.date === date && !isExpired;

  const clinic = queueDay ? await prisma.clinic.findUnique({ where: { id: queueDay.clinicId } }) : null;

  if (!isValid) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-3">
          <h1 className="text-xl font-semibold text-red-600">QR code expired</h1>
          <p className="text-slate-600">
            This QR code is no longer valid. Please ask the front desk to scan today&apos;s
            code at reception.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          {clinic?.logoDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={clinic.logoDataUrl}
              alt={`${clinic.name} logo`}
              className="mx-auto w-14 h-14 object-contain rounded-xl mb-1"
            />
          )}
          <p className="text-xs uppercase tracking-wide text-brand-600 font-medium">
            {clinic?.name || "SocioCare"}
          </p>
          <h1 className="text-2xl font-semibold">Join today&apos;s queue</h1>
          <p className="text-slate-500 text-sm">Fill in your details to get a token number.</p>
        </div>
        <JoinForm date={date} token={token} />
      </div>
    </main>
  );
}
