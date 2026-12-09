"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type ClinicSummary = {
  id: string;
  slug: string;
  name: string;
  doctorName: string | null;
  isActive: boolean;
  createdAt: string;
  whatsappPhoneNumberId: string | null;
  todayPatients: number;
  totalPatients: number;
  todayRevenue: number;
  lastActivityAt: string | null;
};

type Credentials = { slug: string; name: string; doctorPassword: string; receptionPassword: string };

function formatWhen(iso: string | null): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function PlatformDashboard() {
  const router = useRouter();
  const [clinics, setClinics] = useState<ClinicSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newCredentials, setNewCredentials] = useState<Credentials | null>(null);
  const [regeneratedPassword, setRegeneratedPassword] = useState<{ slug: string; role: string; password: string } | null>(null);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ClinicSummary | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/platform/clinics");
    if (res.status === 401) {
      router.push("/platform/login");
      return;
    }
    if (!res.ok) {
      setError("Failed to load clinics.");
      return;
    }
    const data = await res.json();
    setClinics(data.clinics);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    const res = await fetch("/api/platform/clinics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: slug.trim(), name: name.trim(), doctorName: doctorName.trim() || null }),
    });
    const data = await res.json().catch(() => ({}));
    setCreating(false);
    if (!res.ok) {
      setCreateError(data.error || "Failed to create clinic.");
      return;
    }
    setNewCredentials({
      slug: data.clinic.slug,
      name: data.clinic.name,
      doctorPassword: data.doctorPassword,
      receptionPassword: data.receptionPassword,
    });
    setSlug("");
    setName("");
    setDoctorName("");
    load();
  }

  async function toggleActive(clinic: ClinicSummary) {
    await fetch(`/api/platform/clinics/${clinic.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !clinic.isActive }),
    });
    load();
  }

  const [whatsappDrafts, setWhatsappDrafts] = useState<Record<string, string>>({});
  const [savingWhatsapp, setSavingWhatsapp] = useState<string | null>(null);

  function whatsappDraft(clinic: ClinicSummary): string {
    return clinic.id in whatsappDrafts ? whatsappDrafts[clinic.id] : clinic.whatsappPhoneNumberId || "";
  }

  async function saveWhatsappNumber(clinic: ClinicSummary) {
    setSavingWhatsapp(clinic.id);
    await fetch(`/api/platform/clinics/${clinic.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whatsappPhoneNumberId: whatsappDraft(clinic).trim() || null }),
    });
    setSavingWhatsapp(null);
    load();
  }

  async function regeneratePassword(clinic: ClinicSummary, role: "DOCTOR" | "RECEPTION") {
    const res = await fetch(`/api/platform/clinics/${clinic.id}/regenerate-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setRegeneratedPassword({ slug: clinic.slug, role: data.role, password: data.password });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    const res = await fetch(`/api/platform/clinics/${deleteTarget.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmSlug: deleteConfirmText.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setDeleting(false);
    if (!res.ok) {
      setDeleteError(data.error || "Failed to delete clinic.");
      return;
    }
    setDeleteTarget(null);
    setDeleteConfirmText("");
    load();
  }

  async function logout() {
    await fetch("/api/platform/logout", { method: "POST" });
    router.push("/platform/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Platform admin</h1>
            <p className="text-sm text-slate-500">All clinics on SocioCare, at a glance.</p>
          </div>
          <button onClick={logout} className="text-sm text-slate-500 hover:text-slate-800">
            Sign out
          </button>
        </div>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Add a clinic</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Slug (login URL)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. isha-clinic"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Clinic name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Doctor name (optional)</label>
              <input
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create clinic"}
              </button>
              {createError && <span className="ml-3 text-sm text-red-600">{createError}</span>}
            </div>
          </form>
        </section>

        {newCredentials && (
          <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-start justify-between">
              <h2 className="font-semibold text-amber-900">
                {newCredentials.name} created &mdash; save these passwords now
              </h2>
              <button onClick={() => setNewCredentials(null)} className="text-amber-700 text-sm">
                Dismiss
              </button>
            </div>
            <p className="text-sm text-amber-800">
              Login link:{" "}
              <code className="bg-amber-100 px-1.5 py-0.5 rounded">/admin/login/{newCredentials.slug}</code>
            </p>
            <p className="text-sm text-amber-800">
              Doctor&apos;s Desk password:{" "}
              <code className="bg-amber-100 px-1.5 py-0.5 rounded">{newCredentials.doctorPassword}</code>
            </p>
            <p className="text-sm text-amber-800">
              Receptionist Desk password:{" "}
              <code className="bg-amber-100 px-1.5 py-0.5 rounded">{newCredentials.receptionPassword}</code>
            </p>
            <p className="text-xs text-amber-700">
              These are shown once and never stored in plaintext &mdash; copy them to the clinic now.
            </p>
          </section>
        )}

        {regeneratedPassword && (
          <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-start justify-between">
              <h2 className="font-semibold text-amber-900">
                New {regeneratedPassword.role === "DOCTOR" ? "Doctor's Desk" : "Receptionist Desk"} password for{" "}
                {regeneratedPassword.slug}
              </h2>
              <button onClick={() => setRegeneratedPassword(null)} className="text-amber-700 text-sm">
                Dismiss
              </button>
            </div>
            <p className="text-sm text-amber-800">
              <code className="bg-amber-100 px-1.5 py-0.5 rounded">{regeneratedPassword.password}</code>
            </p>
            <p className="text-xs text-amber-700">Shown once &mdash; share it with the clinic now.</p>
          </section>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                <th className="px-4 py-3">Clinic</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Today</th>
                <th className="px-4 py-3">Total patients</th>
                <th className="px-4 py-3">Today&apos;s revenue</th>
                <th className="px-4 py-3">Last activity</th>
                <th className="px-4 py-3">WhatsApp number</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clinics === null && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              )}
              {clinics?.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                    No clinics yet.
                  </td>
                </tr>
              )}
              {clinics?.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 last:border-0 align-top">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-400">/admin/login/{c.slug}</div>
                    {c.doctorName && <div className="text-xs text-slate-400">{c.doctorName}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        c.isActive ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {c.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-4 py-3">{c.todayPatients}</td>
                  <td className="px-4 py-3">{c.totalPatients}</td>
                  <td className="px-4 py-3">&#8377;{c.todayRevenue.toFixed(0)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatWhen(c.lastActivityAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5 items-center">
                      <input
                        value={whatsappDraft(c)}
                        onChange={(e) => setWhatsappDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                        placeholder="phone_number_id"
                        className="w-32 rounded-md border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-slate-500"
                      />
                      <button
                        onClick={() => saveWhatsappNumber(c)}
                        disabled={savingWhatsapp === c.id}
                        className="text-xs rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {savingWhatsapp === c.id ? "..." : "Save"}
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {c.whatsappPhoneNumberId ? "Own number" : "Using shared default"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => regeneratePassword(c, "DOCTOR")}
                        className="text-xs rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50"
                      >
                        New doctor pwd
                      </button>
                      <button
                        onClick={() => regeneratePassword(c, "RECEPTION")}
                        className="text-xs rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50"
                      >
                        New reception pwd
                      </button>
                      <button
                        onClick={() => toggleActive(c)}
                        className="text-xs rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50"
                      >
                        {c.isActive ? "Deactivate" : "Reactivate"}
                      </button>
                      <button
                        onClick={() => {
                          setDeleteTarget(c);
                          setDeleteConfirmText("");
                          setDeleteError(null);
                        }}
                        className="text-xs rounded-md border border-red-200 text-red-600 px-2 py-1 hover:bg-red-50"
                      >
                        Delete permanently
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-lg p-6 max-w-sm w-full space-y-3">
            <h2 className="font-semibold text-red-700">Permanently delete {deleteTarget.name}?</h2>
            <p className="text-sm text-slate-600">
              This irreversibly deletes every ticket, prescription, billing and log the clinic owns.
              There is no undo. Use &ldquo;Deactivate&rdquo; instead unless you&apos;re certain.
            </p>
            <p className="text-sm text-slate-600">
              Type <code className="bg-slate-100 px-1 py-0.5 rounded">{deleteTarget.slug}</code> to confirm:
            </p>
            <input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            {deleteError && <p className="text-sm text-red-600">{deleteError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setDeleteTarget(null)}
                className="text-sm rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting || deleteConfirmText.trim() !== deleteTarget.slug}
                className="text-sm rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-2 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
