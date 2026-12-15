"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AddPatientForm from "@/components/AddPatientForm";
import BillingButton from "@/components/BillingButton";
import { reliableFetch } from "@/lib/reliableFetch";
import { redirectIfUnauthorized } from "@/lib/adminFetch";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/ticketStatus";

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
  nowServing: number;
  tickets: Ticket[];
  billingTotals: { total: number; cash: number; upi: number };
};

export default function AdminDashboard() {
  const [data, setData] = useState<TodayData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"queue" | "no-show">("queue");
  const [qrOpen, setQrOpen] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/today", { cache: "no-store" }).catch(() => null);
    if (!res) return; // transient network error; next poll retries
    if (redirectIfUnauthorized(res)) return;
    if (!res.ok) {
      setError("Failed to load today's queue.");
      return;
    }
    setData(await res.json());
    setError(null);
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    // The QR code is static for the whole queue day — fetched once here
    // instead of on every 4-second poll, which used to re-send it every time.
    fetch("/api/admin/today/qr", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setQrDataUrl(d.qrDataUrl);
      })
      .catch(() => {});
  }, []);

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

  async function callNext() {
    const next = data?.tickets
      .filter((t) => t.status === "WAITING")
      .sort((a, b) => a.number - b.number)[0];
    if (!next) return;
    await updateStatus(next.id, "CHECKED_IN");
  }

  if (error) {
    return <main className="p-4 sm:p-6 text-red-600">{error}</main>;
  }
  if (!data) {
    return (
      <main className="min-h-screen p-4 sm:p-6 max-w-5xl mx-auto space-y-6 sm:space-y-8 animate-pulse">
        <div className="h-7 w-40 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-3 gap-2 sm:gap-6">
          <div className="h-20 sm:h-28 bg-slate-200 rounded-2xl" />
          <div className="h-20 sm:h-28 bg-slate-200 rounded-2xl" />
          <div className="h-20 sm:h-28 bg-slate-200 rounded-2xl" />
        </div>
        <div className="h-40 bg-slate-200 rounded-2xl" />
      </main>
    );
  }

  const waitingCount = data.tickets.filter((t) => t.status === "WAITING").length;
  const queueTickets = data.tickets.filter((t) => t.status !== "NO_SHOW");
  const noShowTickets = data.tickets.filter((t) => t.status === "NO_SHOW");

  return (
    <main className="min-h-screen p-4 sm:p-6 max-w-5xl mx-auto flex flex-col gap-6 sm:gap-8">
      <header className="order-1 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold">Today&apos;s queue</h1>
          <p className="text-slate-500 text-sm">{data.date}</p>
        </div>
        <button
          onClick={callNext}
          disabled={waitingCount === 0}
          className="shrink-0 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 disabled:opacity-40 active:scale-95 transition-transform"
        >
          Call next patient
        </button>
      </header>

      <section className="order-2 grid grid-cols-3 gap-2 sm:gap-6">
        <div className="bg-white rounded-2xl shadow-md p-3 sm:p-5 text-center border border-brand-100">
          <p className="text-slate-500 text-xs sm:text-sm mb-1">Now serving</p>
          <p className="text-2xl sm:text-4xl font-bold text-brand-700 leading-tight">
            {data.nowServing ? (
              <>
                <span className="sm:hidden">#{data.nowServing}</span>
                <span className="hidden sm:inline">Token No. {data.nowServing}</span>
              </>
            ) : (
              "—"
            )}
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

      {/* On phones the queue list is what staff check constantly, so it comes right after the
          stats; the QR code and billing summary are glanced at less often and sink lower. On
          larger screens there's room for everything up top, so the original order is kept. */}
      <section className="order-3 sm:order-6 bg-white rounded-2xl shadow-md overflow-hidden border border-brand-100">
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

      <Link
        href="/admin/reports"
        className="order-4 sm:order-3 block bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100 hover:border-brand-300 transition-colors"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="font-medium text-slate-700">Today&apos;s billing</p>
          <span className="text-xs text-brand-600">View full reports &rarr;</span>
        </div>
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
      </Link>

      <section className="order-5 bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100">
        <p className="font-medium mb-3 text-slate-700">Add a walk-in patient</p>
        <AddPatientForm onAdded={load} />
      </section>

      <section className="order-6 sm:order-4 bg-white rounded-2xl shadow-md p-4 sm:p-5 border border-brand-100">
        <button
          onClick={() => setQrOpen((v) => !v)}
          className="sm:hidden w-full flex items-center justify-between font-medium text-slate-700"
        >
          Patient registration QR code
          <span className="text-brand-600 text-lg leading-none">{qrOpen ? "−" : "+"}</span>
        </button>
        <div
          className={`${qrOpen ? "flex" : "hidden"} sm:flex flex-col sm:flex-row items-center gap-4 sm:gap-5 mt-3 sm:mt-0`}
        >
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrDataUrl} alt="Today's queue QR code" className="w-32 h-32 sm:w-40 sm:h-40 shrink-0" />
          ) : (
            <div className="w-32 h-32 sm:w-40 sm:h-40 shrink-0 bg-slate-100 rounded-lg animate-pulse" />
          )}
          <div className="text-sm text-center sm:text-left">
            <p className="font-medium mb-1">Today&apos;s join link</p>
            <p className="text-slate-500 break-all">{data.joinUrl}</p>
            <p className="text-slate-400 mt-2">
              Display this QR code at reception. It refreshes automatically every day.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

