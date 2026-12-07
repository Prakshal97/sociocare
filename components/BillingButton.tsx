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
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`text-xs sm:text-sm py-2.5 px-2 rounded-lg font-medium active:scale-95 transition-transform ${
          billing ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
        }`}
      >
        {billing ? `₹${billing.amount}` : "Bill"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-80 bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 space-y-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <p className="font-medium text-slate-800">Record payment</p>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Amount (₹)</label>
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoFocus
              />
            </div>
            <div className="flex gap-2">
              {(["CASH", "UPI"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`flex-1 text-sm py-2 rounded-lg font-medium ${
                    method === m ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={save}
                disabled={saving || !amount}
                className="flex-1 text-sm py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:opacity-60 transition-colors"
              >
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 text-sm py-2.5 rounded-lg bg-slate-100 text-slate-600 font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
