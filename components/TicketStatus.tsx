"use client";

import { useEffect, useRef, useState } from "react";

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
  const alertedRef = useRef(initialStatus === "CHECKED_IN");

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
  const peopleAhead =
    status === "WAITING" ? Math.max(initialNumber - nowServing - (nowServing > 0 ? 1 : 0), 0) : 0;

  useEffect(() => {
    document.title = yourTurn
      ? "It's your turn! — SocioCare"
      : status === "WAITING"
        ? `#${initialNumber} waiting — SocioCare`
        : "SocioCare";
  }, [yourTurn, status, initialNumber]);

  useEffect(() => {
    if (yourTurn && !alertedRef.current) {
      alertedRef.current = true;
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    }
  }, [yourTurn]);

  return (
    <main
      className={`min-h-screen flex items-center justify-center p-6 transition-colors duration-500 ${
        yourTurn ? "bg-green-50" : ""
      }`}
    >
      <div className="w-full max-w-sm text-center space-y-8">
        <p className="text-xs uppercase tracking-wide text-brand-600 font-medium flex items-center justify-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-600" />
          </span>
          SocioCare — live
        </p>
        <div>
          <p className="text-slate-500 text-sm mb-1">Your token number</p>
          <p className="text-6xl font-bold text-brand-700">{initialNumber}</p>
          {status === "WAITING" && (
            <p className="text-sm text-slate-500 mt-2">
              {nowServing === 0
                ? "Queue hasn't started yet"
                : peopleAhead === 0
                  ? "You're next!"
                  : `${peopleAhead} patient${peopleAhead === 1 ? "" : "s"} ahead of you`}
            </p>
          )}
        </div>

        <div
          className={`rounded-xl p-5 shadow-sm ${
            yourTurn ? "bg-green-100 border-2 border-green-400" : "bg-white border border-slate-200"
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
