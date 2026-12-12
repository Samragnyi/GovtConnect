import Link from "next/link";
import { notFound } from "next/navigation";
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
import {
  getSchemeBySlugOrId,
  listSchemes,
  listServiceCenters,
  listVerificationLogs,
} from "@/lib/db";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import {
  getApplicationAvailability,
  getVerificationDisplay,
} from "@/lib/scheme-search";
import { getAssistedGuidance } from "@/lib/citizen-assistance";
import {
  getRelatedSchemes,
  getSchemeSupplementalDetails,
} from "@/lib/scheme-details";
import { SchemeDetailActions } from "@/components/SchemeDetailActions";

export const dynamic = "force-dynamic";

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

export default async function SchemeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const scheme = getSchemeBySlugOrId(slug);
  if (!scheme) notFound();

  const allSchemes = listSchemes();
  const relatedSchemes = getRelatedSchemes(scheme, allSchemes, 3);
  const verificationLogs = listVerificationLogs(scheme.scheme_id);
  const latestLog = verificationLogs[0] || null;
  const assistedGuidance = getAssistedGuidance(scheme, listServiceCenters());

  const cat = CATEGORY_MAP[scheme.category];
  const verification = getVerificationDisplay(scheme);
  const availability = getApplicationAvailability(scheme);
  const details = getSchemeSupplementalDetails(scheme);

  const schemeStatusLabel: Record<typeof scheme.status, string> = {
    active: "Active Scheme Record",
    upcoming: "Upcoming Window",
    closed: "Closed / Discontinued",
    under_review: "Under Verification Review",
  };

  const schemeStatusTextClass: Record<typeof scheme.status, string> = {
    active: "text-emerald-800",
    upcoming: "text-[#1D4ED8]",
    closed: "text-slate-700",
    under_review: "text-amber-800",
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Breadcrumb & Source Context Trail */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/schemes" className="hover:text-[#1D4ED8] font-medium">
            Explore Schemes
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link
            href={`/schemes?category=${encodeURIComponent(scheme.category)}`}
            className="hover:text-[#1D4ED8] font-medium"
          >
            {cat?.shortTitle || scheme.category}
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="text-[#0F2744] font-semibold truncate max-w-[260px] sm:max-w-md">
            {scheme.name}
          </span>
        </div>

        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          Ref ID: {scheme.scheme_id}
        </span>
      </nav>

      {/* SCHEME HEADER */}
      <header className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {/* Quiet Unboxed Metadata Line (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-[#0F2744]">
              {scheme.government_level} Government
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>{cat?.title || scheme.category}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {scheme.state_coverage} ({scheme.district_coverage})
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
              Last Verified:{" "}
              {scheme.last_verified_date || "Pending verification"}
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
                  <strong className="text-[#0F2744]">Department:</strong>{" "}
                  {scheme.department}
                </span>
              </p>

              <p className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-4 w-4 text-[#1D4ED8] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-[#0F2744]">Information Source:</strong>{" "}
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
                <span>Visit Official Application Portal</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <Link
                href="/services"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                <span>Find Local Facilitation Office</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            )}

            <Link
              href={`/eligibility?category=${encodeURIComponent(scheme.category)}`}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-[#F5F9FF] px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Check Your Personal Eligibility</span>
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
              <strong>Unverified Record Notice:</strong> Benefit amounts,
              dates, and portal links for this entry have not yet been verified
              against an active official circular. Confirm directly with your
              nearest Municipal, Block, or District office before applying.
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
              Part 1 · Information from Official Sources
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Structured from {scheme.official_source}. Confirm final terms on
              the linked government portal.
            </p>
          </div>
          {scheme.official_url && (
            <a
              href={scheme.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              <span>Official Source Portal</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* MAIN BENEFIT SECTION + IMPORTANT DATES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Benefit Section */}
          <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2744]">
              Main Benefits & Financial Assistance
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs sm:text-sm">
              <div>
                <dt className="text-slate-500 font-medium">
                  Financial Assistance
                </dt>
                <dd className="mt-1 font-semibold text-[#0F2744] leading-snug">
                  {scheme.financial_assistance}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">
                  Benefit Schedule (Recurring vs. One-Time)
                </dt>
                <dd className="mt-1 font-semibold text-[#0F2744]">
                  {details.benefitFrequency.type}
                </dd>
                <p className="mt-0.5 text-xs text-slate-600">
                  {details.benefitFrequency.summary}
                </p>
              </div>
            </dl>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                What the Scheme Offers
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
                Who Can Benefit
              </p>
              <p className="text-sm font-medium text-[#0F2744]">
                {scheme.target_beneficiaries.join(" · ")}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                Important Limitations & Exclusions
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
              Important Dates & Status
            </h2>

            <dl className="space-y-3.5 text-xs sm:text-sm pt-2 border-t border-slate-100">
              <div className="flex items-start gap-2.5">
                <Clock
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-slate-500 font-medium">
                    Current Scheme Status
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
                    Application Start Date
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
                    Application End Date / Closing Window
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
                    Renewal Deadline (where applicable)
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
                    Geographic Applicability
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#0F2744]">
                    {scheme.state_coverage} · {scheme.district_coverage}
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
                    <span>Visit Official Application Portal</span>
                    <ExternalLink
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Opens official external domain ({scheme.official_url}) in a
                    new tab. GovtConnect never charges application fees or asks
                    for OTPs.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2">
                  <p>
                    No verified online application URL is currently available
                    for this scheme. Confirm active windows at your Municipal,
                    Block, or Bangla Sahayata Kendra office.
                  </p>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <span>Explore Government Service Centres</span>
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
              Official Eligibility Conditions
            </h2>
            <Link
              href={`/eligibility?category=${encodeURIComponent(scheme.category)}`}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Run Step-by-Step Eligibility Assessment →
            </Link>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs sm:text-sm pt-2 border-t border-slate-100">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">Age Requirement</dt>
              <dd className="text-right font-semibold text-[#0F2744] tabular-nums">
                {scheme.min_age ?? "No minimum"} –{" "}
                {scheme.max_age ?? "No maximum"} years
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">Gender Requirement</dt>
              <dd className="text-right font-semibold text-[#0F2744]">
                {scheme.gender_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">Income Criteria</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs tabular-nums">
                {scheme.income_requirement_text}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">Education Requirement</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.education_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">Occupation / Status</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.occupation_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
              <dt className="text-slate-500">Social Category</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.social_category_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5 md:border-b-0 md:pb-0">
              <dt className="text-slate-500">Disability Criteria</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.disability_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Target Beneficiaries</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.target_beneficiaries.join(", ")}
              </dd>
            </div>
          </dl>

          {scheme.other_eligibility.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                Additional Official Conditions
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
                <span>Required Documents ({scheme.required_documents.length})</span>
              </h2>
              <Link
                href={`/documents?scheme=${encodeURIComponent(scheme.scheme_id)}`}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Interactive Checklist →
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
                      {doc.mandatory ? "Mandatory" : "If applicable"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Issuing Authority:</strong> {doc.issuingAuthority}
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
                Step-by-Step Application Process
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
                    <span>Visit Official Application Portal</span>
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
                <span>Common Documented Reasons for Rejection</span>
              </h2>
              {details.commonRejectionReasons.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {details.commonRejectionReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  No official rejection bulletin has been documented in this
                  record yet. Confirm exact rejection grounds directly with{" "}
                  {scheme.official_source}.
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
              Part 2 · Explanations & Citizen Guidance by GovtConnect
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Plain-language summaries authored by GovtConnect to help you
              prepare. Official department circulars always supersede this guide.
            </p>
          </div>
          <Link
            href="/disclaimer"
            className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            Read Editorial Disclaimer →
          </Link>
        </div>

        {/* GovtConnect Plain-Language Note + FAQs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#F8FBFF] p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2744]">
              GovtConnect Plain-Language Explanation
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {details.govtConnectOverview}
            </p>
            <div className="pt-3 border-t border-blue-100 flex flex-wrap gap-3 text-xs">
              <Link
                href="/assistant"
                className="font-semibold text-[#1D4ED8] hover:underline"
              >
                Ask GovtConnect Assistant →
              </Link>
              <Link
                href="/services"
                className="font-semibold text-[#0F2744] hover:text-[#1D4ED8]"
              >
                Locate Nearby Service Centre →
              </Link>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 text-[#1D4ED8] shrink-0"
                aria-hidden="true"
              />
              <span>Frequently Asked Questions</span>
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
                Assisted Application Guidance &amp; Help Centres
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
                Prepare Document Checklist →
              </Link>
              <Link
                href="/services"
                className="text-[#0F2744] hover:text-[#1D4ED8]"
              >
                All Service Centres →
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
                  STEP 0{st.stepNumber}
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
                Verified Citizen Assistance Centres ({assistedGuidance.recommendedCenters.length})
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
                      {center.government_level} Facility
                      {center.helpline ? ` · Helpline: ${center.helpline}` : ""}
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
                  Related Government Schemes
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Explore related schemes in {cat?.shortTitle || scheme.category} or{" "}
                  {scheme.state_coverage}, or compare them side by side.
                </p>
              </div>
              <Link
                href="/compare"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#F5F9FF] px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 whitespace-nowrap"
              >
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compare Schemes</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              {relatedSchemes.map((rel) => {
                const relVer = getVerificationDisplay(rel);
                return (
                  <article
                    key={rel.scheme_id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:border-blue-300 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-slate-600">
                        <span className="font-semibold text-[#0F2744]">
                          {rel.government_level}
                        </span>{" "}
                        · {rel.state_coverage} · {relVer.label}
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
                      <span>View Scheme Details</span>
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
                Transparent Verification History &amp; Official Source Record
              </h2>
              <p className="tabular-nums">
                Record last verified:{" "}
                <strong className="text-[#0F2744]">
                  {scheme.last_verified_date || "Unverified / Pending review"}
                </strong>{" "}
                · Catalog updated:{" "}
                <span className="font-mono">
                  {scheme.updated_at.slice(0, 10)}
                </span>
                {latestLog && (
                  <>
                    {" "}
                    · Latest audit ({latestLog.verified_at.slice(0, 10)}):{" "}
                    {latestLog.notes}
                  </>
                )}
              </p>
              <p>
                Primary Source:{" "}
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
                Verification Policy
              </Link>
              <Link
                href={`/support?scheme=${encodeURIComponent(scheme.scheme_id)}`}
                className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Report Correction
              </Link>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">
              Audit Log Timeline ({verificationLogs.length})
            </p>
            {verificationLogs.length === 0 ? (
              <p className="text-xs text-slate-600">
                Initial catalog snapshot recorded on{" "}
                <span className="font-mono tabular-nums">
                  {scheme.updated_at.slice(0, 10)}
                </span>{" "}
                under status <strong>{verification.label}</strong>. No manual audit edits logged since seeding.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 pr-3 font-semibold">Date</th>
                      <th className="py-1.5 pr-3 font-semibold">Reviewer</th>
                      <th className="py-1.5 pr-3 font-semibold">Status</th>
                      <th className="py-1.5 font-semibold">Audit Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {verificationLogs.slice(0, 5).map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-3 font-mono tabular-nums whitespace-nowrap text-[#0F2744]">
                          {log.verified_at.slice(0, 10)}
                        </td>
                        <td className="py-2 pr-3 whitespace-nowrap">
                          {log.verifier_name || "Verification Team"}
                        </td>
                        <td className="py-2 pr-3 whitespace-nowrap font-semibold text-[#0F2744]">
                          {log.new_status}
                        </td>
                        <td className="py-2 text-slate-700">{log.notes}</td>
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
