"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { reliableFetch } from "@/lib/reliableFetch";

type Medicine = { name: string; dosage: string; frequency: string; duration: string; instructions: string };
type Template = { id: string; name: string; diagnosis: string | null; medicines: Medicine[] };

const emptyMedicine: Medicine = { name: "", dosage: "", frequency: "", duration: "", instructions: "" };

export default function PrescriptionEditor({
  ticketId,
  patientName,
}: {
  ticketId: string;
  patientName: string;
}) {
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([{ ...emptyMedicine }]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`/api/admin/ticket/${ticketId}/prescription`).then((r) => r.json()),
      fetch(`/api/admin/prescription-templates`).then((r) => r.json()),
    ]).then(([p, t]) => {
      if (p.prescription) {
        setDiagnosis(p.prescription.diagnosis || "");
        setNotes(p.prescription.notes || "");
        if (p.prescription.medicines?.length) setMedicines(p.prescription.medicines);
      }
      setTemplates(t.templates || []);
      setLoading(false);
    });
  }, [ticketId]);

  function updateMedicine(i: number, field: keyof Medicine, value: string) {
    setMedicines((list) => list.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  }

  function addMedicine() {
    setMedicines((list) => [...list, { ...emptyMedicine }]);
  }

  function removeMedicine(i: number) {
    setMedicines((list) => list.filter((_, idx) => idx !== i));
  }

  function applyTemplate(id: string) {
    const t = templates.find((tpl) => tpl.id === id);
    if (!t) return;
    setDiagnosis(t.diagnosis || diagnosis);
    setMedicines(t.medicines.length ? t.medicines : medicines);
  }

  async function save() {
    setSaving(true);
    const cleaned = medicines.filter((m) => m.name.trim());
    await reliableFetch(`/api/admin/ticket/${ticketId}/prescription`, {
      method: "PUT",
      body: JSON.stringify({ diagnosis, notes, medicines: cleaned }),
    });
    setSaving(false);
    setSavedAt(new Date().toLocaleTimeString());
  }

  async function saveAsTemplate() {
    const cleaned = medicines.filter((m) => m.name.trim());
    if (!templateName.trim() || cleaned.length === 0) return;
    const res = await fetch("/api/admin/prescription-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: templateName, diagnosis, medicines: cleaned }),
    });
    if (res.ok) {
      const data = await res.json();
      setTemplates((list) => [...list, data.template]);
      setTemplateName("");
    }
  }

  if (loading) return <p className="text-slate-400 text-sm">Loading...</p>;

  return (
    <div className="space-y-5">
      {templates.length > 0 && (
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">
            Load a saved template for a common case
          </label>
          <select
            onChange={(e) => e.target.value && applyTemplate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            defaultValue=""
          >
            <option value="">Choose a template...</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium mb-1 text-slate-500">Diagnosis</label>
        <input
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          placeholder="e.g. Viral fever"
        />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium text-slate-500">Medicines</p>
        {medicines.map((m, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-slate-50 rounded-lg p-3">
            <input
              value={m.name}
              onChange={(e) => updateMedicine(i, "name", e.target.value)}
              placeholder="Medicine name"
              className="col-span-2 sm:col-span-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
            <input
              value={m.dosage}
              onChange={(e) => updateMedicine(i, "dosage", e.target.value)}
              placeholder="Dosage"
              className="rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
            <input
              value={m.frequency}
              onChange={(e) => updateMedicine(i, "frequency", e.target.value)}
              placeholder="Frequency"
              className="rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
            <input
              value={m.duration}
              onChange={(e) => updateMedicine(i, "duration", e.target.value)}
              placeholder="Duration"
              className="rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
            <div className="flex gap-1">
              <input
                value={m.instructions}
                onChange={(e) => updateMedicine(i, "instructions", e.target.value)}
                placeholder="Notes"
                className="flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => removeMedicine(i)}
                className="text-red-500 text-sm px-1"
                aria-label="Remove medicine"
              >
                ×
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={addMedicine}
          className="text-sm text-brand-700 underline underline-offset-2"
        >
          + Add medicine
        </button>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1 text-slate-500">Doctor&apos;s notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 disabled:opacity-60 transition-colors"
          >
            {saving ? "Saving..." : "Save prescription"}
          </button>
          <Link
            href={`/admin/ticket/${ticketId}/prescription/print`}
            target="_blank"
            className="rounded-lg bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2.5"
          >
            Print
          </Link>
        </div>
        {savedAt && <p className="text-xs text-slate-400">Saved at {savedAt}</p>}
      </div>

      <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row gap-2">
        <input
          value={templateName}
          onChange={(e) => setTemplateName(e.target.value)}
          placeholder={`Save as template (e.g. "${patientName}'s case name")`}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={saveAsTemplate}
          className="rounded-lg bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2"
        >
          Save as template
        </button>
      </div>
    </div>
  );
}
