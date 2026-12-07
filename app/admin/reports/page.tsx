"use client";

import { useEffect, useState } from "react";
import { adminFetchJson } from "@/lib/adminFetch";

type Row = { date: string; total: number; new: number; returning: number; noShow: number };

export default function ReportsPage() {
  const [report, setReport] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetchJson<{ report: Row[] }>("/api/admin/reports?days=14").then((d) => {
      if (!d) return;
      setReport(d.report || []);
      setLoading(false);
    });
  }, []);

  const totals = report.reduce(
    (acc, r) => ({
      total: acc.total + r.total,
      new: acc.new + r.new,
      returning: acc.returning + r.returning,
    }),
    { total: 0, new: 0, returning: 0 }
  );

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-semibold">Reports</h1>
        <p className="text-slate-500 text-sm">Daily footfall for the last 14 days.</p>
      </header>

      <section className="grid grid-cols-3 gap-2 sm:gap-6">
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Total patients</p>
          <p className="text-xl sm:text-3xl font-bold">{totals.total}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">New</p>
          <p className="text-xl sm:text-3xl font-bold text-emerald-600">{totals.new}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Returning</p>
          <p className="text-xl sm:text-3xl font-bold text-blue-600">{totals.returning}</p>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
        {loading ? (
          <p className="p-6 text-center text-slate-400 text-sm">Loading...</p>
        ) : report.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">No data yet.</p>
        ) : (
          <>
            {/* Card list — small screens */}
            <ul className="sm:hidden divide-y divide-slate-100">
              {report.map((r) => (
                <li key={r.date} className="p-4 flex items-center justify-between">
                  <p className="font-medium text-slate-800 text-sm">{r.date}</p>
                  <div className="flex gap-3 text-xs">
                    <span className="text-slate-500">{r.total} total</span>
                    <span className="text-emerald-600">{r.new} new</span>
                    <span className="text-blue-600">{r.returning} ret.</span>
                    {r.noShow > 0 && <span className="text-red-600">{r.noShow} no-show</span>}
                  </div>
                </li>
              ))}
            </ul>

            {/* Table — sm and up */}
            <table className="hidden sm:table w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">New</th>
                  <th className="p-3">Returning</th>
                  <th className="p-3">No-show</th>
                </tr>
              </thead>
              <tbody>
                {report.map((r) => (
                  <tr key={r.date} className="border-t border-slate-100">
                    <td className="p-3 font-medium">{r.date}</td>
                    <td className="p-3">{r.total}</td>
                    <td className="p-3 text-emerald-600">{r.new}</td>
                    <td className="p-3 text-blue-600">{r.returning}</td>
                    <td className="p-3 text-red-600">{r.noShow}</td>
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
