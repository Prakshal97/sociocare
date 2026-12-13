"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  HistoryIcon,
  ShieldIcon,
  SettingsIcon,
  LogoutIcon,
  LockIcon,
  ChevronRightIcon,
  CalendarIcon,
} from "@/components/icons";
import { adminFetchJson, rememberClinicSlug } from "@/lib/adminFetch";

export default function MorePage() {
  const router = useRouter();
  const [role, setRole] = useState<"RECEPTION" | "DOCTOR" | null>(null);
  const [clinicSlug, setClinicSlug] = useState<string | null>(null);

  useEffect(() => {
    adminFetchJson<{ role: "RECEPTION" | "DOCTOR"; clinicSlug: string | null }>("/api/admin/me").then(
      (d) => {
        if (!d) return;
        setRole(d.role);
        setClinicSlug(d.clinicSlug ?? null);
        rememberClinicSlug(d.clinicSlug ?? null);
      }
    );
  }, []);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push(clinicSlug ? `/admin/login/${clinicSlug}` : "/admin/login");
  }

  const isDoctor = role === "DOCTOR";

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-md mx-auto space-y-3">
      <header>
        <h1 className="text-xl font-semibold">More</h1>
        {role && (
          <span
            className={`inline-block mt-1 mb-2 text-xs font-semibold px-2 py-1 rounded-full border ${
              isDoctor
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-brand-50 text-brand-700 border-brand-100"
            }`}
          >
            {isDoctor ? "Doctor's Desk" : "Receptionist Desk"}
          </span>
        )}
      </header>
      <Link
        href="/admin/appointments"
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium active:scale-[0.98] transition-transform"
      >
        <CalendarIcon className="w-5 h-5 text-brand-600 shrink-0" />
        <span className="flex-1">
          Appointments
          <span className="block text-xs font-normal text-slate-400">Book and manage scheduled visits</span>
        </span>
        <ChevronRightIcon className="w-4 h-4 text-slate-300 shrink-0" />
      </Link>
      <Link
        href="/admin/history"
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium active:scale-[0.98] transition-transform"
      >
        <HistoryIcon className="w-5 h-5 text-brand-600 shrink-0" />
        <span className="flex-1">
          History &amp; export
          <span className="block text-xs font-normal text-slate-400">View history and export records</span>
        </span>
        <ChevronRightIcon className="w-4 h-4 text-slate-300 shrink-0" />
      </Link>
      <Link
        href="/admin/privacy"
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium active:scale-[0.98] transition-transform"
      >
        <ShieldIcon className="w-5 h-5 text-brand-600 shrink-0" />
        <span className="flex-1">
          Privacy log
          <span className="block text-xs font-normal text-slate-400">Access and activity log</span>
        </span>
        {!isDoctor && (
          <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
            <LockIcon className="w-3.5 h-3.5" />
            Doctor&apos;s Desk
          </span>
        )}
        <ChevronRightIcon className="w-4 h-4 text-slate-300 shrink-0" />
      </Link>
      <Link
        href="/admin/settings"
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium active:scale-[0.98] transition-transform"
      >
        <SettingsIcon className="w-5 h-5 text-brand-600 shrink-0" />
        <span className="flex-1">
          Clinic settings
          <span className="block text-xs font-normal text-slate-400">Clinic name, doctor details, address</span>
        </span>
        {!isDoctor && (
          <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
            <LockIcon className="w-3.5 h-3.5" />
            Doctor&apos;s Desk
          </span>
        )}
        <ChevronRightIcon className="w-4 h-4 text-slate-300 shrink-0" />
      </Link>
      <button
        onClick={logout}
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-red-600 font-medium w-full text-left active:scale-[0.98] transition-transform"
      >
        <LogoutIcon className="w-5 h-5" />
        Log out
      </button>
    </main>
  );
}
