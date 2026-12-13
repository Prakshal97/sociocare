"use client";

import { useState } from "react";

export default function AddPatientForm({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [previousVisitAt, setPreviousVisitAt] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/admin/add-patient", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        age,
        gender: gender || undefined,
        phone,
        location,
        previousVisitAt,
        whatsappOptIn,
        consentGiven,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to add patient.");
      return;
    }
    setName("");
    setAge("");
    setGender("");
    setPhone("");
    setLocation("");
    setPreviousVisitAt("");
    setConsentGiven(false);
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
        <div className="w-full sm:w-40">
          <label className="block text-xs font-medium mb-1 text-slate-500">Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <div className="w-full sm:w-20">
          <label className="block text-xs font-medium mb-1 text-slate-500">Age</label>
          <input
            required
            type="number"
            min={0}
            max={130}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="32"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <div className="w-full sm:w-28">
          <label className="block text-xs font-medium mb-1 text-slate-500">Gender</label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          >
            <option value="">—</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div className="w-full sm:w-36">
          <label className="block text-xs font-medium mb-1 text-slate-500">Phone</label>
          <input
            required
            type="tel"
            inputMode="numeric"
            pattern="\+?\d{7,15}"
            title="Enter a valid phone number (digits only)"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ""))}
            placeholder="9876543210"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <div className="w-full sm:w-40">
          <label className="block text-xs font-medium mb-1 text-slate-500">Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Andheri"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <div className="w-full sm:w-40">
          <label className="block text-xs font-medium mb-1 text-slate-500">Previous visit</label>
          <input
            type="date"
            value={previousVisitAt}
            onChange={(e) => setPreviousVisitAt(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
        <button
          type="submit"
          disabled={submitting || !consentGiven}
          className="w-full sm:w-auto rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 disabled:opacity-60 transition-colors"
        >
          {submitting ? "Adding..." : "Add patient"}
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-500">
        <input
          type="checkbox"
          checked={whatsappOptIn}
          onChange={(e) => setWhatsappOptIn(e.target.checked)}
          className="w-4 h-4 accent-brand-600"
        />
        Send WhatsApp updates to this patient
      </label>
      <label className="flex items-center gap-2 text-xs text-slate-600 font-medium">
        <input
          type="checkbox"
          required
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="w-4 h-4 accent-brand-600"
        />
        Patient has consented to SocioCare storing their details (DPDP Act)
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
