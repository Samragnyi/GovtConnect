"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  GitCompareArrows,
  Info,
  MapPin,
  Share2,
} from "lucide-react";
import type { Scheme } from "@/lib/types";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { useApp } from "@/components/AppProvider";
import {
  deriveBenefitTypes,
  getApplicationAvailability,
  getVerificationDisplay,
} from "@/lib/scheme-search";
import {
  localizeOption,
  localizeScheme,
  localizeStateName,
} from "@/lib/locales/helpers";

function VerificationIcon({
  tone,
}: {
  tone: "verified" | "demo" | "review" | "unverified";
}) {
  if (tone === "verified") {
    return (
      <CheckCircle2
        className="h-3.5 w-3.5 text-emerald-700 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (tone === "unverified") {
    return (
      <AlertTriangle
        className="h-3.5 w-3.5 text-amber-700 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (tone === "review") {
    return (
      <FileWarning
        className="h-3.5 w-3.5 text-orange-700 shrink-0"
        aria-hidden="true"
      />
    );
  }
  return (
    <Info className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
  );
}

export function SchemeCard({
  scheme,
  matchBadge,
  view = "grid",
}: {
  scheme: Scheme;
  matchBadge?: {
    label: string;
    tone: "eligible" | "potential" | "ineligible" | "undetermined";
  };
  view?: "grid" | "list";
}) {
  const { savedIds, compareIds, toggleSave, toggleCompare, notify, language, ui } =
    useApp();
  const [copied, setCopied] = useState(false);
  const pick = (en: string, hiText: string, bnText: string) =>
    language === "hi" ? hiText : language === "bn" ? bnText : en;

  const locScheme = useMemo(
    () => localizeScheme(scheme, language),
    [scheme, language]
  );

  const isSaved = savedIds.includes(scheme.scheme_id);
  const isCompared = compareIds.includes(scheme.scheme_id);
  const cat = CATEGORY_MAP[scheme.category];
  const catLabel = localizeOption(
    "categoryShort",
    cat?.shortTitle || scheme.category,
    language
  );
  const levelLabel = localizeOption(
    "governmentLevel",
    scheme.government_level,
    language
  );
  const stateLabel = localizeStateName(scheme.state_coverage, language);
  const benefitInfo = deriveBenefitTypes(scheme, language);
  const verification = getVerificationDisplay(scheme, language);
  const availability = getApplicationAvailability(scheme, language);

  async function handleShare() {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/schemes/${scheme.slug}`
        : `/schemes/${scheme.slug}`;

    const isCoarsePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;

    if (
      isCoarsePointer &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: locScheme.name,
          text: `${locScheme.name} — ${locScheme.financial_assistance}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }

    let copiedOk = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(shareUrl);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk && typeof document !== "undefined") {
      try {
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copiedOk = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copiedOk = false;
      }
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    notify(
      copiedOk
        ? pick(
            `Share link copied for ${locScheme.name}.`,
            `${locScheme.name} का लिंक कॉपी हो गया।`,
            `${locScheme.name}-এর লিংক কপি হয়েছে।`
          )
        : pick(
            `Ready to share: ${shareUrl}`,
            `साझा करने के लिए तैयार: ${shareUrl}`,
            `শেয়ার করার জন্য প্রস্তুত: ${shareUrl}`
          ),
      "success"
    );
  }

  const availabilityToneClass =
    availability.tone === "verified_open"
      ? "text-emerald-800"
      : availability.tone === "closed"
      ? "text-slate-600"
      : availability.tone === "upcoming"
      ? "text-[#1D4ED8]"
      : "text-amber-800";

  const labels = {
    mainBenefit: pick(
      `Main Benefit (${benefitInfo.primaryLabel})`,
      `मुख्य लाभ (${benefitInfo.primaryLabel})`,
      `মূল সুবিধা (${benefitInfo.primaryLabel})`
    ),
    targetBeneficiaries: ui.schemeDetail.targetBeneficiaries,
    locationCoverage: pick("Location Coverage", "क्षेत्रीय कवरेज", "এলাকাভিত্তিক পরিধি"),
    coveragePrefix: pick("Coverage:", "क्षेत्र:", "পরিধি:"),
    appAvailability: pick("Application Availability", "आवेदन उपलब्धता", "আবেদনের প্রাপ্যতা"),
    added: pick("Added", "शामिल", "যুক্ত হয়েছে"),
    share: pick("Share", "साझा करें", "শেয়ার করুন"),
    copied: pick("Copied", "कॉपी हुआ", "কপি হয়েছে"),
  };

  if (view === "list") {
    return (
      <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          {/* Main Column */}
          <div className="flex-1 min-w-0 space-y-2.5">
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span className="font-semibold text-[#0F2744]">{levelLabel}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{catLabel}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <VerificationIcon tone={verification.tone} />
                <span>{verification.label}</span>
              </span>
              {scheme.last_verified_date && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {ui.common.reviewed} {scheme.last_verified_date}
                  </span>
                </>
              )}
              {matchBadge && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span
                    className={`font-semibold ${
                      matchBadge.tone === "eligible"
                        ? "text-emerald-700"
                        : matchBadge.tone === "potential"
                        ? "text-amber-700"
                        : matchBadge.tone === "undetermined"
                        ? "text-slate-600"
                        : "text-red-700"
                    }`}
                  >
                    {matchBadge.label}
                  </span>
                </>
              )}
            </div>

            <div>
              <Link
                href={`/schemes/${scheme.slug}`}
                className="font-display text-lg font-bold text-[#0F2744] hover:text-[#1D4ED8] leading-snug block"
              >
                {locScheme.name}
              </Link>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{locScheme.department}</span>
              </p>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
              {locScheme.description}
            </p>

            {/* Structured Fact Row */}
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <dt className="text-slate-500 font-medium">{labels.mainBenefit}</dt>
                <dd className="mt-0.5 font-semibold text-[#0F2744]">
                  {locScheme.financial_assistance}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">
                  {labels.targetBeneficiaries}
                </dt>
                <dd className="mt-0.5 text-slate-700">
                  {locScheme.target_beneficiaries.join(", ")}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">{labels.locationCoverage}</dt>
                <dd className="mt-0.5 text-slate-700">
                  {stateLabel} · {locScheme.district_coverage}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Availability & Actions Column */}
          <div className="lg:w-64 shrink-0 flex flex-col justify-between gap-4 lg:border-l lg:border-slate-100 lg:pl-5 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <div className="space-y-1 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {labels.appAvailability}
              </p>
              <p className={`font-semibold ${availabilityToneClass}`}>
                {availability.label}
              </p>
              <p className="text-[11px] text-slate-600 leading-snug">
                {availability.detail}
              </p>
            </div>

            <div className="space-y-2">
              <Link
                href={`/schemes/${scheme.slug}`}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
              >
                <span>{ui.common.viewDetails}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleSave(scheme.scheme_id)}
                  aria-pressed={isSaved}
                  className={`min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isSaved
                      ? "border-blue-200 bg-[#F5F9FF] text-[#1D4ED8]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{isSaved ? ui.common.saved : ui.common.save}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleCompare(scheme.scheme_id)}
                  aria-pressed={isCompared}
                  className={`min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isCompared
                      ? "border-blue-200 bg-[#F5F9FF] text-[#1D4ED8]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <GitCompareArrows className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isCompared ? labels.added : ui.common.compare}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={`${labels.share} ${locScheme.name}`}
                  className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{copied ? labels.copied : labels.share}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300">
      <div className="space-y-3">
        {/* Quiet 1-line Unboxed Metadata Header (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-semibold text-[#0F2744]">{levelLabel}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="truncate">{catLabel}</span>
          </div>

          <span className="inline-flex items-center gap-1 font-medium shrink-0">
            <VerificationIcon tone={verification.tone} />
            <span>{verification.label}</span>
          </span>
        </div>

        {matchBadge && (
          <p
            className={`text-xs font-semibold ${
              matchBadge.tone === "eligible"
                ? "text-emerald-700"
                : matchBadge.tone === "potential"
                ? "text-amber-700"
                : matchBadge.tone === "undetermined"
                ? "text-slate-600"
                : "text-red-700"
            }`}
          >
            {matchBadge.label}
          </p>
        )}

        {/* Scheme Title & Department */}
        <div>
          <Link
            href={`/schemes/${scheme.slug}`}
            className="font-display text-base sm:text-lg font-bold text-[#0F2744] hover:text-[#1D4ED8] leading-snug block"
          >
            {locScheme.name}
          </Link>
          <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
            <Building2
              className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="line-clamp-2">{locScheme.department}</span>
          </p>
        </div>

        {/* Short Description */}
        <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {locScheme.description}
        </p>

        {/* Key Structured Facts separated by subtle hairline */}
        <dl className="pt-3 border-t border-slate-100 space-y-2 text-xs">
          <div>
            <dt className="text-slate-500 font-medium">{labels.mainBenefit}</dt>
            <dd className="mt-0.5 font-semibold text-[#0F2744] line-clamp-2">
              {locScheme.financial_assistance}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">{labels.targetBeneficiaries}</dt>
            <dd className="mt-0.5 text-slate-700 line-clamp-2">
              {locScheme.target_beneficiaries.join(", ")}
            </dd>
          </div>
          <div className="flex items-start gap-1.5 text-slate-700">
            <MapPin
              className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              <strong className="text-[#0F2744]">{labels.coveragePrefix}</strong>{" "}
              {stateLabel} ({locScheme.district_coverage})
            </span>
          </div>
        </dl>

        {/* Honest Application Availability + Verification Date */}
        <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {labels.appAvailability}
            </span>
            {scheme.last_verified_date && (
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {ui.common.reviewed} {scheme.last_verified_date}
              </span>
            )}
          </div>
          <p className={`font-semibold ${availabilityToneClass}`}>
            {availability.label}
          </p>
          <p className="text-[11px] text-slate-600 line-clamp-1">
            {availability.detail}
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleSave(scheme.scheme_id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? `${ui.common.saved} ${locScheme.name}` : `${ui.common.save} ${locScheme.name}`}
            className={`min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isSaved
                ? "border-blue-200 bg-[#F5F9FF] text-[#1D4ED8]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{isSaved ? ui.common.saved : ui.common.save}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(scheme.scheme_id)}
            aria-pressed={isCompared}
            aria-label={`${ui.common.compare} ${locScheme.name}`}
            className={`min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isCompared
                ? "border-blue-200 bg-[#F5F9FF] text-[#1D4ED8]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isCompared ? ui.common.inCompare : ui.common.compare}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={`${labels.share} ${locScheme.name}`}
            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{copied ? labels.copied : labels.share}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {scheme.official_url && (
            <a
              href={scheme.official_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${ui.common.sourceLabel}: ${locScheme.name}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1D4ED8] whitespace-nowrap"
            >
              <span>{ui.common.sourceLabel}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          )}
          <Link
            href={`/schemes/${scheme.slug}`}
            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
          >
            <span>{ui.common.viewDetails}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
