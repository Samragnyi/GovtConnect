"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileWarning,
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
import { useIsTouchHighlighted } from "@/lib/use-touch-highlight";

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
  index,
}: {
  scheme: Scheme;
  matchBadge?: {
    label: string;
    tone: "eligible" | "potential" | "ineligible" | "undetermined";
  };
  view?: "grid" | "list";
  index?: number;
}) {
  const {
    savedIds,
    toggleSave,
    notify,
    language,
    ui,
    translate,
  } = useApp();
  const [copied, setCopied] = useState(false);
  const { isTouched, touchProps } = useIsTouchHighlighted(
    `scheme:${scheme.scheme_id}:${view}`
  );

  const locScheme = useMemo(
    () => localizeScheme(scheme, language),
    [scheme, language]
  );

  const isSaved = savedIds.includes(scheme.scheme_id);
  const cat = CATEGORY_MAP[scheme.category];
  const catLabel =
    language === "en"
      ? cat?.shortTitle || scheme.category
      : localizeOption(
          "categoryShort",
          cat?.slug || scheme.category,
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
        ? translate("notifications.shareLinkCopiedFor", {
            name: locScheme.name,
          })
        : translate("notifications.readyToShareUrl", { url: shareUrl }),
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
    mainBenefit: translate("schemes.mainBenefitWithType", {
      type: benefitInfo.primaryLabel,
    }),
    targetBeneficiaries: ui.schemes.targetBeneficiaries,
    locationCoverage: ui.schemes.locationCoverage,
    coveragePrefix: ui.schemes.coveragePrefix,
    appAvailability: ui.schemes.appAvailability,
    share: ui.schemes.share,
    copied: ui.schemes.copied,
  };

  if (view === "list") {
    return (
      <div
        role="listitem"
        {...touchProps}
        className={`group relative flex items-center gap-2 sm:gap-3 px-3 sm:px-4 min-h-[40px] first:rounded-t-xl last:rounded-b-xl touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:z-10 hover:rounded-lg hover:bg-[#F5F9FF] hover:-translate-y-0.5 hover:scale-[1.008] hover:ring-2 hover:ring-[#1D4ED8]/35 hover:shadow-md hover:shadow-blue-900/10 active:z-10 active:rounded-lg active:bg-[#F5F9FF] active:-translate-y-0.5 active:scale-[1.008] active:ring-2 active:ring-[#1D4ED8]/40 active:shadow-md active:shadow-blue-900/10 ${
          isTouched
            ? "z-10 rounded-lg bg-[#F5F9FF] -translate-y-0.5 scale-[1.01] ring-2 ring-[#1D4ED8]/45 shadow-md shadow-blue-900/15"
            : ""
        }`}
      >
        {typeof index === "number" && (
          <span className="w-5 shrink-0 text-right font-mono text-[11px] text-slate-400 tabular-nums select-none">
            {index}
          </span>
        )}
        <Link
          href={`/schemes/${scheme.slug}`}
          title={locScheme.name}
          className="flex-1 min-w-0 py-2 text-xs sm:text-sm font-semibold text-[#0F2744] group-hover:text-[#1D4ED8] truncate whitespace-nowrap after:absolute after:inset-0 focus-visible:outline-none focus-visible:underline"
        >
          {locScheme.name}
        </Link>
        {matchBadge && (
          <span
            className={`hidden sm:inline-block shrink-0 text-[11px] font-semibold whitespace-nowrap ${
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
        )}
        <span className="hidden sm:inline-block shrink-0 text-[11px] font-medium text-slate-500 whitespace-nowrap">
          {levelLabel}
        </span>
        <span className="hidden md:inline-block shrink-0 text-[11px] text-slate-500 truncate max-w-[140px] whitespace-nowrap">
          {catLabel}
        </span>
        <span className="hidden xl:inline-block shrink-0 text-[11px] text-slate-500 truncate max-w-[120px] whitespace-nowrap">
          {stateLabel}
        </span>
        <button
          type="button"
          onClick={() => toggleSave(scheme.scheme_id)}
          aria-pressed={isSaved}
          aria-label={
            isSaved
              ? translate("schemes.savedSchemeAria", { name: locScheme.name })
              : translate("schemes.saveSchemeAria", { name: locScheme.name })
          }
          className={`relative z-10 h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
            isSaved
              ? "text-white bg-[#0F2744] hover:bg-[#16365D]"
              : "text-slate-400 hover:text-[#1D4ED8] hover:bg-white"
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#1D4ED8] transition-colors"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <article
      {...touchProps}
      className={`flex flex-col justify-between rounded-xl border bg-white p-5 touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-1 hover:scale-[1.01] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-lg hover:shadow-blue-900/10 active:-translate-y-1 active:scale-[1.01] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/30 active:shadow-lg active:shadow-blue-900/10 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/25 ${
        isTouched
          ? "relative z-10 -translate-y-1.5 scale-[1.015] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/35 shadow-lg shadow-blue-900/15"
          : "border-slate-200"
      }`}
    >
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
            aria-label={
              isSaved
                ? translate("schemes.savedSchemeAria", { name: locScheme.name })
                : translate("schemes.saveSchemeAria", { name: locScheme.name })
            }
            className={`min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isSaved
                ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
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
            onClick={handleShare}
            aria-label={translate("schemes.shareSchemeAria", {
              name: locScheme.name,
            })}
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
              aria-label={translate("schemes.sourceLinkAria", {
                name: locScheme.name,
              })}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1D4ED8] whitespace-nowrap"
            >
              <span>{ui.common.sourceLabel}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          )}
          <Link
            href={`/schemes/${scheme.slug}`}
            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
          >
            <span>{ui.common.viewDetails}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
