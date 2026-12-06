"use client";

import { useState } from "react";
import { reliableFetch } from "@/lib/reliableFetch";

type Billing = { amount: number; method: "CASH" | "UPI" } | null;

export default function BillingButton({
  ticketId,
  billing,
  onSaved,
}: {
  ticketId: string;
  billing: Billing;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(billing ? String(billing.amount) : "");
  const [method, setMethod] = useState<"CASH" | "UPI">(billing?.method || "CASH");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    await reliableFetch(`/api/admin/ticket/${ticketId}/billing`, {
      method: "PUT",
      body: JSON.stringify({ amount, method }),
    });
    setSaving(false);
    setOpen(false);
    onSaved();
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`text-xs sm:text-sm py-2 px-2 rounded font-medium ${
          billing ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
        }`}
      >
        {billing ? `₹${billing.amount}` : "Bill"}
      </button>
      {open && (
        <div className="absolute z-10 right-0 mt-1 w-56 bg-white rounded-lg shadow-lg border border-slate-200 p-3 space-y-2">
          <label className="block text-xs font-medium text-slate-500">Amount (₹)</label>
          <input
            type="number"
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            autoFocus
          />
          <div className="flex gap-2">
            {(["CASH", "UPI"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`flex-1 text-xs py-1.5 rounded ${
                  method === m ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving || !amount}
              className="flex-1 text-xs py-1.5 rounded bg-brand-600 text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 text-xs py-1.5 rounded bg-slate-100 text-slate-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