function PhoneCell({ ticketId, phone }: { ticketId: string; phone: string }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const isMasked = phone.includes("X");

  async function reveal() {
    const res = await fetch(`/api/admin/ticket/${ticketId}/reveal-phone`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setRevealed(data.phone);
    }
  }

  if (!isMasked || revealed) {
    return <>{revealed || phone}</>;
  }

  return (
    <span>
      {phone}{" "}
      <button onClick={reveal} className="text-brand-700 underline underline-offset-2 text-xs">
        Reveal
      </button>
    </span>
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
  // The current status is shown solid/bold (it's a fact); the other two are
  // muted but still clickable, as a manual correction tool for a misclick —
  // not a second "active" state alongside the real one.
  const statusButtonClass = (isCurrent: boolean, solid: string) =>
    `text-xs sm:text-sm py-2.5 px-2 rounded-lg font-medium active:scale-95 transition-transform ${
      isCurrent ? `${solid} text-white` : "bg-slate-100 text-slate-500 hover:bg-slate-200"
    }`;

  return (
    <div className="space-y-2">
      <div className={layout === "grid" ? "grid grid-cols-3 gap-2" : "flex gap-2"}>
        <button
          onClick={() => updateStatus(ticket.id, "CHECKED_IN")}
          disabled={ticket.status === "CHECKED_IN"}
          className={statusButtonClass(ticket.status === "CHECKED_IN", "bg-green-600")}
        >
          In consultation
        </button>
        <button
          onClick={() => updateStatus(ticket.id, "COMPLETED")}
          disabled={ticket.status === "COMPLETED"}
          className={statusButtonClass(ticket.status === "COMPLETED", "bg-blue-600")}
        >
          Completed
        </button>
        <button
          onClick={() => updateStatus(ticket.id, "NO_SHOW")}
          disabled={ticket.status === "NO_SHOW"}
          className={statusButtonClass(ticket.status === "NO_SHOW", "bg-red-600")}
        >
          No-show
        </button>
      </div>
      <div className={layout === "grid" ? "grid grid-cols-3 gap-2" : "flex gap-2"}>
        <Link
          href={`/admin/ticket/${ticket.id}/prescription`}
          className={`text-xs sm:text-sm py-2.5 px-2 rounded-lg text-center font-medium active:scale-95 transition-transform ${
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
          className="text-xs sm:text-sm py-2.5 px-2 rounded-lg bg-slate-100 text-slate-600 font-medium disabled:opacity-40 active:scale-95 transition-transform"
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
                {STATUS_LABELS[t.status]}
              </span>
            </div>
            <div className="text-sm text-slate-500">
              Age {t.age} &middot; <PhoneCell ticketId={t.id} phone={t.phone} />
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
              <td className="p-3">
                <PhoneCell ticketId={t.id} phone={t.phone} />
              </td>
              <td className="p-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[t.status]}`}>
                  {STATUS_LABELS[t.status]}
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
