"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Sparkles, X } from "lucide-react";
import type { DiscoveryCategory, Scheme } from "@/lib/types";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useApp } from "@/components/AppProvider";
import { localizeDiscoveryCategory, localizeScheme } from "@/lib/locales/helpers";
import { useTouchHighlight } from "@/lib/use-touch-highlight";

export interface CategoryHubItem {
  category: DiscoveryCategory;
  matchedCount: number;
  previewSchemes: Array<{ scheme_id: string; slug: string; name: string }>;
}

const HUB_GROUPS = [
  { id: "all", labelEn: "All Categories", labelHi: "सभी श्रेणियां", labelBn: "সকল ক্যাটাগরি" },
  {
    id: "citizens",
    labelEn: "Citizens & Families",
    labelHi: "नागरिक एवं परिवार",
    labelBn: "নাগরিক ও পরিবার",
    slugs: [
      "students-education",
      "women-girls",
      "men",
      "senior-citizens",
      "persons-with-disabilities",
      "children-families",
    ],
  },
  {
    id: "livelihood",
    labelEn: "Livelihood & Rural",
    labelHi: "आजीविका एवं ग्रामीण कल्याण",
    labelBn: "জীবিকা ও গ্রামোন্নয়ন",
    slugs: [
      "farmers-agriculture",
      "youth-employment",
      "entrepreneurs-msme",
      "skill-development",
      "rural-development",
    ],
  },
  {
    id: "welfare",
    labelEn: "Welfare, Health & Housing",
    labelHi: "स्वास्थ्य, आवास एवं सामाजिक कल्याण",
    labelBn: "স্বাস্থ্য, আবাসন ও সমাজকল্যাণ",
    slugs: [
      "healthcare-medical",
      "housing-infrastructure",
      "economically-weaker-sections",
      "social-welfare",
    ],
  },
] as const;

