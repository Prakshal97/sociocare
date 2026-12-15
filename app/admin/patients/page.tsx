"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SearchIcon, XIcon } from "@/components/icons";
import { adminFetchJson } from "@/lib/adminFetch";
import { STATUS_LABELS, type TicketStatus } from "@/lib/ticketStatus";

type Visit = {
  ticketId: string;
  date: string;
  number: number;
  status: TicketStatus;
  billing: { amount: number; method: string } | null;
  hasPrescription: boolean;
};

type Medicine = { name: string; dosage: string; frequency: string; duration: string; instructions: string };
type PrescriptionPreview = {
  diagnosis: string | null;
  notes: string | null;
  medicines: Medicine[];
  followUpDate: string | null;
  photoDataUrl: string | null;
};

type Patient = {
  phone: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  location: string | null;
  lastVisitDate: string;
  visitCount: number;
  isReturning: boolean;
  visits: Visit[];
};

const GENDER_LABEL: Record<string, string> = { MALE: "Male", FEMALE: "Female", OTHER: "Other" };

type Filter = "all" | "new" | "returning";

const AVATAR_COLORS = [
  "bg-emerald-100 text-emerald-700",
  "bg-blue-100 text-blue-700",
  "bg-amber-100 text-amber-800",
  "bg-purple-100 text-purple-700",
  "bg-rose-100 text-rose-700",
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[hash];
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
}

