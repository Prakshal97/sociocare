"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  QueueIcon,
  PatientsIcon,
  ReportsIcon,
  ReminderIcon,
  ShieldIcon,
  SettingsIcon,
  HistoryIcon,
  LogoutIcon,
  MoreIcon,
  LockIcon,
  CalendarIcon,
  BrandMark,
} from "@/components/icons";
import { onPendingCountChange, clearPendingQueue } from "@/lib/reliableFetch";
import { rememberClinicSlug, getRememberedClinicSlug } from "@/lib/adminFetch";
import OfflineSupport, { clearOfflineCache } from "@/components/OfflineSupport";

type NavItem = {
  href: string;
  label: string;
  icon: (p: { className?: string }) => React.ReactNode;
  doctorOnly?: boolean;
};

const SIDEBAR_NAV: NavItem[] = [
  { href: "/admin", label: "Queue", icon: QueueIcon },
  { href: "/admin/patients", label: "Patients", icon: PatientsIcon },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarIcon },
  { href: "/admin/reminders", label: "Reminders", icon: ReminderIcon },
  { href: "/admin/reports", label: "Reports", icon: ReportsIcon },
  { href: "/admin/history", label: "History & export", icon: HistoryIcon },
  { href: "/admin/privacy", label: "Privacy log", icon: ShieldIcon, doctorOnly: true },
  { href: "/admin/settings", label: "Settings", icon: SettingsIcon, doctorOnly: true },
];

