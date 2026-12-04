import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Flag,
  Landmark,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { getSchemeBySlugOrId } from "@/lib/db";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import {
  LevelBadge,
  SchemeStatusBadge,
  VerificationBadge,
} from "@/components/VerificationBadge";
import { SchemeDetailActions } from "@/components/SchemeDetailActions";

export const dynamic = "force-dynamic";

export default async function SchemeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const scheme = getSchemeBySlugOrId(slug);
  if (!scheme) notFound();

  const cat = CATEGORY_MAP[scheme.category];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/schemes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Scheme Explorer
        </Link>
        <Link
          href={`/support?scheme=${encodeURIComponent(scheme.scheme_id)}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-700"
        >
          <Flag className="h-3.5 w-3.5" />
          Report Outdated / Unverified Info
        </Link>
      </div>

      {/* Header Card */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={scheme.government_level} />
          <VerificationBadge
            status={scheme.verification_status}
            isDemo={scheme.is_demonstration_data}
          />
          <SchemeStatusBadge status={scheme.status} />
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-mono text-slate-700">
            {scheme.scheme_id}
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2744]">
            {scheme.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600 flex items-center gap-2">
            <Landmark className="h-4 w-4 text-blue-700 shrink-0" />
            <span>{scheme.department}</span>
          </p>
        </div>

        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          {scheme.description}
        </p>

        {scheme.verification_status === "unverified" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <strong>Unverified Record Notice:</strong> Key dates, benefit figures, or official URLs for this entry have not been officially verified. Confirm directly with the listed Municipal, District, or State office before taking action.
            </div>
          </div>
        )}

        <SchemeDetailActions schemeId={scheme.scheme_id} schemeName={scheme.name} />
      </section>

      {/* Structured Key Facts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-700" />
            Structured Eligibility Rules
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Target Beneficiaries</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.target_beneficiaries.join(", ")}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Age Requirement</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.min_age ?? "No minimum"} – {scheme.max_age ?? "No maximum"} years
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Gender</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.gender_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Income Criteria</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.income_requirement_text}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Education</dt>
              <dd className="text-right font-medium text-[#0F2744] max-w-xs">
                {scheme.education_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Occupation</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.occupation_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Social Category</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.social_category_requirement}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Disability Criteria</dt>
              <dd className="text-right font-medium text-[#0F2744]">
                {scheme.disability_requirement}
              </dd>
            </div>
          </dl>

          {scheme.other_eligibility.length > 0 && (
            <div className="rounded-xl bg-[#F5F9FF] p-4 border border-blue-100">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-800 mb-2">
                Additional Conditions
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {scheme.other_eligibility.map((cond, idx) => (
                  <li key={idx}>{cond}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Benefits, Coverage & Timeline */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            Benefits & Coverage
          </h2>

          <div className="rounded-xl bg-blue-50/70 p-4 border border-blue-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-800">
              Financial Assistance / Support
            </p>
            <p className="mt-1 text-sm font-semibold text-[#0F2744]">
              {scheme.financial_assistance}
            </p>
          </div>

          <ul className="space-y-2 text-sm text-slate-700">
            {scheme.benefits.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="pt-3 border-t border-slate-100 space-y-2.5 text-sm">
            <div className="flex items-start gap-2 text-slate-700">
              <MapPin className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
              <span>
                <strong>Coverage:</strong> {scheme.state_coverage} — {scheme.district_coverage}
              </span>
            </div>
            <div className="flex items-start gap-2 text-slate-700">
              <Calendar className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
              <span>
                <strong>Opening Date:</strong> {scheme.opening_date}
              </span>
            </div>
            <div className="flex items-start gap-2 text-slate-700">
              <Calendar className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
              <span>
                <strong>Deadline:</strong> {scheme.deadline}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p>
              <strong>Category:</strong> {cat?.title || scheme.category}
            </p>
            <p>
              <strong>Information Source:</strong> {scheme.official_source}
            </p>
            <p>
              <strong>Last Verified Date:</strong>{" "}
              {scheme.last_verified_date || "Unavailable / Pending verification"}
            </p>
          </div>
        </section>
      </div>

      {/* Required Documents & Step-by-Step Application Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-700" />
              Required Documents
            </h2>
            <Link
              href={`/documents?scheme=${encodeURIComponent(scheme.scheme_id)}`}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Open Interactive Checklist →
            </Link>
          </div>

          <div className="space-y-3">
            {scheme.required_documents.map((doc, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-3.5 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-[#0F2744]">{doc.name}</p>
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
                  <strong>Issuing Authority:</strong> {doc.issuingAuthority}
                </p>
                {doc.notes && (
                  <p className="mt-1 text-xs text-slate-500">{doc.notes}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0F2744]">
            Step-by-Step Application Instructions
          </h2>

          <ol className="space-y-3">
            {scheme.application_steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="pt-0.5 leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>

          <div className="pt-4 border-t border-slate-100">
            {scheme.official_url ? (
              <div className="space-y-2">
                <a
                  href={scheme.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] transition"
                >
                  Go to Official Application Portal
                  <ExternalLink className="h-4 w-4" />
                </a>
                <p className="text-[11px] text-slate-500 text-center">
                  Opens external official domain ({scheme.official_url}). GovtConnect never collects application fees or Aadhaar/OTP data.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                Official online application URL is currently <strong>unavailable / unverified</strong>. Please check with your nearest Municipal, Block, or Bangla Sahayata Kendra (BSK) office.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
