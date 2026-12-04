"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckSquare, FileCheck2, ShieldAlert, Square } from "lucide-react";
import type { Scheme } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

export default function DocumentsAssistantPage() {
  const { user, notify } = useApp();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramScheme = params.get("scheme") || "";

    async function load() {
      try {
        const res = await fetch("/api/schemes", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { schemes: Scheme[] };
          setSchemes(data.schemes);
          setSelectedId(
            paramScheme || data.schemes[0]?.scheme_id || ""
          );
        }
        if (user) {
          const docRes = await fetch("/api/documents", { cache: "no-store" });
          if (docRes.ok) {
            const docData = (await docRes.json()) as {
              progress: Record<string, boolean>;
            };
            setProgress(docData.progress);
          }
        } else {
          try {
            const raw = localStorage.getItem("gc_guest_doc_progress");
            if (raw) setProgress(JSON.parse(raw) as Record<string, boolean>);
          } catch {
            // Ignore
          }
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  const currentScheme = schemes.find((s) => s.scheme_id === selectedId);

  async function toggleDoc(docName: string) {
    if (!currentScheme) return;
    const key = `${currentScheme.scheme_id}::${docName}`;
    const nextVal = !progress[key];

    setProgress((prev) => {
      const updated = { ...prev, [key]: nextVal };
      if (!user) {
        try {
          localStorage.setItem("gc_guest_doc_progress", JSON.stringify(updated));
        } catch {
          // Ignore
        }
      }
      return updated;
    });

    if (user) {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme_id: currentScheme.scheme_id,
          document_name: docName,
          is_ready: nextVal,
        }),
      });
      if (!res.ok) {
        notify("Failed to sync document status.", "error");
      }
    }
  }

  const readyCount =
    currentScheme?.required_documents.filter(
      (d) => progress[`${currentScheme.scheme_id}::${d.name}`]
    ).length || 0;
  const totalDocs = currentScheme?.required_documents.length || 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
          <FileCheck2 className="h-7 w-7 text-blue-700" />
          Document Preparation Assistant
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Prepare required certificates, issuing authorities, and readiness checklists before visiting an official portal or Bangla Sahayata Kendra (BSK).
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Privacy Protection:</strong> GovtConnect never asks you to upload identity scans, Aadhaar numbers, or bank passbooks here. This checklist only tracks whether you have prepared the physical/scanned documents for your official submission.
        </span>
      </div>

      {loading ? (
        <p className="text-sm text-slate-600">Loading document checklists...</p>
      ) : (
        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#0F2744] mb-1.5">
                Select Scheme to Prepare Documents For
              </label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              >
                {schemes.map((s) => (
                  <option key={s.scheme_id} value={s.scheme_id}>
                    {s.name} ({s.state_coverage})
                  </option>
                ))}
              </select>
            </div>

            {currentScheme && (
              <div className="rounded-xl bg-[#F5F9FF] border border-blue-100 px-4 py-2 text-xs">
                Readiness:{" "}
                <strong className="text-[#1D4ED8]">
                  {readyCount} / {totalDocs}
                </strong>{" "}
                documents ready
              </div>
            )}
          </div>

          {currentScheme && (
            <div className="space-y-3">
              {currentScheme.required_documents.map((doc) => {
                const checked = Boolean(
                  progress[`${currentScheme.scheme_id}::${doc.name}`]
                );
                return (
                  <button
                    key={doc.name}
                    type="button"
                    onClick={() => toggleDoc(doc.name)}
                    className={`w-full text-left rounded-xl border p-4 transition flex items-start gap-3 cursor-pointer ${
                      checked
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-slate-200 bg-[#F8FBFF] hover:border-blue-300"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            checked ? "line-through text-emerald-900" : "text-[#0F2744]"
                          }`}
                        >
                          {doc.name}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            doc.mandatory
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {doc.mandatory ? "Mandatory" : "If applicable"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        <strong>Where to obtain:</strong> {doc.issuingAuthority}
                      </p>
                      {doc.notes && (
                        <p className="mt-1 text-xs text-slate-500">{doc.notes}</p>
                      )}
                    </div>
                  </button>
                );
              })}

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/schemes/${currentScheme.slug}`}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  View full step-by-step instructions for {currentScheme.name} →
                </Link>
                <Link
                  href="/services"
                  className="text-xs font-medium text-slate-600 hover:text-blue-700"
                >
                  Need help? Find nearest BSK / CSC centre →
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
