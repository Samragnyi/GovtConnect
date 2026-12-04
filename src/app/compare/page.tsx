"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, GitCompareArrows, Plus, X } from "lucide-react";
import type { Scheme } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { VerificationBadge } from "@/components/VerificationBadge";

export default function CompareSchemesPage() {
  const { compareIds, toggleCompare, clearCompare } = useApp();
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([]);
  const [addChoice, setAddChoice] = useState("");

  useEffect(() => {
    fetch("/api/schemes", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { schemes: Scheme[] }) => setAllSchemes(d.schemes || []))
      .catch(() => {});
  }, []);

  const compared = allSchemes.filter((s) => compareIds.includes(s.scheme_id));
  const availableToAdd = allSchemes.filter(
    (s) => !compareIds.includes(s.scheme_id)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
            <GitCompareArrows className="h-7 w-7 text-blue-700" />
            Scheme Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare up to 4 schemes side by side across eligibility rules, financial support, required documents, and verification status.
          </p>
        </div>

        {compared.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 cursor-pointer"
          >
            Clear Comparison
          </button>
        )}
      </div>

      {/* Quick Scheme Picker */}
      <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
        <select
          aria-label="Add scheme to compare"
          value={addChoice}
          onChange={(e) => setAddChoice(e.target.value)}
          className="flex-1 min-w-[240px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="">Select a scheme to add to comparison...</option>
          {availableToAdd.map((s) => (
            <option key={s.scheme_id} value={s.scheme_id}>
              {s.name} ({s.state_coverage})
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!addChoice || compared.length >= 4}
          onClick={() => {
            if (addChoice) {
              toggleCompare(addChoice);
              setAddChoice("");
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Scheme ({compared.length}/4)
        </button>
      </div>

      {compared.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <p className="font-semibold text-[#0F2744]">
            No schemes selected for comparison yet
          </p>
          <p className="text-sm text-slate-600">
            Use the dropdown above or click &ldquo;Compare&rdquo; on any scheme card in the Explorer.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F5F9FF]">
                <th className="p-4 font-bold text-[#0F2744] w-44">Criteria</th>
                {compared.map((s) => (
                  <th key={s.scheme_id} className="p-4 min-w-[230px] align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/schemes/${s.slug}`}
                        className="font-bold text-[#1D4ED8] hover:underline"
                      >
                        {s.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(s.scheme_id)}
                        aria-label={`Remove ${s.name}`}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-semibold text-slate-600">Verification</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4">
                    <VerificationBadge
                      status={s.verification_status}
                      isDemo={s.is_demonstration_data}
                    />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Level & State</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4 text-slate-700">
                    {s.government_level} • {s.state_coverage}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Financial Support</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4 font-medium text-[#0F2744]">
                    {s.financial_assistance}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Age Limits</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4 text-slate-700">
                    {s.min_age ?? "No min"} – {s.max_age ?? "No max"} yrs
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Gender</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4 text-slate-700">
                    {s.gender_requirement}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Income Rules</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4 text-slate-700">
                    {s.income_requirement_text}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Documents</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4 text-slate-700">
                    <ul className="list-disc pl-4 space-y-1 text-xs">
                      {s.required_documents.map((d) => (
                        <li key={d.name}>{d.name}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-600">Official Portal</td>
                {compared.map((s) => (
                  <td key={s.scheme_id} className="p-4">
                    {s.official_url ? (
                      <a
                        href={s.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Visit Portal <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-amber-800">Unavailable / Unverified</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
