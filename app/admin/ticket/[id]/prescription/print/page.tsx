import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { sessionFromHeaders } from "@/lib/session";

type Medicine = { name: string; dosage?: string; frequency?: string; duration?: string; instructions?: string };

export default async function PrintPrescriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = sessionFromHeaders(await headers());
  if (!session) notFound();
  // Scoped by clinicId — a ticket id from another clinic renders as a plain
  // 404, exactly as if it didn't exist.
  const ticket = await prisma.ticket.findUnique({ where: { id, clinicId: session.clinicId } });
  if (!ticket) notFound();
  const prescription = await prisma.prescription.findUnique({ where: { ticketId: id } });
  const settings = await prisma.clinic.findUniqueOrThrow({ where: { id: session.clinicId } });
  const medicines: Medicine[] = (prescription?.medicines as Medicine[] | undefined) || [];

  return (
    <main className="min-h-screen p-8 max-w-2xl mx-auto bg-white text-slate-900">
      <script
        dangerouslySetInnerHTML={{
          __html: `window.addEventListener('load', () => setTimeout(() => window.print(), 300));`,
        }}
      />
      <header className="flex items-start justify-between border-b-2 border-brand-600 pb-4 mb-6">
        <div className="flex items-start gap-3">
          {settings.logoDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logoDataUrl} alt={`${settings.name} logo`} className="w-14 h-14 object-contain" />
          )}
          <div>
            <h1 className="text-2xl font-bold text-brand-700">{settings.name}</h1>
            {settings.doctorName && <p className="text-sm font-medium text-slate-700">{settings.doctorName}</p>}
            {settings.registrationNo && (
              <p className="text-xs text-slate-500">Reg. No: {settings.registrationNo}</p>
            )}
            {settings.address && <p className="text-xs text-slate-500">{settings.address}</p>}
          </div>
        </div>
        <p className="text-sm text-slate-500">
          {new Date(prescription?.createdAt || Date.now()).toLocaleDateString()}
        </p>
      </header>

      <section className="mb-6 grid grid-cols-2 gap-2 text-sm">
        <p>
          <span className="text-slate-500">Patient:</span> {ticket.name}
        </p>
        <p>
          <span className="text-slate-500">Age:</span> {ticket.age}
        </p>
        <p>
          <span className="text-slate-500">Phone:</span> {ticket.phone}
        </p>
        <p>
          <span className="text-slate-500">Token:</span> #{ticket.number}
        </p>
      </section>

      {prescription?.diagnosis && (
        <section className="mb-6">
          <p className="text-sm font-medium text-slate-500">Diagnosis</p>
          <p className="text-base">{prescription.diagnosis}</p>
        </section>
      )}

      {medicines.length > 0 && (
        <section className="mb-6">
          <p className="text-sm font-medium text-slate-500 mb-2">℞ Medicines</p>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-300 text-left">
                <th className="py-1">Name</th>
                <th className="py-1">Dosage</th>
                <th className="py-1">Frequency</th>
                <th className="py-1">Duration</th>
                <th className="py-1">Notes</th>
              </tr>
            </thead>
            <tbody>
              {medicines.map((m, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="py-1.5 font-medium">{m.name}</td>
                  <td className="py-1.5">{m.dosage}</td>
                  <td className="py-1.5">{m.frequency}</td>
                  <td className="py-1.5">{m.duration}</td>
                  <td className="py-1.5">{m.instructions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {prescription?.photoDataUrl && (
        <section className="mb-6">
          <p className="text-sm font-medium text-slate-500 mb-2">Attached prescription</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={prescription.photoDataUrl} alt="Scanned prescription" className="max-w-full" />
        </section>
      )}

      {prescription?.notes && (
        <section className="mb-6">
          <p className="text-sm font-medium text-slate-500">Notes</p>
          <p className="text-sm">{prescription.notes}</p>
        </section>
      )}

      {prescription?.followUpDate && (
        <section className="mb-6">
          <p className="text-sm font-medium text-slate-500">Follow-up</p>
          <p className="text-sm">{new Date(prescription.followUpDate).toLocaleDateString()}</p>
        </section>
      )}

      <section className="mt-16 flex justify-end">
        <div className="text-center">
          <div className="border-t border-slate-400 w-48 mb-1" />
          <p className="text-xs text-slate-500">Signature</p>
        </div>
      </section>
    </main>
  );
}
