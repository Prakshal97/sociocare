import { prisma } from "@/lib/prisma";
import { todayDateStr } from "@/lib/queue";
import JoinForm from "@/components/JoinForm";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ date: string; token: string }>;
}) {
  const { date, token } = await params;

  const queueDay = await prisma.queueDay.findUnique({ where: { date } });
  const isExpired = date !== todayDateStr();
  const isValid = queueDay && queueDay.token === token && !isExpired;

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
          <p className="text-xs uppercase tracking-wide text-brand-600 font-medium">SocioCare</p>
          <h1 className="text-2xl font-semibold">Join today&apos;s queue</h1>
          <p className="text-slate-500 text-sm">Fill in your details to get a token number.</p>
        </div>
        <JoinForm date={date} token={token} />
      </div>
    </main>
  );
}
