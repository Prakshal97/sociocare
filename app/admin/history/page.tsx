"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Ticket = {
  id: string;
  number: number;
  name: string;
  age: number;
  phone: string;
  location: string | null;
  status: string;
  billing: { amount: number; method: string } | null;
};

export default function HistoryPage() {
  const [days, setDays] = useState<{ date: string; ticketCount: number }[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    fetch("/api/admin/days")
      .then((r) => r.json())
      .then((d) => {
        setDays(d.days);
        if (d.days[0]) setSelected(d.days[0].date);
      });
  }, []);

  useEffect(() => {
    if (!selected) return;
    fetch(`/api/admin/history?date=${selected}`)
      .then((r) => r.json())
      .then((d) => setTickets(d.tickets));
  }, [selected]);

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-brand-600 font-medium">SocioCare</p>
          <h1 className="text-xl sm:text-2xl font-semibold">History &amp; export</h1>
        </div>
        <Link href="/admin" className="text-sm text-brand-700 underline underline-offset-2">
          Back to dashboard
        </Link>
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
        {selected && (
          <a
            href={`/api/admin/export?date=${selected}`}
            className="text-sm px-3 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-center transition-colors"
          >
            Export CSV
          </a>
        )}
      </div>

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
                    {t.status.replace("_", " ")}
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
                    <td className="p-3">{t.status.replace("_", " ")}</td>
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
