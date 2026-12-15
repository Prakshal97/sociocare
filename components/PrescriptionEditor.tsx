"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { reliableFetch } from "@/lib/reliableFetch";
import { adminFetchJson } from "@/lib/adminFetch";
import { readFileAsDataUrl, compressImage } from "@/lib/clientImage";

type Medicine = { name: string; dosage: string; frequency: string; duration: string; instructions: string };
type Template = { id: string; name: string; diagnosis: string | null; medicines: Medicine[] };
type PrescriptionData = {
  diagnosis: string | null;
  notes: string | null;
  medicines: Medicine[];
  photoDataUrl: string | null;
  followUpDate: string | null;
};

const emptyMedicine: Medicine = { name: "", dosage: "", frequency: "", duration: "", instructions: "" };

export default function PrescriptionEditor({
  ticketId,
  patientName,
}: {
  ticketId: string;
  patientName: string;
}) {
  const [role, setRole] = useState<"RECEPTION" | "DOCTOR" | null>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([{ ...emptyMedicine }]);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [knownMedicines, setKnownMedicines] = useState<string[]>([]);
  const [suggestFor, setSuggestFor] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canEdit = role === "DOCTOR";

  useEffect(() => {
    Promise.all([
      adminFetchJson<{ prescription: PrescriptionData | null }>(`/api/admin/ticket/${ticketId}/prescription`),
      adminFetchJson<{ templates: Template[] }>(`/api/admin/prescription-templates`),
      adminFetchJson<{ role: "RECEPTION" | "DOCTOR" }>(`/api/admin/me`),
      adminFetchJson<{ medicines: string[] }>(`/api/admin/medicines`),
    ]).then(([p, t, me, meds]) => {
      if (!p || !t || !me) return;
      setKnownMedicines(meds?.medicines || []);
      if (p.prescription) {
        setDiagnosis(p.prescription.diagnosis || "");
        setNotes(p.prescription.notes || "");
        if (p.prescription.medicines?.length) setMedicines(p.prescription.medicines);
        setPhotoDataUrl(p.prescription.photoDataUrl || null);
        if (p.prescription.followUpDate) {
          setFollowUpDate(new Date(p.prescription.followUpDate).toISOString().slice(0, 10));
        }
      }
      setTemplates(t.templates || []);
      setRole(me.role);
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

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const rawDataUrl = await readFileAsDataUrl(file);
    const dataUrl = await compressImage(rawDataUrl, 1600, 0.75, "image/jpeg").catch(() => rawDataUrl);
    setPhotoDataUrl(dataUrl);
    // Photo uploads (handwritten/paper prescriptions) are allowed for both
    // roles, so save immediately rather than waiting on the doctor-only save.
    await reliableFetch(`/api/admin/ticket/${ticketId}/prescription`, {
      method: "PUT",
      body: JSON.stringify({ diagnosis, notes, medicines, followUpDate, photoDataUrl: dataUrl }),
    });
    setSavedAt(new Date().toLocaleTimeString());
  }

  async function save() {
    setSaving(true);
    const cleaned = medicines.filter((m) => m.name.trim());
    await reliableFetch(`/api/admin/ticket/${ticketId}/prescription`, {
      method: "PUT",
      body: JSON.stringify({ diagnosis, notes, medicines: cleaned, followUpDate, photoDataUrl }),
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
      {!canEdit && (
        <p className="text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-lg px-3 py-2">
          Receptionist Desk view: you can upload a scanned/paper prescription and print, but writing
          or editing the prescription itself needs the Doctor&apos;s Desk login.
        </p>
      )}

      {canEdit && templates.length > 0 && (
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
          disabled={!canEdit}
          onChange={(e) => setDiagnosis(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50 disabled:text-slate-500"
          placeholder="e.g. Viral fever"
        />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium text-slate-500">Medicines</p>
        {medicines.map((m, i) => {
          const query = m.name.trim().toLowerCase();
          const suggestions =
            query.length > 0
              ? knownMedicines
                  .filter((name) => name.toLowerCase().startsWith(query) && name.toLowerCase() !== query)
                  .slice(0, 6)
              : [];
          return (
          <div key={i} className="bg-slate-50 rounded-lg p-3 space-y-2">
            <div className="flex gap-1">
              <div className="relative flex-1">
                <input
                  value={m.name}
                  disabled={!canEdit}
                  onChange={(e) => updateMedicine(i, "name", e.target.value)}
                  onFocus={() => setSuggestFor(i)}
                  onBlur={() => setTimeout(() => setSuggestFor((cur) => (cur === i ? null : cur)), 150)}
                  placeholder="Medicine name"
                  autoComplete="off"
                  className="w-full rounded border border-slate-300 px-2.5 py-2 text-base sm:text-sm disabled:bg-slate-100"
                />
                {canEdit && suggestFor === i && suggestions.length > 0 && (
                  <ul className="absolute z-10 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
                    {suggestions.map((name) => (
                      <li key={name}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            updateMedicine(i, "name", name);
                            setSuggestFor(null);
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50"
                        >
                          {name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => removeMedicine(i)}
                  className="text-red-500 text-xl px-3 rounded-lg active:scale-95 transition-transform shrink-0"
                  aria-label="Remove medicine"
                >
                  ×
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                value={m.dosage}
                disabled={!canEdit}
                onChange={(e) => updateMedicine(i, "dosage", e.target.value)}
                placeholder="Dosage"
                className="rounded border border-slate-300 px-2 py-2 text-base sm:text-sm disabled:bg-slate-100"
              />
              <input
                value={m.frequency}
                disabled={!canEdit}
                onChange={(e) => updateMedicine(i, "frequency", e.target.value)}
                placeholder="Frequency"
                className="rounded border border-slate-300 px-2 py-2 text-base sm:text-sm disabled:bg-slate-100"
              />
              <input
                value={m.duration}
                disabled={!canEdit}
                onChange={(e) => updateMedicine(i, "duration", e.target.value)}
                placeholder="Duration"
                className="rounded border border-slate-300 px-2 py-2 text-base sm:text-sm disabled:bg-slate-100"
              />
            </div>
            <input
              value={m.instructions}
              disabled={!canEdit}
              onChange={(e) => updateMedicine(i, "instructions", e.target.value)}
              placeholder="Notes"
              className="w-full rounded border border-slate-300 px-2.5 py-2 text-base sm:text-sm disabled:bg-slate-100"
            />
          </div>
          );
        })}
        {canEdit && (
          <button
            type="button"
            onClick={addMedicine}
            className="text-sm text-brand-700 underline underline-offset-2"
          >
            + Add medicine
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">Doctor&apos;s notes</label>
          <textarea
            value={notes}
            disabled={!canEdit}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 text-slate-500">
            Follow-up date (creates a reminder)
          </label>
          <input
            type="date"
            value={followUpDate}
            disabled={!canEdit}
            onChange={(e) => setFollowUpDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1 text-slate-500">
          Scanned / paper prescription photo (optional)
        </label>
        {photoDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoDataUrl} alt="Uploaded prescription" className="max-h-40 rounded-lg border border-slate-200 mb-2" />
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePhotoChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full sm:w-auto rounded-lg border border-dashed border-brand-300 bg-brand-50 text-brand-700 text-sm font-medium px-4 py-2.5 active:scale-95 transition-transform"
        >
          {photoDataUrl ? "Retake / replace photo" : "Take photo or upload"}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between sticky bottom-20 sm:static z-10 -mx-5 sm:mx-0 px-5 sm:px-0 py-3 sm:py-0 bg-white/95 backdrop-blur sm:bg-transparent border-t border-slate-100 sm:border-0 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.08)] sm:shadow-none">
        <div className="flex gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 disabled:opacity-60 transition-colors"
            >
              {saving ? "Saving..." : "Save prescription"}
            </button>
          )}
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

      {canEdit && (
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
      )}
    </div>
  );
}
