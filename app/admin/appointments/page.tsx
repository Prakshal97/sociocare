"use client";

import { useEffect, useState } from "react";
import { adminFetchJson } from "@/lib/adminFetch";
import { reliableFetch } from "@/lib/reliableFetch";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_STYLES,
  APPOINTMENT_TYPE_LABELS,
  type AppointmentStatus,
  type AppointmentType,
} from "@/lib/appointmentStatus";

type Appointment = {
  id: string;
  name: string;
  phone: string;
  age: number | null;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  type: AppointmentType;
  notes: string | null;
  scheduledAt: string;
  status: AppointmentStatus;
};

function shiftDate(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDateLabel(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export default function AppointmentsPage() {
  const [tab, setTab] = useState<"today" | "upcoming">("today");
  const [date, setDate] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [whatsappConfigured, setWhatsappConfigured] = useState(false);
  const [remindedIds, setRemindedIds] = useState<Set<string>>(new Set());
  const [bookOpen, setBookOpen] = useState(false);

  function load() {
    setLoading(true);
    const url =
      tab === "upcoming"
        ? "/api/admin/appointments?scope=upcoming"
        : `/api/admin/appointments${date ? `?date=${date}` : ""}`;
    adminFetchJson<{ date?: string; appointments: Appointment[] }>(url).then((d) => {
      if (!d) return;
      if (d.date) setDate(d.date);
      setAppointments(d.appointments || []);
      setLoading(false);
    });
  }

  useEffect(load, [tab, date]);

  useEffect(() => {
    adminFetchJson<{ configured: boolean }>("/api/admin/reminders").then((d) => {
      if (d) setWhatsappConfigured(d.configured);
    });
  }, []);

  async function updateStatus(id: string, status: AppointmentStatus) {
    await reliableFetch(`/api/admin/appointments/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  }

  async function remind(id: string) {
    await reliableFetch(`/api/admin/appointments/${id}/remind`, { method: "POST" });
    setRemindedIds((s) => new Set(s).add(id));
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold">Appointments</h1>
          <p className="text-slate-500 text-sm">Schedule and manage patient appointments.</p>
        </div>
        <button
          onClick={() => setBookOpen(true)}
          className="shrink-0 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 active:scale-95 transition-transform"
        >
          + Book
        </button>
      </header>

      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setTab("today")}
          className={`flex-1 sm:flex-none px-5 py-3 text-sm font-medium border-b-2 ${
            tab === "today" ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500"
          }`}
        >
          Today
        </button>
        <button
          onClick={() => setTab("upcoming")}
          className={`flex-1 sm:flex-none px-5 py-3 text-sm font-medium border-b-2 ${
            tab === "upcoming" ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500"
          }`}
        >
          Upcoming
        </button>
      </div>

      {tab === "today" && date && (
        <div className="flex items-center justify-between bg-white rounded-xl shadow-sm border border-brand-100 px-3 py-2">
          <button
            onClick={() => setDate(shiftDate(date, -1))}
            aria-label="Previous day"
            className="p-2 text-slate-400 hover:text-slate-600"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>
          <p className="text-sm font-medium text-slate-700">{formatDateLabel(date)}</p>
          <button
            onClick={() => setDate(shiftDate(date, 1))}
            aria-label="Next day"
            className="p-2 text-slate-400 hover:text-slate-600"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      <section className="bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
        {loading ? (
          <p className="p-6 text-center text-slate-400 text-sm">Loading...</p>
        ) : appointments.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">
            {tab === "today" ? "No appointments booked for this day." : "No upcoming appointments."}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {appointments.map((a) => (
              <li key={a.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800">
                      {formatTime(a.scheduledAt)} &middot; {a.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {APPOINTMENT_TYPE_LABELS[a.type]}
                      {tab === "upcoming" && ` · ${formatDateLabel(a.scheduledAt.slice(0, 10))}`}
                      {a.age != null && ` · Age ${a.age}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-1 rounded-full text-xs font-medium ${APPOINTMENT_STATUS_STYLES[a.status]}`}
                  >
                    {APPOINTMENT_STATUS_LABELS[a.status]}
                  </span>
                </div>
                {a.notes && <p className="text-xs text-slate-400">{a.notes}</p>}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={() => updateStatus(a.id, "COMPLETED")}
                    disabled={a.status === "COMPLETED"}
                    className="text-xs py-2 rounded-lg bg-green-600 text-white font-medium disabled:opacity-40 active:scale-95 transition-transform"
                  >
                    Done
                  </button>
                  <button
                    onClick={() => updateStatus(a.id, "CANCELLED")}
                    disabled={a.status === "CANCELLED"}
                    className="text-xs py-2 rounded-lg bg-slate-200 text-slate-700 font-medium disabled:opacity-40 active:scale-95 transition-transform"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => updateStatus(a.id, "NO_SHOW")}
                    disabled={a.status === "NO_SHOW"}
                    className="text-xs py-2 rounded-lg bg-red-600 text-white font-medium disabled:opacity-40 active:scale-95 transition-transform"
                  >
                    No-show
                  </button>
                  <button
                    onClick={() => remind(a.id)}
                    disabled={!whatsappConfigured || remindedIds.has(a.id)}
                    title={!whatsappConfigured ? "WhatsApp isn't set up for this clinic yet" : ""}
                    className="text-xs py-2 rounded-lg bg-slate-100 text-slate-600 font-medium disabled:opacity-40 active:scale-95 transition-transform"
                  >
                    {remindedIds.has(a.id) ? "Reminded" : "Remind"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {bookOpen && (
        <BookAppointmentSheet
          onClose={() => setBookOpen(false)}
          onBooked={() => {
            setBookOpen(false);
            load();
          }}
        />
      )}
    </main>
  );
}

function BookAppointmentSheet({ onClose, onBooked }: { onClose: () => void; onBooked: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [type, setType] = useState<AppointmentType>("CONSULTATION");
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        age: age || undefined,
        gender: gender || undefined,
        type,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : "",
        notes: notes || undefined,
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      const data = await res?.json().catch(() => ({}));
      setError(data?.error || "Failed to book appointment.");
      return;
    }
    onBooked();
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-96 max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 space-y-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <p className="font-medium text-slate-800">Book appointment</p>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Full name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoFocus />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Mobile number</label>
          <input
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ""))}
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Age</label>
            <input type="number" min={0} max={130} value={age} onChange={(e) => setAge(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Gender</label>
            <select value={gender} onChange={(e) => setGender(e.target.value)} className={`${inputClass} bg-white`}>
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Type</label>
          <div className="flex gap-2">
            {(["CONSULTATION", "FOLLOW_UP"] as AppointmentType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 text-sm py-2 rounded-lg font-medium ${
                  type === t ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {APPOINTMENT_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Date &amp; time</label>
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputClass} />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2 pt-1">
          <button
            onClick={save}
            disabled={saving || !name || !phone || !scheduledAt}
            className="flex-1 text-sm py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:opacity-60 transition-colors"
          >
            {saving ? "Booking..." : "Book appointment"}
          </button>
          <button onClick={onClose} className="flex-1 text-sm py-2.5 rounded-lg bg-slate-100 text-slate-600 font-medium">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
