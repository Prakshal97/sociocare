"use client";

import { useEffect, useState } from "react";
import { reliableFetch } from "@/lib/reliableFetch";
import { adminFetchJson } from "@/lib/adminFetch";

type Pending = { ticketId: string; name: string; date: string; completedAt: string | null; followUpDate: string | null };

export default function RemindersPage() {
  const [configured, setConfigured] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [loading, setLoading] = useState(true);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());

  function load() {
    adminFetchJson<{ configured: boolean; pending: Pending[] }>("/api/admin/reminders").then((d) => {
      if (!d) return;
      setConfigured(d.configured);
      setPending(d.pending || []);
      setLoading(false);
    });
  }

  useEffect(load, []);

  async function send(ticketId: string) {
    await reliableFetch(`/api/admin/ticket/${ticketId}/follow-up`, { method: "POST" });
    setSentIds((s) => new Set(s).add(ticketId));
  }

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-semibold">WhatsApp reminders</h1>
        <p className="text-slate-500 text-sm">Follow-up and review-request messages.</p>
      </header>

      {!configured && (
        <section className="bg-gradient-to-br from-brand-600 to-brand-700 text-white rounded-2xl shadow-lg p-6 space-y-3">
          <p className="text-xs uppercase tracking-wide text-brand-100 font-medium">Add-on</p>
          <h2 className="text-lg font-semibold">
            {loading ? "..." : pending.length} follow-up{pending.length === 1 ? "" : "s"} waiting to go out
          </h2>
          <p className="text-sm text-brand-50">
            Turn on the WhatsApp add-on to automatically remind patients about follow-ups and ask for a
            Google review after their visit — priced separately since each message has a small delivery
            cost.
          </p>
          <p className="text-xs text-brand-100">
            Contact SocioKraft to set up your clinic&apos;s WhatsApp number — this is configured for you,
            not from Settings.
          </p>
        </section>
      )}

      <section className="bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
        {loading ? (
          <p className="p-6 text-center text-slate-400 text-sm">Loading...</p>
        ) : pending.length === 0 ? (
          <p className="p-6 text-center text-slate-400 text-sm">No follow-ups waiting. All caught up!</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pending.map((p) => (
              <li key={p.ticketId} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">{p.name}</p>
                  <p className="text-xs text-slate-400">
                    Visited {p.date}
                    {p.followUpDate && ` · Follow-up due ${new Date(p.followUpDate).toLocaleDateString()}`}
                  </p>
                </div>
                <button
                  onClick={() => send(p.ticketId)}
                  disabled={!configured || sentIds.has(p.ticketId)}
                  className="w-full sm:w-auto shrink-0 text-sm px-3 py-2.5 rounded-lg bg-brand-600 text-white font-medium disabled:opacity-40 active:scale-95 transition-transform"
                >
                  {sentIds.has(p.ticketId) ? "Sent" : "Send reminder"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
