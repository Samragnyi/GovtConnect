"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
import type { ApplicationStage, Scheme, SchemeApplication } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

const STAGE_OPTIONS: Array<{ value: ApplicationStage; label: string }> = [
  { value: "drafting", label: "Drafting / Planning" },
  { value: "documents_ready", label: "Documents Ready" },
  { value: "submitted", label: "Submitted on Official Portal" },
  { value: "under_verification", label: "Under Department Verification" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected / Follow-up" },
];

export default function ApplicationsPage() {
  const { user, authLoading, notify } = useApp();
  const [applications, setApplications] = useState<SchemeApplication[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [selectedScheme, setSelectedScheme] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    try {
      const [sRes, aRes] = await Promise.all([
        fetch("/api/schemes", { cache: "no-store" }),
        user ? fetch("/api/applications", { cache: "no-store" }) : Promise.resolve(null),
      ]);
      if (sRes.ok) {
        const sData = (await sRes.json()) as { schemes: Scheme[] };
        setSchemes(sData.schemes);
        if (sData.schemes.length > 0 && !selectedScheme) {
          setSelectedScheme(sData.schemes[0].scheme_id);
        }
      }
      if (aRes && aRes.ok) {
        const aData = (await aRes.json()) as {
          applications: SchemeApplication[];
        };
        setApplications(aData.applications);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authLoading) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-600">
        Loading application tracker...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Application Tracking
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to log the schemes you are applying for, record official portal reference notes, and track verification stages.
          </p>
          <Link
            href="/auth/login"
            className="inline-block rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Sign In to Track Applications
          </Link>
        </div>
      </div>
    );
  }

  async function addTracker() {
    if (!selectedScheme) return;
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheme_id: selectedScheme,
        stage: "drafting",
        next_action: "Prepare required documents",
      }),
    });
    if (res.ok) {
      notify("Scheme added to tracker.", "success");
      await loadAll();
    }
  }

  async function updateApp(
    app: SchemeApplication,
    patch: Partial<SchemeApplication>
  ) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheme_id: app.scheme_id,
        stage: patch.stage ?? app.stage,
        reference_note: patch.reference_note ?? app.reference_note,
        applied_date: patch.applied_date ?? app.applied_date,
        next_action: patch.next_action ?? app.next_action,
      }),
    });
    if (res.ok) {
      notify("Application status updated.", "success");
      await loadAll();
    }
  }

  async function removeApp(schemeId: string) {
    const res = await fetch(
      `/api/applications?scheme_id=${encodeURIComponent(schemeId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      notify("Removed from tracker.", "info");
      await loadAll();
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
          <ClipboardCheck className="h-7 w-7 text-blue-700" />
          Personal Application Tracker
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep track of your official portal submissions, readiness stages, and next actions in one place. (Do not store passwords or bank PINs in notes.)
        </p>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
        <select
          aria-label="Choose scheme to track"
          value={selectedScheme}
          onChange={(e) => setSelectedScheme(e.target.value)}
          className="flex-1 min-w-[240px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          {schemes.map((s) => (
            <option key={s.scheme_id} value={s.scheme_id}>
              {s.name} ({s.state_coverage})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addTracker}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Track Scheme
        </button>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
          No applications tracked yet. Select a scheme above to start tracking.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/schemes/${app.scheme?.slug || app.scheme_id}`}
                    className="text-lg font-bold text-[#0F2744] hover:text-blue-700"
                  >
                    {app.scheme?.name || app.scheme_id}
                  </Link>
                  <p className="text-xs font-mono text-slate-500">
                    {app.scheme_id} • Updated{" "}
                    {new Date(app.updated_at).toLocaleDateString()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeApp(app.scheme_id)}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Current Stage
                  </label>
                  <select
                    value={app.stage}
                    onChange={(e) =>
                      updateApp(app, {
                        stage: e.target.value as ApplicationStage,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {STAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Submission Date (optional)
                  </label>
                  <input
                    type="date"
                    defaultValue={app.applied_date || ""}
                    onBlur={(e) =>
                      updateApp(app, { applied_date: e.target.value || null })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Reference / Acknowledgement Note
                  </label>
                  <input
                    type="text"
                    defaultValue={app.reference_note}
                    onBlur={(e) =>
                      updateApp(app, { reference_note: e.target.value })
                    }
                    placeholder="e.g., Portal ref # or BSK slip"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Next Action
                </label>
                <input
                  type="text"
                  defaultValue={app.next_action}
                  onBlur={(e) => updateApp(app, { next_action: e.target.value })}
                  placeholder="Next step to complete..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
