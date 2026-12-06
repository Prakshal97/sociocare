"use client";

import { useEffect, useState } from "react";

type Status = "WAITING" | "CHECKED_IN" | "COMPLETED" | "NO_SHOW";

const STATUS_LABEL: Record<Status, string> = {
  WAITING: "Waiting",
  CHECKED_IN: "You're being served now",
  COMPLETED: "Completed",
  NO_SHOW: "Marked as no-show",
};

const STATUS_COLOR: Record<Status, string> = {
  WAITING: "text-slate-700",
  CHECKED_IN: "text-green-600",
  COMPLETED: "text-slate-500",
  NO_SHOW: "text-red-600",
};

export default function TicketStatus({
  ticketId,
  initialNumber,
  initialStatus,
  initialNowServing,
}: {
  ticketId: string;
  initialNumber: number;
  initialStatus: Status;
  initialNowServing: number;
}) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [nowServing, setNowServing] = useState(initialNowServing);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/ticket/${ticketId}`);
        if (!res.ok) return;
        const data = await res.json();
        setStatus(data.status);
        setNowServing(data.nowServing);
      } catch {
        // transient network error; try again next tick
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [ticketId]);

  const yourTurn = status === "CHECKED_IN";

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center space-y-8">
        <p className="text-xs uppercase tracking-wide text-brand-600 font-medium">SocioCare</p>
        <div>
          <p className="text-slate-500 text-sm mb-1">Your token number</p>
          <p className="text-6xl font-bold text-brand-700">{initialNumber}</p>
        </div>

        <div
          className={`rounded-xl p-5 shadow-sm ${
            yourTurn ? "bg-green-50 border border-green-200" : "bg-white border border-slate-200"
          }`}
        >
          <p className="text-slate-500 text-sm mb-1">Now serving</p>
          <p className="text-3xl font-semibold">
            {nowServing ? `Token No. ${nowServing}` : "—"}
          </p>
          <p className={`mt-2 text-sm font-medium ${STATUS_COLOR[status]}`}>
            {STATUS_LABEL[status]}
          </p>
        </div>

        <p className="text-xs text-slate-400">
          This page updates automatically. Keep it open and stay nearby — you don&apos;t need to
          wait at the window.
        </p>
      </div>
    </main>
  );
}
