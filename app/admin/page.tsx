"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AddPatientForm from "@/components/AddPatientForm";
import BillingButton from "@/components/BillingButton";
import { onPendingCountChange, reliableFetch } from "@/lib/reliableFetch";

type Ticket = {
  id: string;
  number: number;
  name: string;
  age: number;
  phone: string;
  location: string | null;
  previousVisitAt: string | null;
  whatsappOptIn: boolean;
  status: "WAITING" | "CHECKED_IN" | "COMPLETED" | "NO_SHOW";
  billing: { amount: number; method: "CASH" | "UPI" } | null;
  prescription: { id: string } | null;
};

type TodayData = {
  date: string;
  joinUrl: string;
  qrDataUrl: string;
  nowServing: number;
  tickets: Ticket[];
  billingTotals: { total: number; cash: number; upi: number };
};

const STATUS_STYLES: Record<Ticket["status"], string> = {
  WAITING: "bg-amber-100 text-amber-800",
  CHECKED_IN: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  NO_SHOW: "bg-red-100 text-red-700",
};

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"queue" | "no-show">("queue");
  const [pending, setPending] = useState(0);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/today", { cache: "no-store" }).catch(() => null);
    if (!res) return; // transient network error; next poll retries
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    if (!res.ok) {
      setError("Failed to load today's queue.");
      return;
    }
    setData(await res.json());
    setError(null);
  }, [router]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => onPendingCountChange(setPending), []);

  async function updateStatus(ticketId: string, status: Ticket["status"]) {
    await reliableFetch(`/api/admin/ticket/${ticketId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function sendFollowUp(ticketId: string) {
    await reliableFetch(`/api/admin/ticket/${ticketId}/follow-up`, { method: "POST" });
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  if (error) {
    return <main className="p-4 sm:p-6 text-red-600">{error}</main>;
  }
  if (!data) {
    return <main className="p-4 sm:p-6 text-slate-500">Loading...</main>;
  }

  const waitingCount = data.tickets.filter((t) => t.status === "WAITING").length;
  const queueTickets = data.tickets.filter((t) => t.status !== "NO_SHOW");
  const noShowTickets = data.tickets.filter((t) => t.status === "NO_SHOW");

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-5xl mx-auto space-y-6 sm:space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
              S
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold">SocioCare — Admin</h1>
          </div>
          <p className="text-slate-400 text-xs uppercase tracking-wide ml-10">By SocioKraft</p>
          <p className="text-slate-500 text-sm ml-10">{data.date}</p>
        </div>
        <div className="flex items-center gap-4">
          {pending > 0 && (
            <span className="text-xs bg-amber-100 text-amber-800 rounded-full px-3 py-1 font-medium">
              {pending} pending sync
            </span>
          )}
          <Link href="/admin/history" className="text-sm text-brand-700 underline underline-offset-2">
            History &amp; export
          </Link>
          <button onClick={logout} className="text-sm text-slate-500 underline underline-offset-2">
            Log out
          </button>
        </div>
      </header>

      <section className="grid grid-cols-3 gap-2 sm:gap-6">
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Now serving</p>
          <p className="text-xl sm:text-4xl font-bold text-brand-700">
            {data.nowServing ? `Token No. ${data.nowServing}` : "—"}
          </p>
        </div>
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Waiting</p>
          <p className="text-2xl sm:text-5xl font-bold">{waitingCount}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Total today</p>
          <p className="text-2xl sm:text-5xl font-bold">{data.tickets.length}</p>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100">
        <p className="font-medium mb-3 text-slate-700">Today&apos;s billing</p>
        <div className="grid grid-cols-3 gap-2 sm:gap-6 text-center">
          <div>
            <p className="text-slate-500 text-xs mb-1">Cash</p>
            <p className="text-lg sm:text-2xl font-semibold">₹{data.billingTotals.cash}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-1">UPI</p>
            <p className="text-lg sm:text-2xl font-semibold">₹{data.billingTotals.upi}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-1">Total</p>
            <p className="text-lg sm:text-2xl font-semibold text-brand-700">₹{data.billingTotals.total}</p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-md p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 sm:gap-5 border border-brand-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={data.qrDataUrl} alt="Today's queue QR code" className="w-32 h-32 sm:w-40 sm:h-40 shrink-0" />
        <div className="text-sm text-center sm:text-left">
          <p className="font-medium mb-1">Today&apos;s join link</p>
          <p className="text-slate-500 break-all">{data.joinUrl}</p>
          <p className="text-slate-400 mt-2">
            Display this QR code at reception. It refreshes automatically every day.
          </p>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100">
        <p className="font-medium mb-3 text-slate-700">Add a walk-in patient</p>
        <AddPatientForm onAdded={load} />
      </section>

      <section className="bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setTab("queue")}
            className={`flex-1 sm:flex-none px-5 py-3 text-sm font-medium border-b-2 ${
              tab === "queue"
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500"
            }`}
          >
            Queue ({queueTickets.length})
          </button>
          <button
            onClick={() => setTab("no-show")}
            className={`flex-1 sm:flex-none px-5 py-3 text-sm font-medium border-b-2 ${
              tab === "no-show"
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500"
            }`}
          >
            No-show ({noShowTickets.length})
          </button>
        </div>
        {tab === "queue" ? (
          <TicketList
            tickets={queueTickets}
            emptyMessage="No patients yet today."
            updateStatus={updateStatus}
            sendFollowUp={sendFollowUp}
            reload={load}
          />
        ) : (
          <TicketList
            tickets={noShowTickets}
            emptyMessage="No no-shows today."
            updateStatus={updateStatus}
            sendFollowUp={sendFollowUp}
            reload={load}
          />
        )}
      </section>
    </main>
  );
}

function ActionButtons({
  ticket,
  updateStatus,
  sendFollowUp,
  reload,
  layout,
}: {
  ticket: Ticket;
  updateStatus: (ticketId: string, status: Ticket["status"]) => void;
  sendFollowUp: (ticketId: string) => void;
  reload: () => void;
  layout: "grid" | "flex";
}) {
  return (
    <div className="space-y-2">
      <div className={layout === "grid" ? "grid grid-cols-3 gap-2" : "flex gap-2"}>
        <button
          onClick={() => updateStatus(ticket.id, "CHECKED_IN")}
          disabled={ticket.status === "CHECKED_IN"}
          className="text-xs sm:text-sm py-2 px-2 rounded bg-green-600 text-white disabled:opacity-40"
        >
          Checked-in
        </button>
        <button
          onClick={() => updateStatus(ticket.id, "COMPLETED")}
          disabled={ticket.status === "COMPLETED"}
          className="text-xs sm:text-sm py-2 px-2 rounded bg-slate-600 text-white disabled:opacity-40"
        >
          Completed
        </button>
        <button
          onClick={() => updateStatus(ticket.id, "NO_SHOW")}
          disabled={ticket.status === "NO_SHOW"}
          className="text-xs sm:text-sm py-2 px-2 rounded bg-red-600 text-white disabled:opacity-40"
        >
          No-show
        </button>
      </div>
      <div className={layout === "grid" ? "grid grid-cols-3 gap-2" : "flex gap-2"}>
        <Link
          href={`/admin/ticket/${ticket.id}/prescription`}
          className={`text-xs sm:text-sm py-2 px-2 rounded text-center font-medium ${
            ticket.prescription ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {ticket.prescription ? "Rx saved" : "Prescription"}
        </Link>
        <BillingButton ticketId={ticket.id} billing={ticket.billing} onSaved={reload} />
        <button
          onClick={() => sendFollowUp(ticket.id)}
          disabled={!ticket.whatsappOptIn}
          title={!ticket.whatsappOptIn ? "Patient did not opt in to WhatsApp updates" : ""}
          className="text-xs sm:text-sm py-2 px-2 rounded bg-slate-100 text-slate-600 disabled:opacity-40"
        >
          Follow-up
        </button>
      </div>
    </div>
  );
}

function TicketList({
  tickets,
  emptyMessage,
  updateStatus,
  sendFollowUp,
  reload,
}: {
  tickets: Ticket[];
  emptyMessage: string;
  updateStatus: (ticketId: string, status: Ticket["status"]) => void;
  sendFollowUp: (ticketId: string) => void;
  reload: () => void;
}) {
  if (tickets.length === 0) {
    return <p className="p-6 text-center text-slate-400 text-sm">{emptyMessage}</p>;
  }

  return (
    <>
      {/* Card list — small screens */}
      <ul className="sm:hidden divide-y divide-slate-100">
        {tickets.map((t) => (
          <li key={t.id} className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-lg font-semibold">#{t.number}</span>{" "}
                <span className="text-slate-700">{t.name}</span>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[t.status]}`}>
                {t.status.replace("_", " ")}
              </span>
            </div>
            <div className="text-sm text-slate-500">
              Age {t.age} &middot; {t.phone}
              {t.location && <> &middot; {t.location}</>}
            </div>
            <ActionButtons
              ticket={t}
              updateStatus={updateStatus}
              sendFollowUp={sendFollowUp}
              reload={reload}
              layout="grid"
            />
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
            <th className="p-3">Status</th>
            <th className="p-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t.id} className="border-t border-slate-100">
              <td className="p-3 font-semibold">{t.number}</td>
              <td className="p-3">
                {t.name}
                {t.location && <span className="text-slate-400 text-xs block">{t.location}</span>}
              </td>
              <td className="p-3">{t.age}</td>
              <td className="p-3">{t.phone}</td>
              <td className="p-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[t.status]}`}>
                  {t.status.replace("_", " ")}
                </span>
              </td>
              <td className="p-3">
                <ActionButtons
                  ticket={t}
                  updateStatus={updateStatus}
                  sendFollowUp={sendFollowUp}
                  reload={reload}
                  layout="flex"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
