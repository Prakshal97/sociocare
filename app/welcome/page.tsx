import Link from "next/link";
import {
  FullLogo,
  BrandMark,
  QueueIcon,
  PatientsIcon,
  CalendarIcon,
  ReportsIcon,
  ShieldIcon,
  HistoryIcon,
} from "@/components/icons";

const FEATURES = [
  {
    icon: QueueIcon,
    title: "Smart token queue",
    description: "Patients self check-in by scanning a QR code, and staff call the next patient with one tap.",
    color: "teal",
  },
  {
    icon: PatientsIcon,
    title: "Patient records & history",
    description: "Every visit, prescription, and note is saved and searchable — new or returning, instantly.",
    color: "blue",
  },
  {
    icon: CalendarIcon,
    title: "Appointments & reminders",
    description: "Book appointments ahead of time and send WhatsApp reminders so patients don't miss them.",
    color: "violet",
  },
  {
    icon: ReportsIcon,
    title: "Billing & reports",
    description: "Track cash and UPI collections as you go, and export reports whenever you need them.",
    color: "amber",
  },
  {
    icon: ShieldIcon,
    title: "Secure & private by design",
    description: "Every clinic's data is fully isolated, with a full privacy log of who viewed what and when.",
    color: "rose",
  },
  {
    icon: HistoryIcon,
    title: "Install it like an app",
    description: "Add SocioCare to your phone or desktop from Chrome — it works offline and loads instantly.",
    color: "slate",
  },
] as const;

const COLOR_CLASSES: Record<(typeof FEATURES)[number]["color"], string> = {
  teal: "bg-teal-50 text-teal-600",
  blue: "bg-blue-50 text-blue-600",
  violet: "bg-violet-50 text-violet-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-600",
};

const STEPS = [
  {
    n: "1",
    title: "Patient scans the QR code",
    description: "A tap gets them a token number in seconds — no app download, no registration desk queue.",
  },
  {
    n: "2",
    title: "Staff run the queue",
    description: "Call the next patient, add walk-ins, and mark visits done, from a phone or the front-desk PC.",
  },
  {
    n: "3",
    title: "Everything's recorded",
    description: "Prescriptions, billing, and reminders are logged automatically — ready whenever you need them.",
  },
];

