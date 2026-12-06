import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import PrescriptionEditor from "@/components/PrescriptionEditor";

export default async function PrescriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) notFound();

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-6">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-brand-600 font-medium">SocioCare</p>
          <h1 className="text-xl sm:text-2xl font-semibold">
            Prescription — #{ticket.number} {ticket.name}
          </h1>
        </div>
        <Link href="/admin" className="text-sm text-brand-700 underline underline-offset-2">
          Back to dashboard
        </Link>
      </header>
      <section className="bg-white rounded-2xl shadow-lg p-5 border border-brand-100">
        <PrescriptionEditor ticketId={ticket.id} patientName={ticket.name} />
      </section>
    </main>
  );
}