export default function PatientsPage() {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [totalPatients, setTotalPatients] = useState<number | null>(null);
  const [newCount, setNewCount] = useState<number | null>(null);
  const [returningCount, setReturningCount] = useState<number | null>(null);
  const [recent, setRecent] = useState<Patient[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [role, setRole] = useState<"RECEPTION" | "DOCTOR" | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [openRx, setOpenRx] = useState<string | null>(null);
  const [rxPreviews, setRxPreviews] = useState<Record<string, PrescriptionPreview | null | "loading">>({});

  function toggleRx(ticketId: string) {
    if (openRx === ticketId) {
      setOpenRx(null);
      return;
    }
    setOpenRx(ticketId);
    if (rxPreviews[ticketId] !== undefined) return;
    setRxPreviews((m) => ({ ...m, [ticketId]: "loading" }));
    adminFetchJson<{ prescription: PrescriptionPreview | null }>(
      `/api/admin/ticket/${ticketId}/prescription`
    ).then((d) => {
      setRxPreviews((m) => ({ ...m, [ticketId]: d?.prescription ?? null }));
    });
  }

  const isSearching = query.trim().length >= 3;

  useEffect(() => {
    adminFetchJson<{ role: "RECEPTION" | "DOCTOR" }>("/api/admin/me").then((d) => {
      if (d) setRole(d.role);
    });
    adminFetchJson<{ totalPatients: number; newCount: number; returningCount: number; recent: Patient[] }>(
      "/api/admin/patients/overview"
    ).then((d) => {
      if (!d) return;
      setTotalPatients(d.totalPatients);
      setNewCount(d.newCount);
      setReturningCount(d.returningCount);
      setRecent(d.recent || []);
    });
  }, []);

  useEffect(() => {
    if (!isSearching) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(() => {
      adminFetchJson<{ patients: Patient[] }>(
        `/api/admin/patients/search?q=${encodeURIComponent(query.trim())}`
      ).then((d) => {
        if (d) setSearchResults(d.patients || []);
      });
    }, 300);
    return () => clearTimeout(t);
  }, [query, isSearching]);

  async function deletePatient(phone: string) {
    if (!confirm(`Permanently delete all records for ${phone}? This cannot be undone.`)) return;
    setDeleting(phone);
    const res = await fetch("/api/admin/patients/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    setDeleting(null);
    if (res.ok) {
      setSearchResults((list) => list.filter((p) => p.phone !== phone));
      setRecent((list) => list.filter((p) => p.phone !== phone));
      setTotalPatients((n) => (n !== null ? n - 1 : n));
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to delete.");
    }
  }

  const baseList = isSearching ? searchResults : recent;
  const patients = baseList.filter((p) => {
    if (filter === "new") return !p.isReturning;
    if (filter === "returning") return p.isReturning;
    return true;
  });

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-semibold">Patients</h1>
        <p className="text-slate-500 text-sm">
          {totalPatients === null ? "Loading..." : `${totalPatients} patient${totalPatients === 1 ? "" : "s"} registered`}
        </p>
      </header>

      <div className="sticky top-[52px] sm:top-0 z-10 -mx-4 sm:mx-0 px-4 sm:px-0 py-2 sm:py-0 bg-gradient-to-b from-slate-50 via-slate-50 to-transparent sm:bg-transparent space-y-2">
        <div className="relative">
          <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search phone number or name..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {(["all", "new", "returning"] as Filter[]).map((f) => {
            const count =
              f === "all"
                ? totalPatients
                : f === "new"
                  ? newCount
                  : returningCount;
            const label = f === "all" ? "All" : f === "new" ? "New" : "Returning";
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs font-medium px-3 py-1.5 rounded-full border ${
                  filter === f
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-white text-slate-500 border-slate-200"
                }`}
              >
                {label}
                {count !== null && ` (${count})`}
              </button>
            );
          })}
        </div>
      </div>

      {!isSearching && (
        <p className="text-xs uppercase tracking-wide text-slate-400 font-medium">Recently active</p>
      )}
      {query.trim().length > 0 && query.trim().length < 3 && (
        <p className="text-sm text-slate-400 text-center py-6">Type at least 3 characters to search.</p>
      )}
      {isSearching && patients.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-6">No matching patients found.</p>
      )}
      {!isSearching && totalPatients === 0 && (
        <p className="text-sm text-slate-400 text-center py-6">
          No patients registered yet. Add your first patient or display your registration QR code from
          the Queue tab.
        </p>
      )}

      <div className="space-y-3">
        {patients.map((p) => (
          <div key={p.phone} className="bg-white rounded-2xl shadow-md border border-brand-100 overflow-hidden">
            <button
              onClick={() => setExpanded(expanded === p.phone ? null : p.phone)}
              className="w-full flex items-center gap-3 p-4 text-left"
            >
              <div
                className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold ${avatarColor(p.name)}`}
              >
                {initials(p.name)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800">
                  {p.name}{" "}
                  <span
                    className={`ml-1 text-[10px] uppercase font-medium px-2 py-0.5 rounded-full ${
                      p.isReturning ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {p.isReturning ? "Returning" : "New"}
                  </span>
                </p>
                <p className="text-sm text-slate-500">
                  {p.phone} &middot; Age {p.age}
                  {p.gender && <> &middot; {GENDER_LABEL[p.gender]}</>}
                  {p.location && <> &middot; {p.location}</>}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Last visit {p.lastVisitDate}</p>
              </div>
              <p className="text-xs text-slate-400 shrink-0">{p.visitCount} visit{p.visitCount !== 1 ? "s" : ""}</p>
            </button>
            {expanded === p.phone && (
              <div className="border-t border-slate-100 divide-y divide-slate-100">
                {p.visits.map((v, i) => {
                  const preview = rxPreviews[v.ticketId];
                  return (
                  <div key={v.ticketId} className="p-4 flex items-start gap-3 text-sm">
                    <div className="flex flex-col items-center pt-1 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                      {i < p.visits.length - 1 && <span className="w-px flex-1 bg-slate-200 mt-1" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">
                            {v.date} &middot; #{v.number}
                          </p>
                          <p className="text-slate-400 text-xs">
                            {STATUS_LABELS[v.status]}
                            {v.billing && ` · ₹${v.billing.amount} (${v.billing.method})`}
                          </p>
                        </div>
                        {v.hasPrescription && (
                          <button
                            type="button"
                            onClick={() => toggleRx(v.ticketId)}
                            className="text-xs text-brand-700 underline underline-offset-2 shrink-0"
                          >
                            {openRx === v.ticketId ? "Hide Rx" : "View Rx"}
                          </button>
                        )}
                      </div>
                      {openRx === v.ticketId && (
                        <div className="mt-2 bg-slate-50 rounded-lg p-3 space-y-2">
                          {preview === "loading" || preview === undefined ? (
                            <p className="text-xs text-slate-400">Loading...</p>
                          ) : preview === null ? (
                            <p className="text-xs text-slate-400">No prescription details found.</p>
                          ) : (
                            <>
                              {preview.diagnosis && (
                                <p className="text-xs">
                                  <span className="text-slate-400">Diagnosis:</span>{" "}
                                  <span className="font-medium">{preview.diagnosis}</span>
                                </p>
                              )}
                              {preview.medicines.length > 0 && (
                                <ul className="text-xs space-y-1">
                                  {preview.medicines.map((m, mi) => (
                                    <li key={mi}>
                                      <span className="font-medium">{m.name}</span>
                                      {[m.dosage, m.frequency, m.duration].filter(Boolean).length > 0 && (
                                        <span className="text-slate-500">
                                          {" "}
                                          — {[m.dosage, m.frequency, m.duration].filter(Boolean).join(", ")}
                                        </span>
                                      )}
                                      {m.instructions && (
                                        <span className="text-slate-400"> ({m.instructions})</span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {preview.notes && (
                                <p className="text-xs">
                                  <span className="text-slate-400">Notes:</span> {preview.notes}
                                </p>
                              )}
                              {preview.followUpDate && (
                                <p className="text-xs text-slate-400">
                                  Follow-up: {new Date(preview.followUpDate).toLocaleDateString()}
                                </p>
                              )}
                              {preview.photoDataUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={preview.photoDataUrl}
                                  alt="Scanned prescription"
                                  className="max-h-28 rounded-lg border border-slate-200"
                                />
                              )}
                              {!preview.diagnosis &&
                                preview.medicines.length === 0 &&
                                !preview.notes &&
                                !preview.photoDataUrl && (
                                  <p className="text-xs text-slate-400">No prescription details found.</p>
                                )}
                              <Link
                                href={`/admin/ticket/${v.ticketId}/prescription`}
                                className="inline-block text-xs text-brand-700 underline underline-offset-2"
                              >
                                Edit prescription &rarr;
                              </Link>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })}
                {role === "DOCTOR" && (
                  <div className="p-4">
                    <button
                      onClick={() => deletePatient(p.phone)}
                      disabled={deleting === p.phone}
                      className="text-xs text-red-600 underline underline-offset-2 disabled:opacity-50"
                    >
                      {deleting === p.phone ? "Deleting..." : "Delete all records for this patient (DPDP erasure request)"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
