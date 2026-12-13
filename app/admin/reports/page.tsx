"use client";

import { useEffect, useState } from "react";
import { adminFetchJson } from "@/lib/adminFetch";

type Row = {
  date: string;
  total: number;
  new: number;
  returning: number;
  noShow: number;
  cash: number;
  upi: number;
  collection: number;
  pendingCount: number;
};

const RANGE_OPTIONS = [7, 30, 60] as const;

type AppointmentSummary = { total: number; completed: number; noShow: number };

export default function ReportsPage() {
  const [report, setReport] = useState<Row[]>([]);
  const [appointmentSummary, setAppointmentSummary] = useState<AppointmentSummary>({
    total: 0,
    completed: 0,
    noShow: 0,
  });
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<(typeof RANGE_OPTIONS)[number]>(30);

  useEffect(() => {
    setLoading(true);
    adminFetchJson<{ report: Row[]; appointmentSummary: AppointmentSummary }>(
      `/api/admin/reports?days=${days}`
    ).then((d) => {
      if (!d) return;
      setReport(d.report || []);
      setAppointmentSummary(d.appointmentSummary || { total: 0, completed: 0, noShow: 0 });
      setLoading(false);
    });
  }, [days]);

  const footfall = report.slice(-7);
  const maxFootfall = Math.max(1, ...footfall.map((r) => r.total));

  const totals = report.reduce(
    (acc, r) => ({
      total: acc.total + r.total,
      new: acc.new + r.new,
      returning: acc.returning + r.returning,
      collection: acc.collection + r.collection,
      pendingCount: acc.pendingCount + r.pendingCount,
    }),
    { total: 0, new: 0, returning: 0, collection: 0, pendingCount: 0 }
  );

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold">Reports</h1>
          <p className="text-slate-500 text-sm">Patient footfall and collection, last {days} days.</p>
        </div>
        <a
          href={`/api/admin/reports/export?days=${days}`}
          className="shrink-0 text-xs font-medium rounded-lg border border-slate-300 px-3 py-2 hover:bg-slate-50"
        >
          Download CSV
        </a>
      </header>

      <div className="flex gap-2">
        {RANGE_OPTIONS.map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full border ${
              days === d ? "bg-brand-600 text-white border-brand-600" : "bg-white text-slate-500 border-slate-200"
            }`}
          >
            {d} days
          </button>
        ))}
      </div>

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

      <section className="grid grid-cols-2 gap-2 sm:gap-6">
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Total collection</p>
          <p className="text-xl sm:text-3xl font-bold text-brand-700">₹{totals.collection}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Pending payments</p>
          <p className="text-xl sm:text-3xl font-bold text-amber-600">{totals.pendingCount}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-3">Patient footfall (last 7 days)</p>
          {footfall.length === 0 ? (
            <p className="text-sm text-slate-400">No data yet.</p>
          ) : (
            <div className="flex items-end gap-2 h-28">
              {footfall.map((r) => (
                <div key={r.date} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-brand-500 rounded-t"
                    style={{ height: `${Math.max(4, (r.total / maxFootfall) * 100)}%` }}
                    title={`${r.date}: ${r.total}`}
                  />
                  <span className="text-[10px] text-slate-400">{r.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-3">Appointments</p>
          <div className="grid grid-cols-3 text-center gap-2">
            <div>
              <p className="text-lg font-bold">{appointmentSummary.total}</p>
              <p className="text-xs text-slate-400">Total</p>
            </div>
            <div>
              <p className="text-lg font-bold text-green-600">{appointmentSummary.completed}</p>
              <p className="text-xs text-slate-400">Completed</p>
            </div>
            <div>
              <p className="text-lg font-bold text-red-600">{appointmentSummary.noShow}</p>
              <p className="text-xs text-slate-400">No-show</p>
            </div>
          </div>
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
                <li key={r.date} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-800 text-sm">{r.date}</p>
                    <p className="text-sm font-semibold text-brand-700">₹{r.collection}</p>
                  </div>
                  <div className="flex gap-3 text-xs flex-wrap">
                    <span className="text-slate-500">{r.total} total</span>
                    <span className="text-emerald-600">{r.new} new</span>
                    <span className="text-blue-600">{r.returning} ret.</span>
                    {r.noShow > 0 && <span className="text-red-600">{r.noShow} no-show</span>}
                    {r.pendingCount > 0 && <span className="text-amber-600">{r.pendingCount} pending</span>}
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
                  <th className="p-3">Cash</th>
                  <th className="p-3">UPI</th>
                  <th className="p-3">Collection</th>
                  <th className="p-3">Pending</th>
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
                    <td className="p-3">₹{r.cash}</td>
                    <td className="p-3">₹{r.upi}</td>
                    <td className="p-3 font-semibold text-brand-700">₹{r.collection}</td>
                    <td className="p-3 text-amber-600">{r.pendingCount}</td>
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
