"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function JoinForm({ date, token }: { date: string; token: string }) {
  const router = useRouter();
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
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          token,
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
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      router.push(`/ticket/${data.ticketId}`);
    } catch {
      setError("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl shadow-lg p-6 space-y-4 border border-brand-100"
    >
      <div>
        <label className="block text-sm font-medium mb-1 text-slate-700" htmlFor="name">
          Full name
        </label>
        <input
          id="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          placeholder="Jane Doe"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-700" htmlFor="age">
            Age
          </label>
          <input
            id="age"
            required
            type="number"
            min={0}
            max={130}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            placeholder="32"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-slate-700" htmlFor="gender">
            Gender (optional)
          </label>
          <select
            id="gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          >
            <option value="">Prefer not to say</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1 text-slate-700" htmlFor="phone">
          Phone
        </label>
        <input
          id="phone"
          required
          type="tel"
          inputMode="numeric"
          pattern="\+?\d{7,15}"
          title="Enter a valid phone number (digits only)"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ""))}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          placeholder="9876543210"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1 text-slate-700" htmlFor="location">
          Location / area (optional)
        </label>
        <input
          id="location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          placeholder="Andheri, Mumbai"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1 text-slate-700" htmlFor="previousVisitAt">
          Previous visit date (optional)
        </label>
        <input
          id="previousVisitAt"
          type="date"
          value={previousVisitAt}
          onChange={(e) => setPreviousVisitAt(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
        />
      </div>
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={whatsappOptIn}
          onChange={(e) => setWhatsappOptIn(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-brand-600"
        />
        <span>
          Send me appointment &amp; follow-up updates on WhatsApp
        </span>
      </label>
      <label className="flex items-start gap-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
        <input
          type="checkbox"
          required
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-brand-600"
        />
        <span>
          I consent to SocioCare collecting and storing my details for clinic record-keeping,
          as per the DPDP Act, 2023. I can request deletion of my data at any time.
        </span>
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting || !consentGiven}
        className="w-full rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 disabled:opacity-60 transition-colors"
      >
        {submitting ? "Getting your number..." : "Get my number"}
      </button>
    </form>
  );
}
