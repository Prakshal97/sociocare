"use client";

import { useEffect, useState } from "react";
import { adminFetchJson } from "@/lib/adminFetch";
import { STATUS_LABELS, type TicketStatus } from "@/lib/ticketStatus";

type Ticket = {
  id: string;
  number: number;
  name: string;
  age: number;
  phone: string;
  location: string | null;
  status: TicketStatus;
  billing: { amount: number; method: string } | null;
};

export default function HistoryPage() {
  const [days, setDays] = useState<{ date: string; ticketCount: number }[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [role, setRole] = useState<"RECEPTION" | "DOCTOR" | null>(null);

  useEffect(() => {
    adminFetchJson<{ role: "RECEPTION" | "DOCTOR" }>("/api/admin/me").then((d) => {
      if (d) setRole(d.role);
    });
  }, []);

  useEffect(() => {
    adminFetchJson<{ days: { date: string; ticketCount: number }[] }>("/api/admin/days").then((d) => {
      if (!d) return;
      setDays(d.days);
      if (d.days[0]) setSelected(d.days[0].date);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    adminFetchJson<{ tickets: Ticket[] }>(`/api/admin/history?date=${selected}`).then((d) => {
      if (d) setTickets(d.tickets);
    });
  }, [selected]);

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl sm:text-2xl font-semibold">History &amp; export</h1>
        <p className="text-slate-500 text-sm">Browse any past day&apos;s patient list.</p>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <select
          value={selected ?? ""}
          onChange={(e) => setSelected(e.target.value)}
          className="w-full sm:w-auto rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {days.map((d) => (
            <option key={d.date} value={d.date}>
              {d.date} ({d.ticketCount} patients)
            </option>
          ))}
        </select>
        {selected && role === "DOCTOR" && (
          <a
            href={`/api/admin/export?date=${selected}`}
            className="text-sm px-3 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-center transition-colors"
          >
            Export CSV
          </a>
        )}
      </div>

      {role === "DOCTOR" && (
        <div className="bg-white rounded-2xl shadow-sm border border-brand-100 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="font-medium text-slate-700 text-sm">Full data backup</p>
            <p className="text-xs text-slate-400">Download every patient record your clinic has ever stored, as one CSV.</p>
          </div>
          <a
            href="/api/admin/export-all"
            className="shrink-0 text-sm px-3 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-center transition-colors"
          >
            Export all data
          </a>
        </div>
      )}

      <section className="bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
        {tickets.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">No data for this day.</p>
        ) : (
          <>
            {/* Card list — small screens */}
            <ul className="sm:hidden divide-y divide-slate-100">
              {tickets.map((t) => (
                <li key={t.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p>
                      <span className="text-lg font-semibold">#{t.number}</span>{" "}
                      <span className="text-slate-700">{t.name}</span>
                    </p>
                    <p className="text-sm text-slate-500">
                      Age {t.age} &middot; {t.phone}
                      {t.location && <> &middot; {t.location}</>}
                    </p>
                    {t.billing && (
                      <p className="text-xs text-emerald-700">
                        ₹{t.billing.amount} ({t.billing.method})
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {STATUS_LABELS[t.status]}
                  </span>
                </li>
              ))}
            </ul>

            {/* Table — sm and up */}
            <table className="hidden sm:table w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Age</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Billing</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100">
                    <td className="p-3 font-semibold">{t.number}</td>
                    <td className="p-3">{t.name}</td>
                    <td className="p-3">{t.age}</td>
                    <td className="p-3">{t.phone}</td>
                    <td className="p-3">{t.location || "—"}</td>
                    <td className="p-3">{STATUS_LABELS[t.status]}</td>
                    <td className="p-3">
                      {t.billing ? `₹${t.billing.amount} (${t.billing.method})` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </main>
  );
}
