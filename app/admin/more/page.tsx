"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HistoryIcon, ShieldIcon, SettingsIcon, LogoutIcon } from "@/components/icons";

export default function MorePage() {
  const router = useRouter();
  const [role, setRole] = useState<"RECEPTION" | "DOCTOR" | null>(null);

  useEffect(() => {
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((d) => setRole(d.role));
  }, []);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-md mx-auto space-y-3">
      <h1 className="text-xl font-semibold mb-2">More</h1>
      <Link
        href="/admin/history"
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium"
      >
        <HistoryIcon className="w-5 h-5 text-brand-600" />
        History &amp; export
      </Link>
      {role === "DOCTOR" && (
        <>
          <Link
            href="/admin/privacy"
            className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium"
          >
            <ShieldIcon className="w-5 h-5 text-brand-600" />
            Privacy log
          </Link>
          <Link
            href="/admin/settings"
            className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-slate-700 font-medium"
          >
            <SettingsIcon className="w-5 h-5 text-brand-600" />
            Clinic settings
          </Link>
        </>
      )}
      <button
        onClick={logout}
        className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-brand-100 p-4 text-red-600 font-medium w-full text-left"
      >
        <LogoutIcon className="w-5 h-5" />
        Log out
      </button>
    </main>
  );
}
