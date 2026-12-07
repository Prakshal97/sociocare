"use client";

import { useEffect, useState } from "react";
import { adminFetchJson } from "@/lib/adminFetch";

type Settings = {
  clinicName: string;
  doctorName: string | null;
  registrationNo: string | null;
  address: string | null;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    adminFetchJson<{ settings: Settings }>("/api/admin/settings").then((d) => {
      if (d) setSettings(d.settings);
    });
  }, []);

  async function save() {
    if (!settings) return;
    setSaving(true);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSaving(false);
    if (res.status === 403) {
      setForbidden(true);
      return;
    }
    setSavedAt(new Date().toLocaleTimeString());
  }

  if (forbidden) {
    return (
      <main className="p-4 sm:p-6 max-w-2xl mx-auto">
        <p className="text-slate-500">
          This page needs the <span className="font-medium text-slate-700">Doctor&apos;s Desk</span>{" "}
          login. Log out and sign back in with the doctor password to change clinic settings.
        </p>
      </main>
    );
  }

  if (!settings) {
    return <main className="p-4 sm:p-6 text-slate-400">Loading...</main>;
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-semibold">Clinic settings</h1>
        <p className="text-slate-500 text-sm">
          These details appear on the letterhead of printed prescriptions.
        </p>
      </header>

      <section className="bg-white rounded-2xl shadow-md p-5 border border-brand-100 space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">Clinic name</label>
          <input
            value={settings.clinicName}
            onChange={(e) => setSettings({ ...settings, clinicName: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">Doctor name</label>
          <input
            value={settings.doctorName || ""}
            onChange={(e) => setSettings({ ...settings, doctorName: e.target.value })}
            placeholder="Dr. Jane Doe, MBBS"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">Registration number</label>
          <input
            value={settings.registrationNo || ""}
            onChange={(e) => setSettings({ ...settings, registrationNo: e.target.value })}
            placeholder="MCI/XXXXX"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">Clinic address</label>
          <textarea
            value={settings.address || ""}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            rows={2}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 disabled:opacity-60 transition-colors"
          >
            {saving ? "Saving..." : "Save settings"}
          </button>
          {savedAt && <p className="text-xs text-slate-400">Saved at {savedAt}</p>}
        </div>
      </section>
    </main>
  );
}
