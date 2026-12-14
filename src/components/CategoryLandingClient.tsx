"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  FolderOpen,
  HelpCircle,
  Info,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { DiscoveryCategory, Scheme } from "@/lib/types";
import { matchSchemesToCategory } from "@/lib/constants/discovery-categories";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CategoryIllustration } from "@/components/CategoryIllustration";
import { SchemeExplorerClient } from "@/components/SchemeExplorerClient";
import { useApp } from "@/components/AppProvider";
import {
  localizeDiscoveryCategory,
  localizeScheme,
} from "@/lib/locales/helpers";
import { DISCOVERY_CATEGORIES_HI } from "@/lib/locales/catalog-services-hi";
import { DISCOVERY_CATEGORIES_BN } from "@/lib/locales/catalog-categories-bn";

export interface RelatedCategorySummary {
  slug: string;
  title: string;
  short_title: string;
  description: string;
  icon_name: string;
  matchedCount: number;
}

export function CategoryLandingClient({
  category: initialCategory,
  matchedSchemes: initialMatchedSchemes,
  relatedCategories: initialRelatedCategories,
  initialSubSlug,
}: {
  category: DiscoveryCategory;
  matchedSchemes: Scheme[];
  relatedCategories: RelatedCategorySummary[];
  initialSubSlug?: string;
}) {
  const pathname = usePathname();
  const { language, ui, translate } = useApp();

  const category = useMemo(
    () => localizeDiscoveryCategory(initialCategory, language),
    [initialCategory, language]
  );

  const matchedSchemes = useMemo(
    () => initialMatchedSchemes.map((s) => localizeScheme(s, language)),
    [initialMatchedSchemes, language]
  );

  const relatedCategories = useMemo(
    () =>
      initialRelatedCategories.map((rel) => {
        const patch =
          language === "hi"
            ? DISCOVERY_CATEGORIES_HI[rel.slug]
            : language === "bn"
            ? DISCOVERY_CATEGORIES_BN[rel.slug]
            : undefined;
        if (patch) {
          return {
            ...rel,
            title: patch.title,
            short_title: patch.short_title,
            description: patch.description,
          };
        }
        return rel;
      }),
    [initialRelatedCategories, language]
  );

  const validInitialSub =
    initialSubSlug &&
    category.subcategories.some((sc) => sc.slug === initialSubSlug)
      ? initialSubSlug
      : "all";

  const [selectedSubSlug, setSelectedSubSlug] = useState<string>(validInitialSub);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    const syncFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const subParam = sp.get("sub");
      if (subParam && category.subcategories.some((sc) => sc.slug === subParam)) {
        setSelectedSubSlug(subParam);
      } else {
        setSelectedSubSlug("all");
      }
    };
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [category.subcategories]);

  function handleSelectSubcategory(nextSlug: string) {
    setSelectedSubSlug(nextSlug);
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (nextSlug === "all") {
        sp.delete("sub");
      } else {
        sp.set("sub", nextSlug);
      }
      sp.delete("page");
      const qs = sp.toString();
      const nextUrl = qs ? `${pathname}?${qs}` : pathname;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }

  const subcategoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const sub of initialCategory.subcategories) {
      map[sub.slug] = matchSchemesToCategory(
        initialMatchedSchemes,
        initialCategory,
        sub.slug
      ).length;
    }
    return map;
  }, [initialMatchedSchemes, initialCategory]);

  const activeSubcategory = useMemo(
    () =>
      selectedSubSlug === "all"
        ? null
        : category.subcategories.find((s) => s.slug === selectedSubSlug) ?? null,
    [category.subcategories, selectedSubSlug]
  );

  const visibleRawSchemes = useMemo(() => {
    if (selectedSubSlug === "all") return initialMatchedSchemes;
    return matchSchemesToCategory(
      initialMatchedSchemes,
      initialCategory,
      selectedSubSlug
    );
  }, [initialMatchedSchemes, initialCategory, selectedSubSlug]);

  // Aggregate unique required documents across category essentials + matched schemes
  const aggregatedDocuments = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ name: string; note?: string; mandatory?: boolean }> = [];

    for (const doc of category.essential_documents) {
      const clean = doc.trim();
      if (!clean) continue;
      seen.add(clean.toLowerCase());
      list.push({ name: clean, mandatory: true });
    }

    for (const s of matchedSchemes) {
      for (const doc of s.required_documents) {
        const key = doc.name.trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        list.push({
          name: doc.name,
          note: doc.issuingAuthority
            ? translate("categories.issuedByTemplate", {
                authority: doc.issuingAuthority,
              })
            : undefined,
          mandatory: doc.mandatory,
        });
      }
    }

    return list.slice(0, 12);
  }, [category.essential_documents, matchedSchemes, translate]);

  // Deduplicate official sources & URLs from matched schemes
  const officialSources = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{
      source: string;
      url: string | null;
      department: string;
      schemeName: string;
      schemeSlug: string;
      verificationStatus: Scheme["verification_status"];
      lastVerified: string | null;
    }> = [];

    for (const s of matchedSchemes) {
      const key = `${s.official_source}::${s.official_url || ""}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        source: s.official_source,
        url: s.official_url,
        department: s.department,
        schemeName: s.name,
        schemeSlug: s.slug,
        verificationStatus: s.verification_status,
        lastVerified: s.last_verified_date,
      });
    }

    return out;
  }, [matchedSchemes]);

  const financialHighlights = useMemo(
    () =>
      matchedSchemes
        .filter((s) => Boolean(s.financial_assistance))
        .slice(0, 5)
        .map((s) => ({
          scheme_id: s.scheme_id,
          slug: s.slug,
          name: s.name,
          financial_assistance: s.financial_assistance,
        })),
    [matchedSchemes]
  );

  const faqsToShow =
    category.faqs.length > 0
      ? category.faqs
      : [
          {
            question: translate("categories.defaultFaqQTemplate", {
              title: category.title,
            }),
            answer: ui.categories.defaultFaqA,
          },
        ];

  return (
    <div className="space-y-8">
      {/* 1. Category Hero with Title, Intro, and Illustration */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F9FF] border border-blue-100 text-[#1D4ED8]">
                <CategoryIcon name={category.icon_name} className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  {ui.categories.citizenDiscoveryKicker}
                </p>
                <p className="text-xs text-slate-500">
                  {ui.categories.targetBeneficiariesPrefix} {category.audience}
                </p>
              </div>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744] leading-tight">
              {category.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {category.intro || category.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/eligibility"
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{ui.categories.eligibilityCta}</span>
              </Link>
              <a
                href="#category-schemes-directory"
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F2744] hover:border-blue-300"
              >
                <span className="tabular-nums">
                  {translate("categories.browseRelevantSchemes", {
                    count: matchedSchemes.length,
                    noun:
                      matchedSchemes.length === 1
                        ? ui.schemes.schemeSingular
                        : ui.schemes.schemePlural,
                  })}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex lg:justify-end">
            <CategoryIllustration
              illustrationKey={category.illustration_key}
              title={category.title}
              className="w-full max-w-[380px]"
            />
          </div>
        </div>
      </section>

      {/* 2. Category Overview & Available Government Benefits */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Info className="h-4 w-4" aria-hidden="true" />
            <h2>{ui.categories.categoryOverviewHeading}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {category.overview || category.description}
          </p>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <h2>{ui.categories.benefitsHeading}</h2>
          </div>
          {category.available_benefits.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700">
              {category.available_benefits.map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">{category.description}</p>
          )}
        </div>
      </section>

      {/* 3. Interactive Subcategory Explorer + Relevant Schemes Search & Filters */}
      <section id="category-schemes-directory" className="space-y-5 scroll-mt-24">
        {category.subcategories.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2744] flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>
                    {translate("categories.exploreSubcategoriesHeading", {
                      title: category.short_title,
                    })}
                  </span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {ui.categories.exploreSubcategoriesSubtitle}
                </p>
              </div>
              {selectedSubSlug !== "all" && (
                <button
                  type="button"
                  onClick={() => handleSelectSubcategory("all")}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline self-start sm:self-center cursor-pointer"
                >
                  {translate("categories.showAllCategorySchemes", {
                    title: category.short_title,
                    count: matchedSchemes.length,
                  })}
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label={translate("categories.subcategoriesTabAria", {
                title: category.short_title,
              })}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedSubSlug === "all"}
                onClick={() => handleSelectSubcategory("all")}
                className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  selectedSubSlug === "all"
                    ? "border-[#1D4ED8] bg-[#F5F9FF]"
                    : "border-slate-200 bg-white hover:border-blue-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F2744]">
                    {translate("categories.allSubPrefix", {
                      title: category.short_title,
                    })}
                  </span>
                  <span className="text-xs font-semibold text-[#1D4ED8] tabular-nums">
                    {matchedSchemes.length}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">
                  {translate("categories.allSubDescTemplate", {
                    title: category.title,
                  })}
                </p>
              </button>

              {category.subcategories.map((sub) => {
                const isSelected = selectedSubSlug === sub.slug;
                const count = subcategoryCounts[sub.slug] ?? 0;
                return (
                  <button
                    key={sub.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSubcategory(sub.slug)}
                    className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[#1D4ED8] bg-[#F5F9FF]"
                        : "border-slate-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F2744]">
                        {sub.title}
                      </span>
                      <span className="text-xs font-semibold text-[#1D4ED8] tabular-nums">
                        {count}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">
                      {sub.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeSubcategory && (
              <div className="rounded-lg border border-blue-100 bg-[#F5F9FF] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0F2744]">
                    {ui.categories.activeSubcategoryLabel} {activeSubcategory.title}
                  </p>
                  <p className="text-xs text-slate-600">
                    {activeSubcategory.description}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                  {translate(
                    visibleRawSchemes.length === 1
                      ? "categories.matchedCountSingular"
                      : "categories.matchedCountPlural",
                    { count: visibleRawSchemes.length }
                  )}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#0F2744]">
              {activeSubcategory
                ? translate("categories.relevantSchemesTitleSub", {
                    title: activeSubcategory.title,
                  })
                : translate("categories.relevantSchemesTitleCat", {
                    title: category.title,
                  })}
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {translate(
                visibleRawSchemes.length === 1
                  ? "categories.programsListedSingular"
                  : "categories.programsListedPlural",
                { count: visibleRawSchemes.length }
              )}
            </span>
          </div>

          {visibleRawSchemes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <p className="font-display text-base font-bold text-[#0F2744]">
                {translate("categories.noSeededSubTitle", {
                  title: activeSubcategory?.title || category.title,
                })}
              </p>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                {translate("categories.noSeededSubBody", {
                  title: category.short_title,
                })}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {selectedSubSlug !== "all" && (
                  <button
                    type="button"
                    onClick={() => handleSelectSubcategory("all")}
                    className="min-h-[40px] rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
                  >
                    {translate("categories.viewAllCategorySchemesBtn", {
                      count: matchedSchemes.length,
                      title: category.short_title,
                    })}
                  </button>
                )}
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
            <SchemeExplorerClient
              key={selectedSubSlug}
              initialSchemes={visibleRawSchemes}
              initialFilters={{}}
              hideCategoryFilter={true}
            />
          )}
        </div>
      </section>

      {/* 4. Eligibility Conditions & Financial Assistance */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <h2>{ui.categories.eligibilityHeading}</h2>
          </div>
          {category.eligibility_conditions.length > 0 ? (
            <ul className="space-y-2.5 text-sm text-slate-700">
              {category.eligibility_conditions.map((cond, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                  <span>{cond}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">
              {ui.categories.reviewEligibilityRuleNote}
            </p>
          )}
          <div className="pt-2 border-t border-slate-100">
            <Link
              href="/eligibility"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              <span>{ui.categories.runGuidedAssessment}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Banknote className="h-4 w-4" aria-hidden="true" />
            <h2>{ui.categories.financialAssistanceHeading}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {category.financial_assistance_summary}
          </p>
          {financialHighlights.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {ui.categories.typicalAssistanceHeading}
              </p>
              <ul className="space-y-2">
                {financialHighlights.map((item) => (
                  <li
                    key={item.scheme_id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <Link
                      href={`/schemes/${item.slug}`}
                      className="font-semibold text-[#0F2744] hover:text-[#1D4ED8] hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-slate-600">
                      {item.financial_assistance}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* 5. Required Documents & Official Application Sources */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              <h2>{ui.categories.documentsHeading}</h2>
            </div>
            <Link
              href="/documents"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              {ui.categories.openDocChecklistArrow}
            </Link>
          </div>
          <p className="text-xs text-slate-600">
            {ui.categories.standardProofsNote}
          </p>
          <ul className="space-y-2">
            {aggregatedDocuments.map((doc, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs text-[#0F2744]"
              >
                <FolderOpen
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">{doc.name}</p>
                  {doc.note && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{doc.note}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <h2>{ui.categories.officialSourcesHeading}</h2>
          </div>
          <p className="text-xs text-slate-600">
            {ui.categories.officialSourcesIntro}
          </p>

          {officialSources.length > 0 ? (
            <ul className="space-y-2.5">
              {officialSources.map((src, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-slate-200 p-3 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F2744]">
                        {src.source}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {src.department}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-600 shrink-0">
                      {src.verificationStatus === "verified_official"
                        ? ui.categories.sourceVerifiedOfficial
                        : ui.categories.sourceReferenceRecord}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <Link
                      href={`/schemes/${src.schemeSlug}`}
                      className="text-[#0F2744] hover:text-[#1D4ED8] hover:underline font-medium"
                    >
                      {ui.categories.usedByLabel} {src.schemeName}
                    </Link>
                    {src.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                      >
                        <span>{ui.categories.officialPortalShort}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">
              {ui.categories.visitServicesPrefix}{" "}
              <Link href="/services" className="text-[#1D4ED8] font-semibold hover:underline">
                {ui.categories.servicesLinkText}
              </Link>
              {ui.categories.servicesSuffix}
            </p>
          )}
        </div>
      </section>

      {/* 6. Frequently Asked Questions */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <h2>{ui.categories.faqHeading}</h2>
        </div>

        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {faqsToShow.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="py-3">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left py-1 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#0F2744]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed pr-6">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Related Categories */}
      {relatedCategories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#0F2744]">
              {ui.categories.relatedHeading}
            </h2>
            <Link
              href="/categories"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              {ui.categories.viewAllCategoriesArrow}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedCategories.map((rel) => (
              <Link
                key={rel.slug}
                href={`/categories/${rel.slug}`}
                className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F9FF] border border-blue-100 text-[#1D4ED8]">
                      <CategoryIcon name={rel.icon_name} className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[#1D4ED8] tabular-nums">
                      {rel.matchedCount} {ui.categories.schemesIndexed}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F2744]">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {rel.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8]">
                  <span>{ui.categories.exploreShort}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
