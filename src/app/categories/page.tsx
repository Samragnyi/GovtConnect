import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { matchSchemesToCategory } from "@/lib/constants/discovery-categories";
import { listDiscoveryCategories, listSchemes } from "@/lib/db";
import {
  CategoriesHubClient,
  type CategoryHubItem,
} from "@/components/CategoriesHubClient";

export const dynamic = "force-dynamic";

export default function CategoriesHubPage() {
  const categories = listDiscoveryCategories(false);
  const allSchemes = listSchemes();

  const items: CategoryHubItem[] = categories.map((category) => {
    const matched = matchSchemesToCategory(allSchemes, category);
    return {
      category,
      matchedCount: matched.length,
      previewSchemes: matched.slice(0, 3).map((s) => ({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
      })),
    };
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <header className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Category-Based Discovery
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744]">
            Browse Benefits by Citizen Category
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Explore {categories.length} dedicated discovery portals across education, women and girls, men, senior citizens, agriculture, employment, healthcare, disability support, housing, MSMEs, and rural welfare. Each landing page details subcategories, eligibility rules, required documents, and verified official sources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/schemes"
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300"
          >
            <span>Explore All Schemes</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/eligibility"
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <span>Find Benefits For Me</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <CategoriesHubClient items={items} />
    </div>
  );
}
