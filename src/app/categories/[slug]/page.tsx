import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Info, Sparkles } from "lucide-react";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { listSchemes } from "@/lib/db";
import type { SchemeCategorySlug } from "@/lib/types";
import { CategoryIcon } from "@/components/CategoryIcon";
import { SchemeExplorerClient } from "@/components/SchemeExplorerClient";

export const dynamic = "force-dynamic";

const CATEGORY_GUIDANCE: Record<SchemeCategorySlug, string[]> = {
  scholarships: [
    "Verify minimum marks, family income ceiling, and institution recognition before applying.",
    "Most scholarships prohibit receiving two major government scholarships simultaneously for the same course.",
    "Check whether minority-specific or SC/ST/OBC schemes route through state portals (like SVMCM / WBMDFC) or NSP.",
  ],
  "employment-skills": [
    "Distinguish between free skill certification programs (PMKVY) and repayable micro-enterprise loans (MUDRA).",
    "Review age limits, educational prerequisites per trade, and bank credit rules for business loans.",
  ],
  "women-child": [
    "Schemes vary strictly by age bracket (e.g., Kanyashree 13–19 vs. Rupashree 18+ marriage vs. Lakshmir Bhandar 25–60).",
    "Permanent government/PSU employees are commonly excluded from unconditional cash transfer schemes.",
  ],
  "senior-citizens": [
    "Central old-age pensions (IGNOAPS) typically require BPL household inclusion, whereas state/health expansions (like AB-PMJAY 70+) have distinct criteria.",
    "Check whether your district Social Welfare Office requires a fresh life/age certificate.",
  ],
  farmers: [
    "Farmer benefits generally depend on recorded cultivable land (RoR/Parcha) or valid sharecropper/Bargadar registration.",
    "Both Central (PM-KISAN) and State (Krishak Bandhu in WB) programs have separate portals and exclusion rules.",
  ],
  healthcare: [
    "Confirm whether your state participates in AB-PMJAY, operates a state scheme (like Swasthya Sathi in WB), or both.",
    "Verify hospital empanelment status before admission whenever possible.",
  ],
  disability: [
    "Most financial pensions and assistive device subsidies require a benchmark disability of 40% or more certified by a District Medical Board.",
    "Obtaining a pan-India UDID card simplifies verification across state and central disability programs.",
  ],
  "housing-finance": [
    "Housing assistance (PMAY) strictly excludes families who already own a pucca house anywhere in India.",
    "Urban and rural components are administered separately by Municipalities/ULBs and Gram Panchayats.",
  ],
};

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = CATEGORY_MAP[slug as SchemeCategorySlug];
  if (!cat) notFound();

  const schemes = listSchemes({ category: cat.slug });
  const tips = CATEGORY_GUIDANCE[cat.slug] || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft className="h-4 w-4" />
        All Categories
      </Link>

      <section className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${cat.accentBg} ${cat.accentText}`}
            >
              <CategoryIcon name={cat.iconName} className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2744]">
                {cat.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                {cat.description}
              </p>
              <p className="mt-1.5 text-xs font-medium text-slate-500">
                Primary Audience: {cat.audience}
              </p>
            </div>
          </div>

          <Link
            href={`/eligibility?category=${cat.slug}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Check Eligibility
          </Link>
        </div>

        {tips.length > 0 && (
          <div className="mt-6 rounded-xl bg-[#F5F9FF] border border-blue-100 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-800 flex items-center gap-1.5 mb-2">
              <Info className="h-4 w-4" />
              Important Eligibility Notes for {cat.shortTitle}
            </p>
            <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
              {tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <SchemeExplorerClient
        initialSchemes={schemes}
        initialFilters={{ category: cat.slug }}
      />
    </div>
  );
}
