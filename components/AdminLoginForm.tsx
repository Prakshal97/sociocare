"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EyeIcon, EyeOffIcon, FullLogo } from "@/components/icons";
import { clearOfflineCache } from "@/components/OfflineSupport";
import { clearPendingQueue } from "@/lib/reliableFetch";

export default function AdminLoginForm({ slug }: { slug?: string }) {
  const global = !slug;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [clinicName, setClinicName] = useState<string | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [suspended, setSuspended] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/clinic/${slug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setClinicName(d.name);
        setLogoDataUrl(d.logoDataUrl ?? null);
        setSuspended(d.isActive === false);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: global ? username.trim().toLowerCase() : slug, password }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Login failed.");
      setSubmitting(false);
      return;
    }
    // Every login clears the offline cache and any queued offline writes
    // unconditionally — not just when a clinic-switch is detected after the
    // fact — so a device going offline at the exact moment of switching
    // clinics can never surface or resubmit a different clinic's cached
    // data/pending actions. Safe even for a same-clinic re-login.
    clearOfflineCache();
    clearPendingQueue();
    // AdminShell's sidebar is mounted once per tab (it wraps this login page
    // too) and only fetches /api/admin/me on mount — without this, logging
    // into a *different* clinic in the same tab left the previous clinic's
    // name/logo stale in the sidebar until a manual page reload, even though
    // the session cookie (and all data) was already correctly the new one.
    window.dispatchEvent(new Event("sociocare:identity-updated"));
    router.push(searchParams.get("next") || "/admin");
  }

  if (notFound) {
    return (
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 space-y-2 border border-brand-100 text-center">
        <h1 className="text-lg font-semibold text-red-600">Clinic not found</h1>
        <p className="text-sm text-slate-500">
          This login link isn&apos;t recognized. Double-check the link your clinic was given, or
          contact SocioKraft.
        </p>
      </div>
    );
  }

  if (suspended) {
    return (
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 space-y-2 border border-brand-100 text-center">
        <h1 className="text-lg font-semibold text-slate-900">{clinicName}</h1>
        <p className="text-sm text-red-600 font-medium">Access suspended</p>
        <p className="text-sm text-slate-500">
          This clinic&apos;s access has been suspended. Contact SocioKraft to reactivate it.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 space-y-4 border border-brand-100">
      {!global && logoDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoDataUrl}
          alt={`${clinicName || "Clinic"} logo`}
          className="mx-auto w-12 h-12 rounded-xl object-contain border border-slate-100"
        />
      ) : (
        <FullLogo className="h-12 w-auto mx-auto" />
      )}
      <div className="text-center">
        <h1 className="text-xl font-semibold">{global ? "Staff login" : clinicName || "..."}</h1>
        <p className="text-xs uppercase tracking-wide text-brand-600 font-medium mt-0.5">
          {global ? "SocioCare by SocioKraft" : "Staff login · SocioCare by SocioKraft"}
        </p>
      </div>
      {global && (
        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            type="text"
            required
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
      )}
      <div>
        <label className="block text-sm font-medium mb-1" htmlFor="password">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            autoFocus={!global}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-11 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
          >
            {showPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1.5">
          Use the <span className="font-medium text-slate-500">Receptionist Desk</span> password for
          the front desk, or the <span className="font-medium text-slate-500">Doctor&apos;s Desk</span>{" "}
          password for full access — prescriptions, exports, privacy log and settings require the
          Doctor&apos;s Desk login.
        </p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 disabled:opacity-60 transition-colors"
      >
        {submitting ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
