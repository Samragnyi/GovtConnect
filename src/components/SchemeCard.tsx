"use client";

import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  GitCompareArrows,
  MapPin,
  ArrowRight,
} from "lucide-react";
import type { Scheme } from "@/lib/types";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { useApp } from "@/components/AppProvider";
import {
  LevelBadge,
  SchemeStatusBadge,
  VerificationBadge,
} from "@/components/VerificationBadge";

export function SchemeCard({
  scheme,
  matchBadge,
}: {
  scheme: Scheme;
  matchBadge?: { label: string; tone: "eligible" | "potential" | "ineligible" };
}) {
  const { savedIds, compareIds, toggleSave, toggleCompare } = useApp();
  const isSaved = savedIds.includes(scheme.scheme_id);
  const isCompared = compareIds.includes(scheme.scheme_id);
  const cat = CATEGORY_MAP[scheme.category];

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <LevelBadge level={scheme.government_level} />
          <VerificationBadge
            status={scheme.verification_status}
            isDemo={scheme.is_demonstration_data}
          />
          <SchemeStatusBadge status={scheme.status} />
          {matchBadge && (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                matchBadge.tone === "eligible"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : matchBadge.tone === "potential"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              {matchBadge.label}
            </span>
          )}
        </div>

        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              href={`/schemes/${scheme.slug}`}
              className="text-lg font-semibold text-[#0F2744] hover:text-blue-700 leading-snug block"
            >
              {scheme.name}
            </Link>
            <p className="mt-1 text-xs font-mono text-slate-500">
              ID: {scheme.scheme_id} • {cat?.shortTitle || scheme.category}
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-3 leading-relaxed">
          {scheme.description}
        </p>

        <div className="mt-4 space-y-2 rounded-lg bg-[#F5F9FF] p-3 border border-blue-100/80 text-xs">
          <div className="flex items-start gap-2 text-slate-700">
            <MapPin className="h-3.5 w-3.5 text-blue-700 shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#0F2744]">Coverage:</strong>{" "}
              {scheme.state_coverage} ({scheme.district_coverage})
            </span>
          </div>
          <div className="text-slate-700">
            <strong className="text-[#0F2744]">Assistance:</strong>{" "}
            {scheme.financial_assistance}
          </div>
          <div className="text-slate-700">
            <strong className="text-[#0F2744]">Target Group:</strong>{" "}
            {scheme.target_beneficiaries.join(", ")}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleSave(scheme.scheme_id)}
            aria-label={isSaved ? "Remove from saved schemes" : "Save scheme"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
              isSaved
                ? "bg-blue-50 text-blue-800 border-blue-200"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            {isSaved ? "Saved" : "Save"}
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(scheme.scheme_id)}
            aria-label={isCompared ? "Remove from comparison" : "Compare scheme"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
              isCompared
                ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            {isCompared ? "In Compare" : "Compare"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {scheme.official_url && (
            <a
              href={scheme.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700"
            >
              Official Site
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <Link
            href={`/schemes/${scheme.slug}`}
            className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition"
          >
            Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