export function CategoriesHubClient({
  items,
}: {
  items: CategoryHubItem[];
}) {
  const { language, ui, translate } = useApp();
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");
  const { isTouched, getTouchProps } = useTouchHighlight();

  const localizedItems = useMemo(() => {
    return items.map(({ category, matchedCount, previewSchemes }) => ({
      category: localizeDiscoveryCategory(category, language),
      matchedCount,
      previewSchemes: previewSchemes.map((s) => ({
        ...s,
        name:
          localizeScheme(
            { scheme_id: s.scheme_id, slug: s.slug, name: s.name } as Scheme,
            language
          ).name || s.name,
      })),
    }));
  }, [items, language]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groupDef = HUB_GROUPS.find((g) => g.id === activeGroup);

    return localizedItems.filter(({ category }) => {
      if (groupDef && "slugs" in groupDef) {
        const knownSlugs: readonly string[] = groupDef.slugs;
        if (!knownSlugs.includes(category.slug)) {
          return false;
        }
      }
      if (!q) return true;
      const hay = [
        category.title,
        category.short_title,
        category.description,
        category.intro,
        category.audience,
        ...category.subcategories.map((s) => `${s.title} ${s.description}`),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [localizedItems, query, activeGroup]);

  return (
    <div className="space-y-6">
      {/* Search & Group Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={ui.categories.filterSearchAria}
              placeholder={ui.categories.searchPlaceholder}
              className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white pl-10 pr-9 py-2 text-sm text-[#0F2744] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={ui.categories.clearSearchAria}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="text-xs font-medium text-slate-600 tabular-nums shrink-0">
            {language === "hi" ? (
              <>
                <strong className="text-[#0F2744]">
                  {`${filtered.length}`.replace(/\d/g, (d) => "०१२३४५६७८९"[+d])}
                </strong>{" "}
                /{" "}
                <strong className="text-[#0F2744]">
                  {`${items.length}`.replace(/\d/g, (d) => "०१२३४५६७८९"[+d])}
                </strong>{" "}
                श्रेणियां दिखाई जा रही हैं
              </>
            ) : language === "bn" ? (
              <>
                <strong className="text-[#0F2744]">
                  {`${filtered.length}`.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])}
                </strong>{" "}
                /{" "}
                <strong className="text-[#0F2744]">
                  {`${items.length}`.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])}
                </strong>{" "}
                ক্যাটাগরি প্রদর্শিত হচ্ছে
              </>
            ) : (
              <>
                Showing <strong className="text-[#0F2744]">{filtered.length}</strong> of{" "}
                <strong className="text-[#0F2744]">{items.length}</strong> discovery categories
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
          {HUB_GROUPS.map((grp) => {
            const isActive = activeGroup === grp.id;
            const grpTouchKey = `hub-grp:${grp.id}`;
            const grpTouched = isTouched(grpTouchKey);
            const label =
              language === "hi"
                ? grp.labelHi
                : language === "bn"
                ? grp.labelBn
                : grp.labelEn;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => setActiveGroup(grp.id)}
                {...getTouchProps(grpTouchKey)}
                className={`min-h-[36px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-0.5 hover:scale-[1.02] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-sm active:-translate-y-0.5 active:scale-[1.02] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 ${
                  grpTouched
                    ? "relative z-10 -translate-y-0.5 scale-[1.02] ring-2 ring-[#1D4ED8]/35 shadow-sm"
                    : ""
                } ${
                  isActive
                    ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                    : grpTouched
                    ? "border-[#1D4ED8] bg-[#F5F9FF] text-[#1D4ED8]"
                    : "border-slate-200 bg-slate-50 text-[#0F2744] hover:bg-[#F5F9FF]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-[#0F2744]">
            {ui.categories.noCategoriesMatch}
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {ui.categories.emptyFilterBody}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveGroup("all");
              }}
              className="min-h-[40px] rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              {ui.categories.showAllCategoriesBtn}
            </button>
            <Link
              href="/schemes"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300"
            >
              {ui.categories.allSchemesLink}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(({ category: cat, matchedCount, previewSchemes }) => {
            const touchKey = `hub:${cat.slug}`;
            const cardTouched = isTouched(touchKey);
            return (
            <article
              key={cat.slug}
              {...getTouchProps(touchKey)}
              className={`group rounded-xl border bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-1 hover:scale-[1.01] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-lg hover:shadow-blue-900/10 active:-translate-y-1 active:scale-[1.01] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/30 active:shadow-lg active:shadow-blue-900/10 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/25 ${
                cardTouched
                  ? "relative z-10 -translate-y-1.5 scale-[1.015] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/35 shadow-lg shadow-blue-900/15"
                  : "border-slate-200"
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-100 group-hover:border-[#1D4ED8] group-hover:bg-[#1D4ED8] group-hover:text-white group-active:border-[#1D4ED8] group-active:bg-[#1D4ED8] group-active:text-white ${
                        cardTouched
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                          : "border-blue-100 bg-[#F5F9FF] text-[#1D4ED8]"
                      }`}
                    >
                      <CategoryIcon name={cat.icon_name} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[#0F2744] leading-snug">
                        <Link
                          href={`/categories/${cat.slug}`}
                          className={`transition-colors duration-100 group-hover:text-[#1D4ED8] ${
                            cardTouched ? "text-[#1D4ED8]" : ""
                          }`}
                        >
                          {cat.title}
                        </Link>
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                        {cat.audience}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#1D4ED8] tabular-nums shrink-0 pt-0.5">
                    {matchedCount} {ui.categories.schemesIndexed}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {cat.description}
                </p>

                {/* Subcategory Quick Links */}
                {cat.subcategories.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {ui.categories.subcategoriesLabel} ({cat.subcategories.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.subcategories.slice(0, 4).map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`/categories/${cat.slug}?sub=${sub.slug}`}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF] hover:text-[#1D4ED8] transition-colors"
                        >
                          {sub.title}
                        </Link>
                      ))}
                      {cat.subcategories.length > 4 && (
                        <Link
                          href={`/categories/${cat.slug}`}
                          className="rounded-md px-2 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                        >
                          {translate("common.moreCount", {
                            count: cat.subcategories.length - 4,
                          })}
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {/* Sample Matched Schemes */}
                {previewSchemes.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {ui.categories.keyProgramsLabel}
                    </p>
                    <ul className="space-y-1">
                      {previewSchemes.slice(0, 2).map((s) => (
                        <li key={s.scheme_id} className="truncate text-xs">
                          <Link
                            href={`/schemes/${s.slug}`}
                            className="text-slate-700 hover:text-[#1D4ED8] hover:underline font-medium"
                          >
                            {s.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <Link
                  href="/eligibility"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#1D4ED8]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {ui.categories.checkEligibilityBtn}
                </Link>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap"
                >
                  <span>{ui.categories.exploreCategory}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