const MOBILE_PRIMARY: NavItem[] = [
  { href: "/admin", label: "Queue", icon: QueueIcon },
  { href: "/admin/patients", label: "Patients", icon: PatientsIcon },
  { href: "/admin/reminders", label: "Reminders", icon: ReminderIcon },
  { href: "/admin/reports", label: "Reports", icon: ReportsIcon },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<"RECEPTION" | "DOCTOR" | null>(null);
  const [clinicName, setClinicName] = useState<string | null>(null);
  const [clinicSlug, setClinicSlug] = useState<string | null>(null);
  const [doctorName, setDoctorName] = useState<string | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    function loadIdentity() {
      fetch("/api/admin/me")
        .then((r) => r.json())
        .then((d) => {
          setRole(d.role);
          setClinicName(d.clinicName ?? null);
          setClinicSlug(d.clinicSlug ?? null);
          setDoctorName(d.doctorName ?? null);
          setLogoDataUrl(d.logoDataUrl ?? null);
          // The offline cache is keyed by URL, not by clinic — if this
          // browser was previously logged into a *different* clinic, drop
          // its cached data so a dropped connection right after switching
          // clinics can never surface the old clinic's cached queue/reports.
          const previousSlug = getRememberedClinicSlug();
          if (d.clinicSlug && previousSlug && previousSlug !== d.clinicSlug) {
            clearOfflineCache();
          }
          rememberClinicSlug(d.clinicSlug ?? null);
        })
        .catch(() => {});
    }
    loadIdentity();
    // Settings saves (name/doctor/logo) happen on a different page than the
    // sidebar/header that display them — refetch when notified instead of
    // requiring a full page reload to see the change.
    window.addEventListener("sociocare:identity-updated", loadIdentity);
    return () => window.removeEventListener("sociocare:identity-updated", loadIdentity);
  }, []);

  useEffect(() => onPendingCountChange(setPending), []);

  if (pathname.startsWith("/admin/login")) {
    return <>{children}</>;
  }

  const morePaths = ["/admin/history", "/admin/privacy", "/admin/settings", "/admin/appointments"];
  const onMoreSection = morePaths.includes(pathname) || pathname === "/admin/more";

  async function logout() {
    clearOfflineCache();
    clearPendingQueue();
    await fetch("/api/admin/logout", { method: "POST" });
    router.push(clinicSlug ? `/admin/login/${clinicSlug}` : "/admin/login");
  }

  return (
    <>
      <OfflineSupport />
      <div className="min-h-screen sm:flex">
      {/* Desktop sidebar */}
      <aside className="hidden sm:flex sm:flex-col w-60 shrink-0 bg-white border-r border-brand-100 min-h-screen">
        <div className="p-5 border-b border-brand-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <BrandMark className="w-5 h-5" markColor="white" />
            </div>
            <div>
              <p className="font-semibold text-slate-900 leading-tight">SocioCare</p>
              <p className="text-[10px] uppercase tracking-wide text-brand-600 font-medium leading-tight">
                By SocioKraft
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-dashed border-brand-200">
            {clinicName ? (
              <div className="flex items-center gap-2.5 min-w-0">
                {logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoDataUrl}
                    alt={`${clinicName} logo`}
                    className="w-9 h-9 rounded-lg object-contain border border-slate-100 bg-white shrink-0"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-slate-900 leading-tight truncate">{clinicName}</p>
                  {doctorName && (
                    <p className="text-xs text-slate-500 leading-tight mt-0.5 truncate">{doctorName}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="h-4 w-28 bg-slate-100 rounded animate-pulse" />
                <div className="h-3 w-20 bg-slate-100 rounded animate-pulse" />
              </div>
            )}
            {role && (
              <span
                className={`inline-block mt-2.5 text-xs font-semibold px-2 py-1 rounded-full border ${
                  role === "DOCTOR"
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-brand-50 text-brand-700 border-brand-100"
                }`}
              >
                {role === "DOCTOR" ? "Doctor's Desk" : "Receptionist Desk"}
              </span>
            )}
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {SIDEBAR_NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            const locked = item.doctorOnly && role !== "DOCTOR";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-600 text-white"
                    : locked
                      ? "text-slate-400 hover:bg-slate-50"
                      : "text-slate-600 hover:bg-brand-50"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {locked && (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                    <LockIcon className="w-3.5 h-3.5" />
                    Doctor&apos;s Desk
                  </span>
                )}
                {!locked && item.href === "/admin/reminders" && pending > 0 && (
                  <span className="text-[10px] bg-amber-400 text-amber-900 rounded-full px-1.5">
                    {pending}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-brand-100">
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-brand-50 w-full"
          >
            <LogoutIcon className="w-5 h-5" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen sm:min-h-0">
        {/* Mobile top bar — mirrors the desktop sidebar's branding/desk badge */}
        <header className="sm:hidden sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-brand-100 px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoDataUrl}
                alt={`${clinicName || "Clinic"} logo`}
                className="w-7 h-7 shrink-0 rounded-lg object-contain border border-slate-100 bg-white"
              />
            ) : (
              <div className="w-7 h-7 shrink-0 rounded-lg bg-brand-600 flex items-center justify-center">
                <BrandMark className="w-4 h-4" markColor="white" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 text-sm leading-tight truncate">
                {clinicName || "SocioCare"}
              </p>
              {doctorName && <p className="text-[11px] text-slate-500 leading-tight truncate">{doctorName}</p>}
            </div>
          </div>
          {role && (
            <span
              className={`shrink-0 whitespace-nowrap text-[10px] font-semibold px-2 py-1 rounded-full border ${
                role === "DOCTOR"
                  ? "bg-brand-600 text-white border-brand-600"
                  : "bg-brand-50 text-brand-700 border-brand-100"
              }`}
            >
              {role === "DOCTOR" ? "Doctor's Desk" : "Receptionist Desk"}
            </span>
          )}
        </header>
        <div className="flex-1 pb-20 sm:pb-0">{children}</div>
      </div>

      {/* Mobile bottom nav: 4 primary tabs + More */}
      <nav
        className="sm:hidden fixed bottom-0 inset-x-0 bg-white border-t border-brand-100 flex z-20"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {MOBILE_PRIMARY.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[56px] text-[10px] font-medium relative ${
                active ? "text-brand-700" : "text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label}
              {item.href === "/admin/reminders" && pending > 0 && (
                <span className="absolute top-1.5 right-7 w-2 h-2 rounded-full bg-amber-500" />
              )}
            </Link>
          );
        })}
        <Link
          href="/admin/more"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[56px] text-[10px] font-medium ${
            onMoreSection ? "text-brand-700" : "text-slate-400"
          }`}
        >
          <MoreIcon className="w-5 h-5" />
          More
        </Link>
      </nav>
      </div>
    </>
  );
}
