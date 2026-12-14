"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  GitCompareArrows,
  HelpCircle,
  Info,
  Landmark,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Scheme, VerificationLog, ServiceCenter } from "@/lib/types";
import type { SchemeSupplementalDetails } from "@/lib/scheme-details";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import {
  getApplicationAvailability,
  getVerificationDisplay,
} from "@/lib/scheme-search";
import { getAssistedGuidance } from "@/lib/citizen-assistance";
import { getRelatedSchemes } from "@/lib/scheme-details";
import { SchemeDetailActions } from "@/components/SchemeDetailActions";
import { useApp } from "@/components/AppProvider";
import {
  localizeDistrictName,
  localizeOption,
  localizeScheme,
  localizeSchemeSupplemental,
  localizeStateName,
} from "@/lib/locales/helpers";

function VerificationStatusIcon({
  tone,
}: {
  tone: "verified" | "demo" | "review" | "unverified";
}) {
  if (tone === "verified") {
    return (
      <CheckCircle2
        className="h-4 w-4 text-emerald-700 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (tone === "unverified") {
    return (
      <AlertTriangle
        className="h-4 w-4 text-amber-700 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (tone === "review") {
    return (
      <ShieldAlert
        className="h-4 w-4 text-orange-700 shrink-0"
        aria-hidden="true"
      />
    );
  }
  return <Info className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />;
}

interface SchemeDetailClientProps {
  initialScheme: Scheme;
  allSchemes: Scheme[];
  verificationLogs: VerificationLog[];
  allCenters: ServiceCenter[];
  initialDetails: SchemeSupplementalDetails;
}

export function SchemeDetailClient({
  initialScheme,
  allSchemes,
  verificationLogs,
  allCenters,
  initialDetails,
}: SchemeDetailClientProps) {
  const { language, ui } = useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const scheme = useMemo(
    () => localizeScheme(initialScheme, language),
    [initialScheme, language]
  );

  const relatedSchemes = useMemo(
    () =>
      getRelatedSchemes(scheme, allSchemes, 3).map((s) =>
        localizeScheme(s, language)
      ),
    [scheme, allSchemes, language]
  );

  const latestLog = verificationLogs[0] || null;

  const assistedGuidance = useMemo(
    () => getAssistedGuidance(scheme, allCenters, undefined, undefined, language),
    [scheme, allCenters, language]
  );

  const cat = CATEGORY_MAP[scheme.category];
  const catTitle = localizeOption("categoryTitle", cat?.slug || scheme.category, language);
  const catShortTitle = localizeOption("categoryShort", cat?.slug || scheme.category, language);

  const verification = getVerificationDisplay(scheme, language);
  const availability = getApplicationAvailability(scheme, language);
  const details = useMemo(
    () => localizeSchemeSupplemental(scheme, initialDetails, language),
    [scheme, initialDetails, language]
  );

  const schemeStatusLabel: Record<typeof scheme.status, string> = {
    active: pick("Active Scheme Record", "सक्रिय योजना रिकॉर्ड", "সক্রিয় প্রকল্প নথি"),
    upcoming: pick("Upcoming Window", "आगामी विंडो", "আসন্ন আবেদন সময়সীমা"),
    closed: pick("Closed / Discontinued", "बंद / समाप्त", "বন্ধ / সমাপ্ত"),
    under_review: pick(
      "Under Verification Review",
      "सत्यापन समीक्षाधीन",
      "যাচাইকরণ পর্যালোচনাধীন"
    ),
  };

  const schemeStatusTextClass: Record<typeof scheme.status, string> = {
    active: "text-emerald-800",
    upcoming: "text-[#1D4ED8]",
    closed: "text-slate-700",
    under_review: "text-amber-800",
  };

  const dispStateCoverage = localizeStateName(scheme.state_coverage, language);
  const dispDistrictCoverage =
    scheme.district_coverage === "All Districts"
      ? pick("All Districts", "सभी जिले", "সকল জেলা")
      : localizeDistrictName(scheme.district_coverage, language);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Breadcrumb & Source Context Trail */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/schemes" className="hover:text-[#1D4ED8] font-medium">
            {ui.schemes.backToCatalog}
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link
            href={`/schemes?category=${encodeURIComponent(scheme.category)}`}
            className="hover:text-[#1D4ED8] font-medium"
          >
            {catShortTitle}
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="text-[#0F2744] font-semibold truncate max-w-[260px] sm:max-w-md">
            {scheme.name}
          </span>
        </div>

        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {pick("Ref ID", "संदर्भ आईडी", "রেফারেন্স আইডি")}: {scheme.scheme_id}
        </span>
      </nav>

      {/* SCHEME HEADER */}
      <header className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {/* Quiet Unboxed Metadata Line (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-[#0F2744]">
              {language === "en"
                ? `${scheme.government_level} ${ui.common.govtSuffix}`
                : localizeOption("governmentLevel", scheme.government_level, language)}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>{catTitle}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {dispStateCoverage} ({dispDistrictCoverage})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F2744]">
              <VerificationStatusIcon tone={verification.tone} />
              <span>{verification.label}</span>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono text-[11px] text-slate-600 tabular-nums">
              {ui.schemes.lastVerified}:{" "}
              {scheme.last_verified_date ||
                pick("Pending verification", "सत्यापन लंबित", "যাচাই অপেক্ষমাণ")}
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 min-w-0 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744] leading-tight text-balance">
              {scheme.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600">
              <p className="inline-flex items-center gap-1.5">
                <Landmark
                  className="h-4 w-4 text-[#1D4ED8] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-[#0F2744]">
                    {pick("Department:", "विभाग:", "দপ্তর:")}
                  </strong>{" "}
                  {scheme.department}
                </span>
              </p>

              <p className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-4 w-4 text-[#1D4ED8] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-[#0F2744]">
                    {pick("Information Source:", "सूचना स्रोत:", "তথ্যের উৎস:")}
                  </strong>{" "}
                  {scheme.official_source}
                </span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-4xl">
              {scheme.description}
            </p>
          </div>

          {/* Primary Application CTA in Header for Zero-Latency Access */}
          <div className="lg:w-72 shrink-0 flex flex-col gap-2.5 pt-1">
            {scheme.official_url ? (
              <a
                href={scheme.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
              >
                <span>
                  {pick(
                    "Visit Official Application Portal",
                    "आधिकारिक आवेदन पोर्टल खोलें",
                    "সরকারি আবেদন পোর্টাল খুলুন"
                  )}
                </span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href="/services"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                <span>
                  {pick(
                    "Find Local Facilitation Office",
                    "नजदीकी सुविधा केंद्र खोजें",
                    "নিকটবর্তী সহায়তা কেন্দ্র খুঁজুন"
                  )}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            )}

            <Link
              href={`/eligibility?category=${encodeURIComponent(scheme.category)}`}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-[#F5F9FF] px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{ui.schemes.checkMyEligibility}</span>
            </Link>
          </div>
        </div>

        {scheme.verification_status === "unverified" && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
            <AlertTriangle
              className="h-5 w-5 shrink-0 text-amber-700 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <strong>
                {pick(
                  "Unverified Record Notice:",
                  "असत्यापित रिकॉर्ड सूचना:",
                  "অযাচাইকৃত তথ্যের বিজ্ঞপ্তি:"
                )}
              </strong>{" "}
              {pick(
                "Benefit amounts, dates, and portal links for this entry have not yet been verified against an active official circular. Confirm directly with your nearest Municipal, Block, or District office before applying.",
                "इस प्रविष्टि के लिए लाभ राशि, तिथियां और पोर्टल लिंक अभी किसी सक्रिय आधिकारिक परिपत्र के साथ पूर्णतः सत्यापित नहीं हैं। आवेदन करने से पहले सीधे संबंधित प्रखंड, नगरपालिका या जिला कार्यालय से पुष्टि करें।",
                "এই নথির সুবিধার পরিমাণ, তারিখ এবং পোর্টাল লিংক এখনো সক্রিয় সরকারি বিজ্ঞপ্তির সাথে সম্পূর্ণরূপে যাচাই করা হয়নি। আবেদন করার আগে সরাসরি আপনার নিকটবর্তী পৌরসভা, ব্লক বা জেলা দপ্তরে নিশ্চিত করুন।"
              )}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100">
          <SchemeDetailActions
            schemeId={scheme.scheme_id}
            schemeName={scheme.name}
            schemeSlug={scheme.slug}
          />
        </div>
      </header>

      {/* SOURCE ATTRIBUTION GROUP 1: INFORMATION FROM OFFICIAL SOURCES */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {pick(
                "Part 1 · Information from Official Sources",
                "भाग 1 · आधिकारिक स्रोतों से जानकारी",
                "অংশ ১ · সরকারি উৎস থেকে প্রাপ্ত তথ্য"
              )}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {pick(
                `Structured from ${scheme.official_source}. Confirm final terms on the linked government portal.`,
                `${scheme.official_source} के परिपत्रों से संकलित। सरकारी पोर्टल पर अंतिम नियमों की पुष्टि करें।`,
                `${scheme.official_source} থেকে সংকলিত। যুক্ত সরকারি পোর্টালে চূড়ান্ত শর্তাবলি নিশ্চিত করুন।`
              )}
            </p>
          </div>
          {scheme.official_url && (
            <a
              href={scheme.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              <span>
                {pick(
                  "Official Source Portal",
                  "आधिकारिक स्रोत पोर्टल",
                  "সরকারি উৎস পোর্টাল"
                )}
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* MAIN BENEFIT SECTION + IMPORTANT DATES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Benefit Section */}
          <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2744]">
              {ui.schemes.benefitSummaryHeading}
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs sm:text-sm">
              <div>
                <dt className="text-slate-500 font-medium">
                  {pick("Financial Assistance", "वित्तीय सहायता", "আর্থিক সহায়তা")}
                </dt>
                <dd className="mt-1 font-semibold text-[#0F2744] leading-snug">
                  {scheme.financial_assistance}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">
                  {ui.schemes.benefitFrequencyLabel}
                </dt>
                <dd className="mt-1 font-semibold text-[#0F2744]">
                  {localizeOption("benefitFrequencyType", details.benefitFrequency.type, language)}
                </dd>
                <p className="mt-0.5 text-xs text-slate-600">
                  {details.benefitFrequency.summary}
                </p>
              </div>
            </dl>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                {pick("What the Scheme Offers", "योजना के मुख्य लाभ", "প্রকল্পের মূল সুবিধা")}
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                {scheme.benefits.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <p className="text-xs font-semibold text-slate-500">
                {ui.schemes.targetBeneficiaries}
              </p>
              <p className="text-sm font-medium text-[#0F2744]">
                {scheme.target_beneficiaries.join(" · ")}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                {ui.schemes.importantLimitationsHeading}
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700">
                {details.importantLimitations.map((lim, idx) => (
                  <li key={idx}>{lim}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Important Dates & Official Application Portal Card */}
          <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2744]">
              {pick("Important Dates & Status", "महत्वपूर्ण तिथियां व स्थिति", "গুরুত্বপূর্ণ তারিখ ও অবস্থা")}
            </h2>

            <dl className="space-y-3.5 text-xs sm:text-sm pt-2 border-t border-slate-100">
              <div className="flex items-start gap-2.5">
                <Clock
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-slate-500 font-medium">
                    {pick("Current Scheme Status", "वर्तमान योजना स्थिति", "বর্তমান প্রকল্প অবস্থা")}
                  </dt>
                  <dd
                    className={`mt-0.5 font-semibold ${schemeStatusTextClass[scheme.status]}`}
                  >
                    {schemeStatusLabel[scheme.status]} — {availability.label}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                <Calendar
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-slate-500 font-medium">
                    {ui.schemes.openingDate}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#0F2744] tabular-nums">
                    {scheme.opening_date}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                <Calendar
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-slate-500 font-medium">
                    {ui.schemes.deadline}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#0F2744] tabular-nums">
                    {scheme.deadline}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                <RefreshCw
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-slate-500 font-medium">
                    {ui.schemes.renewalHeading}
                  </dt>
                  <dd className="mt-0.5 text-slate-700 leading-relaxed tabular-nums">
                    {details.renewalDeadline}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                <MapPin
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-slate-500 font-medium">
                    {ui.schemes.coverage}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#0F2744]">
                    {dispStateCoverage} · {dispDistrictCoverage}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              {scheme.official_url ? (
                <>
                  <a
                    href={scheme.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                  >
                    <span>
                      {pick(
                        "Visit Official Application Portal",
                        "आधिकारिक आवेदन पोर्टल खोलें",
                        "সরকারি আবেদন পোর্টাল খুলুন"
                      )}
                    </span>
                    <ExternalLink
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {pick(
                      `Opens official external domain (${scheme.official_url}) in a new tab. GovtConnect never charges application fees or asks for OTPs.`,
                      `आधिकारिक बाहरी डोमेन (${scheme.official_url}) नए टैब में खोलता है। GovtConnect कभी आवेदन शुल्क या ओटीपी नहीं मांगता।`,
                      `নতুন ট্যাবে সরকারি বহিরাগত ডোমেইন (${scheme.official_url}) খুলবে। GovtConnect কখনো আবেদন ফি বা ওটিপি চায় না।`
                    )}
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2">
                  <p>
                    {pick(
                      "No verified online application URL is currently available for this scheme. Confirm active windows at your Municipal, Block, or Bangla Sahayata Kendra office.",
                      "इस योजना के लिए कोई सत्यापित ऑनलाइन आवेदन यूआरएल उपलब्ध नहीं है। सक्रिय विंडो की पुष्टि अपने नगरपालिका, प्रखंड या बांग्ला सहायता केंद्र कार्यालय में करें।",
                      "এই প্রকল্পের জন্য বর্তমানে কোনো যাচাইকৃত অনলাইন আবেদন লিংক নেই। আপনার পৌরসভা, ব্লক বা বাংলা সহায়তা কেন্দ্রে সক্রিয় সময়সীমা নিশ্চিত করুন।"
                    )}
                  </p>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <span>
                      {pick(
                        "Explore Government Service Centres",
                        "सरकारी सेवा केंद्र खोजें",
                        "সরকারি সহায়তা কেন্দ্র দেখুন"
                      )}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ELIGIBILITY SECTION */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2744]">
              {ui.schemes.eligibilityHeading}
            </h2>
            <Link
              href={`/eligibility?category=${encodeURIComponent(scheme.category)}`}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              {pick(
                "Run Step-by-Step Eligibility Assessment →",
                "चरणबद्ध पात्रता आकलन चलाएं →",
                "ধাপে ধাপে যোগ্যতা যাচাই করুন →"
              )}
            </Link>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs sm:text-sm pt-2 border-t border-slate-100">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">{ui.schemes.ageReqLabel}</dt>
              <dd className="text-right font-semibold text-[#0F2744] tabular-nums">
                {scheme.min_age === null && scheme.max_age === null
                  ? pick("All ages (no age bar)", "सभी आयु वर्ग (कोई आयु सीमा नहीं)", "সকল বয়স (বয়সের কোনো সীমা নেই)")
                  : scheme.min_age !== null && scheme.max_age === null
                  ? `${scheme.min_age}+ ${pick("years", "वर्ष", "বছর")}`
                  : scheme.min_age === null && scheme.max_age !== null
                  ? `${pick("Up to", "अधिकतम", "সর্বোচ্চ")} ${scheme.max_age} ${pick("years", "वर्ष", "বছর")}`
                  : `${scheme.min_age} – ${scheme.max_age} ${pick("years", "वर्ष", "বছর")}`}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">{ui.schemes.genderReqLabel}</dt>
              <dd className="text-right font-semibold text-[#0F2744]">
                {localizeOption("gender", scheme.gender_requirement, language)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">{ui.schemes.incomeReqLabel}</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs tabular-nums">
                {scheme.income_requirement_text}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">{ui.schemes.educationReqLabel}</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {localizeOption("education", scheme.education_requirement, language)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">{ui.schemes.occupationReqLabel}</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {localizeOption("occupation", scheme.occupation_requirement, language)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">{ui.schemes.socialCatReqLabel}</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {localizeOption("socialCategory", scheme.social_category_requirement, language)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5 md:border-b-0 md:pb-0">
              <dt className="text-slate-500">{ui.schemes.disabilityReqLabel}</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.disability_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">{ui.schemes.targetBeneficiaries}</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.target_beneficiaries.join(", ")}
              </dd>
            </div>
          </dl>

          {scheme.other_eligibility.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                {ui.schemes.otherCondLabel}
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700">
                {scheme.other_eligibility.map((cond, idx) => (
                  <li key={idx}>{cond}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* REQUIRED DOCUMENTS & STEP-BY-STEP APPLICATION PROCESS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Required Documents */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0F2744] flex items-center gap-2">
                <FileText
                  className="h-5 w-5 text-[#1D4ED8] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {ui.schemes.documentsHeading} ({scheme.required_documents.length})
                </span>
              </h2>
              <Link
                href={`/documents?scheme=${encodeURIComponent(scheme.scheme_id)}`}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                {pick("Interactive Checklist →", "इंटरैक्टिव चेकलिस्ट →", "ইন্টারেক্টিভ চেকলিস্ট →")}
              </Link>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {scheme.required_documents.map((doc, idx) => (
                <div key={idx} className="py-3.5 first:pt-3 last:pb-0 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0F2744]">
                      {doc.name}
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        doc.mandatory ? "text-[#1D4ED8]" : "text-slate-500"
                      }`}
                    >
                      {doc.mandatory
                        ? pick("Mandatory", "अनिवार्य", "আবশ্যিক")
                        : pick("If applicable", "लागू होने पर", "প্রযোজ্য হলে")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>{ui.schemes.issuingAuthorityLabel}:</strong> {doc.issuingAuthority}
                  </p>
                  {doc.notes && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {doc.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Application Process & Documented Rejection Reasons */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F2744]">
                {ui.schemes.applicationStepsHeading}
              </h2>

              <ol className="space-y-3.5 pt-2 border-t border-slate-100">
                {scheme.application_steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-slate-700"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              {scheme.official_url && (
                <div className="pt-3 border-t border-slate-100">
                  <a
                    href={scheme.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <span>
                      {pick(
                        "Visit Official Application Portal",
                        "आधिकारिक आवेदन पोर्टल खोलें",
                        "সরকারি আবেদন পোর্টাল খুলুন"
                      )}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
                <ShieldAlert
                  className="h-4 w-4 text-amber-700 shrink-0"
                  aria-hidden="true"
                />
                <span>{ui.schemes.rejectionReasonsHeading}</span>
              </h2>
              {details.commonRejectionReasons.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {details.commonRejectionReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pick(
                    `No official rejection bulletin has been documented in this record yet. Confirm exact rejection grounds directly with ${scheme.official_source}.`,
                    `इस रिकॉर्ड में अभी कोई आधिकारिक अस्वीकृति बुलेटिन दर्ज नहीं है। सटीक आधारों की पुष्टि सीधे ${scheme.official_source} से करें।`,
                    `এই নথিতে এখনো কোনো সরকারি বাতিল বুলেটিন যুক্ত হয়নি। সঠিক কারণ সম্পর্কে সরাসরি ${scheme.official_source}-এর সাথে যাচাই করুন।`
                  )}
                </p>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* SOURCE ATTRIBUTION GROUP 2: EXPLANATIONS WRITTEN BY GOVTCONNECT */}
      <div className="space-y-6 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#0F2744]">
              {pick(
                "Part 2 · Explanations & Citizen Guidance by GovtConnect",
                "भाग 2 · GovtConnect द्वारा नागरिक मार्गदर्शन व व्याख्याएं",
                "অংশ ২ · GovtConnect-এর নাগরিক নির্দেশিকা ও ব্যাখ্যা"
              )}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {pick(
                "Plain-language summaries authored by GovtConnect to help you prepare. Official department circulars always supersede this guide.",
                "आपको तैयारी में सहायता के लिए GovtConnect द्वारा तैयार सरल भाषा सारांश। आधिकारिक विभागीय परिपत्र सदैव मान्य होंगे।",
                "আবেদনের প্রস্তুতিতে সহায়তার জন্য GovtConnect-এর সহজ ভাষার সারসংক্ষেপ। সরকারি দপ্তরের বিজ্ঞপ্তি সর্বদা চূড়ান্ত বলে গণ্য হবে।"
              )}
            </p>
          </div>
          <Link
            href="/disclaimer"
            className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            {pick(
              "Read Editorial Disclaimer →",
              "संपादकीय अस्वीकरण पढ़ें →",
              "সম্পাদকীয় দাবিত্যাগ পড়ুন →"
            )}
          </Link>
        </div>

        {/* GovtConnect Plain-Language Note + FAQs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#F8FBFF] p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2744]">
              {ui.schemes.govtConnectOverviewHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {details.govtConnectOverview}
            </p>
            <div className="pt-3 border-t border-blue-100 flex flex-wrap gap-3 text-xs">
              <Link
                href="/assistant"
                className="font-semibold text-[#1D4ED8] hover:underline"
              >
                {pick(
                  "Ask GovtConnect Assistant →",
                  "GovtConnect सहायक से पूछें →",
                  "GovtConnect সহায়কের কাছে জিজ্ঞাসা করুন →"
                )}
              </Link>
              <Link
                href="/services"
                className="font-semibold text-[#0F2744] hover:text-[#1D4ED8]"
              >
                {pick(
                  "Locate Nearby Service Centre →",
                  "नजदीकी सेवा केंद्र खोजें →",
                  "নিকটবর্তী সেবা কেন্দ্র খুঁজুন →"
                )}
              </Link>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 text-[#1D4ED8] shrink-0"
                aria-hidden="true"
              />
              <span>{ui.schemes.faqsHeading}</span>
            </h2>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {details.faqs.map((faq, idx) => (
                <details
                  key={idx}
                  className="group py-3 first:pt-3 last:pb-0"
                  open={idx === 0}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8]">
                    <span>{faq.question}</span>
                    <ChevronDown
                      className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180 shrink-0"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* ASSISTED APPLICATION GUIDANCE & FACILITATION CENTRES */}
        <section
          aria-labelledby="assisted-guidance-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="assisted-guidance-heading"
                className="font-display text-lg font-bold text-[#0F2744]"
              >
                {ui.schemes.assistedGuidanceHeading}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                {assistedGuidance.centerNote}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <Link
                href={assistedGuidance.checklistHref}
                className="text-[#1D4ED8] hover:underline"
              >
                {pick(
                  "Prepare Document Checklist →",
                  "दस्तावेज चेकलिस्ट तैयार करें →",
                  "নথির চেকলিস্ট প্রস্তুত করুন →"
                )}
              </Link>
              <Link
                href="/services"
                className="text-[#0F2744] hover:text-[#1D4ED8]"
              >
                {pick("All Service Centres →", "सभी सेवा केंद्र →", "সকল সহায়তা কেন্দ্র →")}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {assistedGuidance.simpleSteps.map((st) => (
              <div
                key={st.stepNumber}
                className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-4 space-y-1.5"
              >
                <p className="font-mono text-[11px] font-bold text-[#1D4ED8] tabular-nums">
                  {pick(`STEP 0${st.stepNumber}`, `चरण 0${st.stepNumber}`, `ধাপ ০${st.stepNumber}`)}
                </p>
                <p className="text-sm font-bold text-[#0F2744]">{st.title}</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {st.detail}
                </p>
              </div>
            ))}
          </div>

          {assistedGuidance.recommendedCenters.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {pick(
                  `Verified Citizen Assistance Centres (${assistedGuidance.recommendedCenters.length})`,
                  `सत्यापित नागरिक सहायता केंद्र (${assistedGuidance.recommendedCenters.length})`,
                  `যাচাইকৃত নাগরিক সহায়তা কেন্দ্র (${assistedGuidance.recommendedCenters.length})`
                )}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {assistedGuidance.recommendedCenters.map((center) => (
                  <div
                    key={center.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1.5"
                  >
                    <p className="font-semibold text-[#1D4ED8] text-[11px]">
                      {center.service_type}
                    </p>
                    <p className="font-bold text-[#0F2744] text-sm">
                      {center.name}
                    </p>
                    <p className="text-slate-600 flex items-start gap-1.5">
                      <MapPin
                        className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        {center.address}, {center.district}, {center.state}
                      </span>
                    </p>
                    <p className="text-slate-600 flex items-center gap-1.5">
                      <Clock
                        className="h-3.5 w-3.5 text-slate-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{center.timings}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 pt-1">
                      {localizeOption("governmentLevel", center.government_level, language)}{" "}
                      {pick("Facility", "सुविधा", "কেন্দ্র")}
                      {center.helpline
                        ? ` · ${pick("Helpline", "हेल्पलाइन", "হেল্পলাইন")}: ${center.helpline}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RELATED SCHEMES & COMPARISON */}
        {relatedSchemes.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2744]">
                  {ui.schemes.relatedHeading}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {pick(
                    `Explore related schemes in ${catShortTitle} or ${dispStateCoverage}, or compare them side by side.`,
                    `${catShortTitle} या ${dispStateCoverage} में संबंधित योजनाएं देखें, या उनकी साथ-साथ तुलना करें।`,
                    `${catShortTitle} বা ${dispStateCoverage}-এ সম্পর্কিত প্রকল্পগুলি দেখুন, অথবা পাশাপাশি তুলনা করুন।`
                  )}
                </p>
              </div>
              <Link
                href="/compare"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#F5F9FF] px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 whitespace-nowrap"
              >
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pick("Compare Schemes", "योजनाओं की तुलना करें", "প্রকল্প তুলনা করুন")}</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              {relatedSchemes.map((rel) => {
                const relVer = getVerificationDisplay(rel, language);
                return (
                  <article
                    key={rel.scheme_id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:border-blue-300 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-slate-600">
                        <span className="font-semibold text-[#0F2744]">
                          {localizeOption("governmentLevel", rel.government_level, language)}
                        </span>{" "}
                        · {localizeStateName(rel.state_coverage, language)} · {relVer.label}
                      </p>
                      <Link
                        href={`/schemes/${rel.slug}`}
                        className="font-display text-sm font-bold text-[#0F2744] hover:text-[#1D4ED8] leading-snug block"
                      >
                        {rel.name}
                      </Link>
                      <p className="text-xs text-slate-600 flex items-start gap-1">
                        <Building2
                          className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span className="line-clamp-1">{rel.department}</span>
                      </p>
                      <p className="text-xs font-medium text-[#0F2744] line-clamp-2 pt-1">
                        {rel.financial_assistance}
                      </p>
                    </div>
                    <Link
                      href={`/schemes/${rel.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      <span>
                        {pick(
                          "View Scheme Details",
                          "योजना विवरण देखें",
                          "প্রকল্পের বিবরণ দেখুন"
                        )}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* TRANSPARENT VERIFICATION HISTORY & SOURCE AUDIT PANEL */}
        <section
          aria-labelledby="verification-history-heading"
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-4 text-xs text-slate-600"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2
                id="verification-history-heading"
                className="font-display text-sm font-bold text-[#0F2744]"
              >
                {pick(
                  "Transparent Verification History & Official Source Record",
                  "पारदर्शी सत्यापन इतिहास एवं आधिकारिक स्रोत रिकॉर्ड",
                  "স্বচ্ছ যাচাইকরণ ইতিহাস ও সরকারি উৎস নথি"
                )}
              </h2>
              <p className="tabular-nums">
                {pick(
                  "Record last verified:",
                  "अंतिम सत्यापन तारीख:",
                  "সর্বশেষ যাচাইয়ের তারিখ:"
                )}{" "}
                <strong className="text-[#0F2744]">
                  {scheme.last_verified_date ||
                    pick(
                      "Unverified / Pending review",
                      "असत्यापित / समीक्षा लंबित",
                      "অযাচাইকৃত / পর্যালোচনা অপেক্ষমাণ"
                    )}
                </strong>{" "}
                · {pick("Catalog updated:", "कैटलॉग अपडेट:", "তালিকা হালনাগাদ:")}{" "}
                <span className="font-mono">
                  {scheme.updated_at.slice(0, 10)}
                </span>
                {latestLog && (
                  <>
                    {" "}
                    · {pick("Latest audit", "नवीनतम ऑडिट", "সর্বশেষ অডিট")} (
                    {latestLog.verified_at.slice(0, 10)}):{" "}
                    {latestLog.notes ===
                    "Structured reference seeded from official department overview; marked demonstration sample until live API integration."
                      ? pick(
                          latestLog.notes,
                          "आधिकारिक विभागीय विवरण से संकलित संदर्भ रिकॉर्ड; लाइव API एकीकरण तक प्रदर्शन नमूना के रूप में चिह्नित।",
                          "সরকারি দপ্তরের তথ্যসূত্র থেকে সংকলিত নথি; লাইভ API সংযুক্ত না হওয়া পর্যন্ত নমুনা তথ্য হিসেবে চিহ্নিত।"
                        )
                      : latestLog.notes}
                  </>
                )}
              </p>
              <p>
                {pick("Primary Source:", "प्राथमिक स्रोत:", "প্রাথমিক উৎস:")}{" "}
                <strong className="text-[#0F2744]">
                  {scheme.official_source}
                </strong>
                {scheme.official_url && (
                  <>
                    {" "}
                    —{" "}
                    <a
                      href={scheme.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#1D4ED8] hover:underline break-all"
                    >
                      {scheme.official_url}
                    </a>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/sources"
                className="font-semibold text-[#0F2744] hover:text-[#1D4ED8] whitespace-nowrap"
              >
                {pick("Verification Policy", "सत्यापन नीति", "যাচাইকরণ নীতি")}
              </Link>
              <Link
                href={`/support?scheme=${encodeURIComponent(scheme.scheme_id)}`}
                className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                {pick("Report Correction", "सुधार रिपोर्ट करें", "সংশোধন জানান")}
              </Link>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">
              {pick(
                `Audit Log Timeline (${verificationLogs.length})`,
                `ऑडिट लॉग समयरेखा (${verificationLogs.length})`,
                `অডিট লগ সময়রেখা (${verificationLogs.length})`
              )}
            </p>
            {verificationLogs.length === 0 ? (
              <p className="text-xs text-slate-600">
                {language === "hi" ? (
                  <>
                    प्रारंभिक कैटलॉग स्नैपशॉट स्थिति <strong>{verification.label}</strong> के तहत{" "}
                    <span className="font-mono tabular-nums">{scheme.updated_at.slice(0, 10)}</span> को रिकॉर्ड किया गया।
                  </>
                ) : language === "bn" ? (
                  <>
                    প্রাথমিক তালিকা স্ন্যাপশট <strong>{verification.label}</strong> অবস্থায়{" "}
                    <span className="font-mono tabular-nums">{scheme.updated_at.slice(0, 10)}</span> তারিখে নথিভুক্ত হয়েছে।
                  </>
                ) : (
                  <>
                    Initial catalog snapshot recorded on{" "}
                    <span className="font-mono tabular-nums">
                      {scheme.updated_at.slice(0, 10)}
                    </span>{" "}
                    under status <strong>{verification.label}</strong>. No manual audit edits logged since seeding.
                  </>
                )}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 pr-3 font-semibold">{pick("Date", "दिनांक", "তারিখ")}</th>
                      <th className="py-1.5 pr-3 font-semibold">{pick("Reviewer", "समीक्षक", "পর্যালোচক")}</th>
                      <th className="py-1.5 pr-3 font-semibold">{pick("Status", "स्थिति", "অবস্থা")}</th>
                      <th className="py-1.5 font-semibold">{pick("Audit Notes", "ऑडिट विवरण", "অডিট মন্তব্য")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {verificationLogs.slice(0, 5).map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-3 font-mono tabular-nums whitespace-nowrap text-[#0F2744]">
                          {log.verified_at.slice(0, 10)}
                        </td>
                        <td className="py-2 pr-3 whitespace-nowrap">
                          {log.verifier_name === "Subhajit Roy (Content Verifier)"
                            ? pick(
                                log.verifier_name,
                                "सुभजीत रॉय (सामग्री समीक्षक)",
                                "শুভজিৎ রায় (তথ্য পর্যালোচক)"
                              )
                            : log.verifier_name === "System"
                            ? pick("System", "सिस्टम", "সিস্টেম")
                            : log.verifier_name ||
                              pick("Verification Team", "सत्यापन दल", "যাচাইকরণ দল")}
                        </td>
                        <td className="py-2 pr-3 whitespace-nowrap font-semibold text-[#0F2744]">
                          {localizeOption("verificationStatus", log.new_status, language)}
                        </td>
                        <td className="py-2 text-slate-700">
                          {log.notes ===
                          "Structured reference seeded from official department overview; marked demonstration sample until live API integration."
                            ? pick(
                                log.notes,
                                "आधिकारिक विभागीय विवरण से संकलित संदर्भ रिकॉर्ड; लाइव API एकीकरण तक प्रदर्शन नमूना के रूप में चिह्नित।",
                                "সরকারি দপ্তরের তথ্যসূত্র থেকে সংকলিত নথি; লাইভ API সংযুক্ত না হওয়া পর্যন্ত নমুনা তথ্য হিসেবে চিহ্নিত।"
                              )
                            : log.notes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
