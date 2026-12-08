"use client";

import { useEffect, useRef, useState } from "react";
import { adminFetchJson, redirectIfUnauthorized } from "@/lib/adminFetch";
import { readFileAsDataUrl, compressImage } from "@/lib/clientImage";

type Settings = {
  clinicName: string;
  doctorName: string | null;
  registrationNo: string | null;
  address: string | null;
  logoDataUrl: string | null;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    adminFetchJson<{ settings: Settings }>("/api/admin/settings").then((d) => {
      if (d) setSettings(d.settings);
    });
  }, []);

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    setLogoError(null);
    try {
      const rawDataUrl = await readFileAsDataUrl(file);
      const dataUrl = await compressImage(rawDataUrl, 480, 0.85);
      setSettings({ ...settings, logoDataUrl: dataUrl });
    } catch {
      setLogoError("Couldn't read that image. Try a different file.");
    }
  }

  function removeLogo() {
    if (!settings) return;
    setSettings({ ...settings, logoDataUrl: null });
    if (logoInputRef.current) logoInputRef.current.value = "";
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setSaveError(null);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    }).catch(() => null);
    setSaving(false);
    if (!res) {
      setSaveError("Couldn't reach the server. Check your connection and try again.");
      return;
    }
    if (redirectIfUnauthorized(res)) return;
    if (res.status === 403) {
      setForbidden(true);
      return;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setSaveError(data.error || "Failed to save. Please try again.");
      return;
    }
    setSavedAt(new Date().toLocaleTimeString());
    window.dispatchEvent(new Event("sociocare:identity-updated"));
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
          <label className="block text-xs font-medium mb-1 text-slate-500">Clinic logo</label>
          <div className="flex items-center gap-4">
            {settings.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoDataUrl}
                alt="Clinic logo"
                className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-slate-50"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-xs text-center px-1">
                No logo
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="rounded-lg border border-dashed border-brand-300 bg-brand-50 text-brand-700 text-sm font-medium px-3 py-2 active:scale-95 transition-transform"
              >
                {settings.logoDataUrl ? "Replace logo" : "Upload logo"}
              </button>
              {settings.logoDataUrl && (
                <button
                  type="button"
                  onClick={removeLogo}
                  className="text-xs text-red-600 underline underline-offset-2 self-start"
                >
                  Remove logo
                </button>
              )}
            </div>
          </div>
          {logoError && <p className="text-xs text-red-600 mt-1">{logoError}</p>}
          <p className="text-xs text-slate-400 mt-1">
            Shown in the admin sidebar, login page, and printed prescriptions. Click &quot;Save settings&quot; below to apply.
          </p>
        </div>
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
          {saveError && <p className="text-xs text-red-600">{saveError}</p>}
          {!saveError && savedAt && <p className="text-xs text-slate-400">Saved at {savedAt}</p>}
        </div>
      </section>
    </main>
  );
}
