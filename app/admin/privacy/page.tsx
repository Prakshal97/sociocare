"use client";

import { useEffect, useState } from "react";
import { redirectIfUnauthorized } from "@/lib/adminFetch";

type LogEntry = { id: string; action: string; role: string; detail: string | null; createdAt: string };

const ACTION_LABEL: Record<string, string> = {
  VIEW_PHONE: "Revealed a masked phone number",
  VIEW_PATIENT_HISTORY: "Searched patient history",
  VIEW_PRESCRIPTION: "Viewed a prescription",
  EXPORT_CSV: "Exported CSV data",
  DELETE_PATIENT_DATA: "Deleted patient data (erasure request)",
};

export default function PrivacyPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    fetch("/api/admin/audit").then(async (r) => {
      if (redirectIfUnauthorized(r)) return;
      if (r.status === 403) {
        setForbidden(true);
        return;
      }
      const d = await r.json();
      setLogs(d.logs || []);
    });
  }, []);

  if (forbidden) {
    return (
      <main className="p-4 sm:p-6 max-w-2xl mx-auto">
        <p className="text-slate-500">
          This page needs the <span className="font-medium text-slate-700">Doctor&apos;s Desk</span>{" "}
          login. Log out and sign back in with the doctor password to view the privacy log.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-semibold">Privacy log</h1>
        <p className="text-slate-500 text-sm">
          Every time a phone number is revealed, a record is exported, or data is deleted, it&apos;s
          logged here with who and when.
        </p>
      </header>

      <section className="bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
        {logs.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">No activity logged yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {logs.map((l) => (
              <li key={l.id} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-800 text-sm">
                    {ACTION_LABEL[l.action] || l.action}
                  </p>
                  <span className="text-[10px] uppercase font-medium text-slate-400">{l.role}</span>
                </div>
                {l.detail && <p className="text-xs text-slate-400 mt-0.5">{l.detail}</p>}
                <p className="text-xs text-slate-300 mt-0.5">{new Date(l.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