export default function WelcomePage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <FullLogo className="h-8 w-auto" />
          <nav className="hidden sm:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How it works
            </a>
          </nav>
          <Link
            href="/admin/login"
            className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 transition-colors"
          >
            Staff Login
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 -top-40 h-[560px] bg-gradient-to-b from-teal-50 via-teal-50/40 to-transparent"
          aria-hidden
        />
        <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 text-brand-700 text-xs font-semibold px-3 py-1 uppercase tracking-wide">
            Built for clinics across India
          </span>
          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-[1.08] tracking-tight">
            Run your clinic&apos;s front desk
            <br />
            without the{" "}
            <span className="bg-gradient-to-r from-brand-600 to-teal-400 bg-clip-text text-transparent">
              chaos
            </span>
          </h1>
          <p className="mt-6 text-slate-600 max-w-2xl mx-auto text-base sm:text-lg">
            SocioCare is a queue, patient records, and billing system built for Indian clinics —
            QR-code check-ins, WhatsApp reminders, and reports, all in one place.
          </p>
          <div className="mt-9 flex flex-col items-center gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <Link
                href="/admin/login"
                className="inline-block rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium px-7 py-3 shadow-lg shadow-brand-600/20 transition-colors"
              >
                Staff Login
              </Link>
              <a
                href="#features"
                className="inline-block rounded-lg border border-slate-300 hover:border-slate-400 text-slate-700 font-medium px-7 py-3 transition-colors"
              >
                See features
              </a>
            </div>
            <p className="text-sm text-slate-500">
              Patient?{" "}
              <span className="text-slate-700 font-medium">
                Scan the QR code at your clinic&apos;s reception to join the queue.
              </span>
            </p>
          </div>

          {/* Product preview mockup */}
          <div className="mt-16 max-w-3xl mx-auto">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 overflow-hidden text-left">
              <div className="flex items-center gap-1.5 px-4 py-3 border-b border-slate-100 bg-slate-50">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="ml-3 text-xs text-slate-400 bg-white border border-slate-200 rounded-md px-3 py-1">
                  sociocare-sand.vercel.app/admin
                </span>
              </div>
              <div className="p-5 sm:p-6 bg-gradient-to-b from-teal-50/60 to-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Today&apos;s queue</p>
                    <p className="text-xs text-slate-400">Reception &middot; Dr. Sharma Clinic</p>
                  </div>
                  <span className="rounded-lg bg-brand-600 text-white text-xs font-medium px-3 py-2">
                    Call next patient
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-white border border-slate-100 p-3 text-center shadow-sm">
                    <p className="text-[11px] text-slate-400">Now serving</p>
                    <p className="text-xl font-bold text-brand-600">#18</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-100 p-3 text-center shadow-sm">
                    <p className="text-[11px] text-slate-400">Waiting</p>
                    <p className="text-xl font-bold text-slate-900">6</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-100 p-3 text-center shadow-sm">
                    <p className="text-[11px] text-slate-400">Total today</p>
                    <p className="text-xl font-bold text-slate-900">42</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {[
                    { n: "Priya Nair", t: "Follow-up", s: "In consultation" },
                    { n: "Arjun Mehta", t: "New patient", s: "Waiting" },
                  ].map((row) => (
                    <div
                      key={row.n}
                      className="flex items-center justify-between rounded-lg bg-white border border-slate-100 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-semibold flex items-center justify-center">
                          {row.n.charAt(0)}
                        </span>
                        <div>
                          <p className="text-xs font-medium text-slate-800">{row.n}</p>
                          <p className="text-[11px] text-slate-400">{row.t}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-100 rounded-full px-2.5 py-1">
                        {row.s}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20 scroll-mt-20">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Everything your front desk needs
          </h2>
          <p className="mt-3 text-slate-600">
            No separate tools for queueing, records, and billing — one app that runs the whole visit.
          </p>
        </div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 bg-white"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${COLOR_CLASSES[color]}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-slate-50 border-y border-slate-200 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">How it works</h2>
            <p className="mt-3 text-slate-600">From a QR scan to a closed visit, in three steps.</p>
          </div>
          <div className="mt-14 grid sm:grid-cols-3 gap-10 sm:gap-6 relative">
            <div className="hidden sm:block absolute top-5 left-[16.5%] right-[16.5%] h-px bg-slate-300" aria-hidden />
            {STEPS.map((step) => (
              <div key={step.n} className="relative text-center sm:text-left">
                <div className="relative z-10 w-10 h-10 rounded-full bg-brand-600 text-white font-semibold flex items-center justify-center mx-auto sm:mx-0">
                  {step.n}
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-teal-500 px-8 py-14 sm:py-16 text-center shadow-xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Ready to run a calmer front desk?
          </h2>
          <p className="mt-3 text-brand-50 max-w-lg mx-auto">
            Sign in with the username and password your clinic was given.
          </p>
          <Link
            href="/admin/login"
            className="mt-7 inline-block rounded-lg bg-white hover:bg-brand-50 text-brand-700 font-semibold px-7 py-3 transition-colors"
          >
            Staff Login
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-12 grid sm:grid-cols-2 gap-8">
          <div>
            <FullLogo className="h-7 w-auto" />
            <p className="mt-3 text-sm text-slate-500 max-w-xs">
              A queue, patient records, and billing system built for Indian clinics.
            </p>
          </div>
          <div className="flex sm:justify-end items-start gap-10 text-sm">
            <div>
              <p className="font-semibold text-slate-900 mb-2">Product</p>
              <ul className="space-y-1.5 text-slate-500">
                <li>
                  <a href="#features" className="hover:text-slate-900 transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
                    How it works
                  </a>
                </li>
                <li>
                  <Link href="/admin/login" className="hover:text-slate-900 transition-colors">
                    Staff Login
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-100">
          <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <BrandMark className="w-4 h-4 rounded" />
              <span>SocioCare by SocioKraft</span>
            </div>
            <p>&copy; {new Date().getFullYear()} SocioKraft. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
