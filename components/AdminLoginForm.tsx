"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Login failed.");
      setSubmitting(false);
      return;
    }
    router.push(searchParams.get("next") || "/admin");
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 space-y-4 border border-brand-100">
      <div className="mx-auto w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center text-xl font-bold">
        S
      </div>
      <h1 className="text-xl font-semibold text-center">SocioCare — Admin login</h1>
      <p className="text-xs text-center uppercase tracking-wide text-brand-600 font-medium">By SocioKraft</p>
      <div>
        <label className="block text-sm font-medium mb-1" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
        />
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
