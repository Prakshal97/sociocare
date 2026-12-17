import Link from "next/link";
import { FullLogo, QueueIcon, PatientsIcon, CalendarIcon, ReportsIcon, ShieldIcon, HistoryIcon } from "@/components/icons";

const FEATURES = [
  {
    icon: QueueIcon,
    title: "Smart token queue",
    description: "Patients self check-in by scanning a QR code, and staff call the next patient with one tap.",
  },
  {
    icon: PatientsIcon,
    title: "Patient records & history",
    description: "Every visit, prescription, and note is saved and searchable — new or returning, instantly.",
  },
  {
    icon: CalendarIcon,
    title: "Appointments & reminders",
    description: "Book appointments ahead of time and send WhatsApp reminders so patients don't miss them.",
  },
  {
    icon: ReportsIcon,
    title: "Billing & reports",
    description: "Track cash and UPI collections as you go, and export reports whenever you need them.",
  },
  {
    icon: ShieldIcon,
    title: "Secure & private by design",
    description: "Every clinic's data is fully isolated, with a full privacy log of who viewed what and when.",
  },
  {
    icon: HistoryIcon,
    title: "Install it like an app",
    description: "Add SocioCare to your phone or desktop from Chrome — it works offline and loads instantly.",
  },
];

export default function WelcomePage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-brand-100">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <FullLogo className="h-9 w-auto" />
          <Link
            href="/admin/login"
            className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 transition-colors"
          >
            Staff Login
          </Link>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-6 pt-16 pb-12 text-center">
        <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 leading-tight">
          Run your clinic&apos;s front desk without the chaos
        </h1>
        <p className="mt-4 text-slate-600 max-w-2xl mx-auto text-base sm:text-lg">
          SocioCare is a queue, patient records, and billing system built for Indian clinics —
          QR-code check-ins, WhatsApp reminders, and reports, all in one place.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link
            href="/admin/login"
            className="inline-block rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-3 transition-colors"
          >
            Staff Login
          </Link>
          <p className="text-sm text-slate-500">
            Patient?{" "}
            <span className="text-slate-700 font-medium">
              Scan the QR code at your clinic&apos;s reception to join the queue.
            </span>
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-2xl border border-brand-100 p-5 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="text-sm text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-brand-100">
        <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <FullLogo className="h-6 w-auto" />
          </div>
          <p>&copy; {new Date().getFullYear()} SocioKraft. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
