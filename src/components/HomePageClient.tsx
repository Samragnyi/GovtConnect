"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Accessibility,
  ArrowRight,
  Baby,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  Home,
  Search,
  ShieldCheck,
  Sprout,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import type { Scheme, ServiceCenter } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { HeroIllustration } from "@/components/HeroIllustration";
import { LifeStageDiscoverySection } from "@/components/LifeStageDiscoverySection";
import { StateDiscoverySection } from "@/components/StateDiscoverySection";

interface QuickCategoryCard {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchCount: (schemes: Scheme[]) => number;
}

const QUICK_CATEGORIES: QuickCategoryCard[] = [
  {
    id: "students",
    label: "Students",
    description: "Scholarships, student credit cards, and academic stipends",
    href: "/categories/scholarships",
    icon: GraduationCap,
    matchCount: (s) => s.filter((x) => x.category === "scholarships").length,
  },
  {
    id: "women",
    label: "Women",
    description: "Direct transfers, girl-child education, and marriage grants",
    href: "/schemes?gender=Female",
    icon: HeartHandshake,
    matchCount: (s) =>
      s.filter(
        (x) =>
          x.gender_requirement === "Female" || x.category === "women-child"
      ).length,
  },
  {
    id: "senior-citizens",
    label: "Senior Citizens",
    description: "Old-age pensions and senior healthcare protection",
    href: "/categories/senior-citizens",
    icon: UserCheck,
    matchCount: (s) =>
      s.filter(
        (x) =>
          x.category === "senior-citizens" ||
          x.target_beneficiaries.some((b) => /senior|70\+/i.test(b))
      ).length,
  },
  {
    id: "farmers",
    label: "Farmers",
    description: "Crop-cycle financial support and agricultural assurance",
    href: "/categories/farmers",
    icon: Sprout,
    matchCount: (s) => s.filter((x) => x.category === "farmers").length,
  },
  {
    id: "employment",
    label: "Employment",
    description: "Vocational skilling, job training, and placement links",
    href: "/categories/employment-skills",
    icon: Briefcase,
    matchCount: (s) =>
      s.filter((x) => x.category === "employment-skills").length,
  },
  {
    id: "healthcare",
    label: "Healthcare",
    description: "Cashless hospitalization cover and family health cards",
    href: "/categories/healthcare",
    icon: Stethoscope,
    matchCount: (s) => s.filter((x) => x.category === "healthcare").length,
  },
  {
    id: "disability",
    label: "Persons with Disabilities",
    description: "UDID cards, assistive devices, and monthly pensions",
    href: "/categories/disability",
    icon: Accessibility,
    matchCount: (s) => s.filter((x) => x.category === "disability").length,
  },
  {
    id: "housing",
    label: "Housing",
    description: "Urban and rural housing subsidies for families",
    href: "/categories/housing-finance",
    icon: Home,
    matchCount: (s) => s.filter((x) => x.category === "housing-finance").length,
  },
  {
    id: "entrepreneurs",
    label: "Entrepreneurs",
    description: "Collateral-free micro-enterprise loans and SHG support",
    href: "/schemes?occupation=Self-Employed",
    icon: Building2,
    matchCount: (s) =>
      s.filter(
        (x) =>
          /Self-Employed|entrepreneur|MUDRA|SHG/i.test(
            `${x.occupation_requirement} ${x.name} ${x.description}`
          )
      ).length,
  },
  {
    id: "children-families",
    label: "Children and Families",
    description: "Schoolgirl incentives, family welfare, and maternal aid",
    href: "/categories/women-child",
    icon: Baby,
    matchCount: (s) => s.filter((x) => x.category === "women-child").length,
  },
];

export function HomePageClient({
  schemes,
  serviceCenters,
}: {
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
}) {
  const router = useRouter();
  const { t } = useApp();
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const searchSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return schemes
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.financial_assistance.toLowerCase().includes(q) ||
          s.state_coverage.toLowerCase().includes(q) ||
          s.target_beneficiaries.some((b) => b.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [query, schemes]);

  const featuredSchemes = useMemo(() => {
    return [...schemes]
      .filter((s) => s.verification_status !== "unverified" && s.official_url)
      .sort((a, b) => {
        if (
          a.verification_status === "verified_official" &&
          b.verification_status !== "verified_official"
        ) {
          return -1;
        }
        if (
          b.verification_status === "verified_official" &&
          a.verification_status !== "verified_official"
        ) {
          return 1;
        }
        return (b.last_verified_date || "").localeCompare(
          a.last_verified_date || ""
        );
      })
      .slice(0, 6);
  }, [schemes]);

  const recentlyVerified = useMemo(() => {
    return [...schemes]
      .filter((s) => Boolean(s.last_verified_date))
      .sort((a, b) =>
        (b.last_verified_date || "").localeCompare(a.last_verified_date || "")
      )
      .slice(0, 4);
  }, [schemes]);

  const ongoingAnnouncements = useMemo(() => {
    return schemes
      .filter((s) => /ongoing|rolling|year-round/i.test(s.opening_date))
      .slice(0, 4);
  }, [schemes]);

  const deadlineWatch = useMemo(() => {
    return schemes
      .filter(
        (s) =>
          /30|60|marriage|varies|pending|annual/i.test(
            `${s.opening_date} ${s.deadline}`
          ) || s.verification_status === "unverified"
      )
      .slice(0, 4);
  }, [schemes]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(
      trimmed ? `/schemes?q=${encodeURIComponent(trimmed)}` : "/schemes"
    );
  }

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#1D4ED8]">
                {t.hero.kicker}
              </p>

              <h1
                className="font-display font-bold tracking-tight text-[#0F2744] text-balance leading-[1.12]"
                style={{ fontSize: "clamp(2.15rem, 3.8vw, 3.25rem)" }}
              >
                {t.hero.heading}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                {t.hero.subtitle}
              </p>

              {/* Prominent Scheme Search Bar */}
              <div className="relative max-w-2xl">
                <form
                  onSubmit={handleSearchSubmit}
                  role="search"
                  aria-label="Search government schemes"
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() =>
                        setTimeout(() => setSearchFocused(false), 180)
                      }
                      aria-label="Search by scheme name, benefit, or keyword"
                      placeholder={t.hero.searchPlaceholder}
                      className="w-full min-h-[48px] rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-3 text-sm text-[#0F2744] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[48px] inline-flex items-center justify-center rounded-lg bg-[#0F2744] px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.hero.searchButton}
                  </button>
                </form>

                {searchFocused && searchSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100">
                    {searchSuggestions.map((item) => (
                      <Link
                        key={item.scheme_id}
                        href={`/schemes/${item.slug}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F2744] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {item.state_coverage} · {item.department}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#1D4ED8] shrink-0">
                          View →
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Popular searches:</span>
                  <Link
                    href="/schemes?q=scholarship"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    Scholarships
                  </Link>
                  <Link
                    href="/schemes?q=Swasthya%20Sathi"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    Swasthya Sathi
                  </Link>
                  <Link
                    href="/schemes?q=PM-KISAN"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    PM-KISAN
                  </Link>
                  <Link
                    href="/schemes?q=pension"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    Senior Pension
                  </Link>
                </div>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/eligibility"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.primaryCta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/schemes"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.hero.secondaryCta}
                </Link>
              </div>
            </div>

            {/* Citizen-Focused Illustration */}
            <div className="lg:col-span-5 flex items-stretch">
              <HeroIllustration />
            </div>
          </div>

          {/* Grounded Full-Width Coverage Summary Strip */}
          <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-t border-slate-200 pt-6 gap-6">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Indexed Government Schemes
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                {schemes.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                States &amp; Union Territories
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                28 + 8
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                West Bengal Pilot Districts
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                23
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Public Facilitation Centres
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                {serviceCenters.length}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 2. QUICK ACCESS CATEGORIES (10 VISUAL CARDS) */}
      <section
        aria-labelledby="categories-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2
              id="categories-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
            >
              {t.sections.categoriesTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              {t.sections.categoriesSubtitle}
            </p>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
          >
            View all category guides
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {QUICK_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = cat.matchCount(schemes);
            return (
              <Link
                key={cat.id}
                href={cat.href}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#1D4ED8] min-h-[140px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {count} {count === 1 ? "scheme" : "schemes"}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F2744] group-hover:text-[#1D4ED8] transition-colors">
                    {cat.label}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2B. LIFE-STAGE SCHEME DISCOVERY */}
      <div className="border-t border-slate-200 bg-[#F7FAFC]">
        <LifeStageDiscoverySection schemes={schemes} />
      </div>

      {/* 3. HOW IT WORKS */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="border-y border-slate-200 bg-white py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2
              id="how-it-works-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
            >
              {t.sections.howItWorksTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              {t.sections.howItWorksSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col justify-between border-t-2 border-[#1D4ED8] pt-5">
              <div>
                <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                  01.
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0F2744]">
                  Tell us about yourself.
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Enter basic details such as your age, state, district, occupation, and annual household income—without sharing Aadhaar numbers or sensitive credentials.
                </p>
              </div>
              <Link
                href="/eligibility"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                Start Eligibility Check
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col justify-between border-t-2 border-slate-300 pt-5">
              <div>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  02.
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0F2744]">
                  Discover relevant government benefits.
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Review matched Central and State schemes with clear rule-by-rule criteria, financial assistance summaries, and side-by-side comparisons.
                </p>
              </div>
              <Link
                href="/schemes"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                Browse Scheme Directory
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col justify-between border-t-2 border-slate-300 pt-5">
              <div>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  03.
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0F2744]">
                  Learn how to apply through official channels.
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Prepare required certificates using our document checklist and apply directly via verified official portals or nearby Bangla Sahayata Kendras &amp; CSCs.
                </p>
              </div>
              <Link
                href="/services"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                Find Service Centres
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED GOVERNMENT SCHEMES */}
      <section
        aria-labelledby="featured-schemes-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2
              id="featured-schemes-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
            >
              {t.sections.featuredTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              {t.sections.featuredSubtitle}
            </p>
          </div>
          <Link
            href="/schemes"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Explore All Schemes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredSchemes.map((scheme) => {
            const statusLabel =
              scheme.verification_status === "verified_official"
                ? "Verified Official Source"
                : "Official Reference Record";

            return (
              <article
                key={scheme.scheme_id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="space-y-3">
                  {/* Quiet 1-line unboxed metadata */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-[#1D4ED8]">
                      {statusLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{scheme.government_level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{scheme.state_coverage}</span>
                  </div>

                  {/* Scheme Name */}
                  <h3 className="text-lg font-bold text-[#0F2744] leading-snug">
                    <Link
                      href={`/schemes/${scheme.slug}`}
                      className="hover:text-[#1D4ED8] transition-colors"
                    >
                      {scheme.name}
                    </Link>
                  </h3>

                  {/* Department */}
                  <p className="text-xs font-medium text-slate-600">
                    {scheme.department}
                  </p>

                  {/* Structured details list */}
                  <dl className="space-y-2 border-t border-slate-100 pt-3 text-xs sm:text-sm">
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">
                        Benefit summary
                      </dt>
                      <dd className="text-slate-800 mt-0.5 leading-snug">
                        {scheme.financial_assistance}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">
                        Eligible audience
                      </dt>
                      <dd className="text-slate-700 mt-0.5">
                        {scheme.target_beneficiaries.join(", ")}
                      </dd>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          State coverage
                        </dt>
                        <dd className="text-slate-700 mt-0.5">
                          {scheme.state_coverage}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          Official source
                        </dt>
                        <dd className="text-slate-700 mt-0.5 truncate">
                          {scheme.official_url ? (
                            <a
                              href={scheme.official_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                            >
                              {new URL(scheme.official_url).hostname.replace(
                                /^www\./,
                                ""
                              )}
                              <ExternalLink
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            scheme.official_source
                          )}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {scheme.scheme_id}
                  </span>
                  <Link
                    href={`/schemes/${scheme.slug}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                  >
                    View Details
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. STATE-BASED DISCOVERY */}
      <div className="border-t border-slate-200 bg-[#F7FAFC]">
        <StateDiscoverySection
          schemes={schemes}
          title={t.sections.stateDiscoveryTitle}
          subtitle={t.sections.stateDiscoverySubtitle}
        />
      </div>

      {/* 6. LATEST UPDATES */}
      <section
        aria-labelledby="latest-updates-heading"
        className="border-t border-slate-200 bg-white py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2
                id="latest-updates-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
              >
                {t.sections.updatesTitle}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
                {t.sections.updatesSubtitle}
              </p>
            </div>
            <Link
              href="/sources"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
            >
              View verification log &amp; sources
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recently Verified */}
            <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2744] mb-4">
                <CheckCircle2
                  className="h-4 w-4 text-emerald-700"
                  aria-hidden="true"
                />
                Recently Verified &amp; Reviewed
              </div>
              <ul className="divide-y divide-slate-200">
                {recentlyVerified.map((s) => (
                  <li key={s.scheme_id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/schemes/${s.slug}`}
                      className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] block"
                    >
                      {s.name}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      Reviewed {s.last_verified_date} · {s.state_coverage}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Active / New Announcements */}
            <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2744] mb-4">
                <FileCheck2
                  className="h-4 w-4 text-[#1D4ED8]"
                  aria-hidden="true"
                />
                Ongoing &amp; Rolling Enrollments
              </div>
              <ul className="divide-y divide-slate-200">
                {ongoingAnnouncements.map((s) => (
                  <li key={s.scheme_id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/schemes/${s.slug}`}
                      className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] block"
                    >
                      {s.name}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">
                      {s.opening_date}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Approaching Deadlines / Schedule Watch */}
            <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2744] mb-4">
                <CalendarClock
                  className="h-4 w-4 text-amber-700"
                  aria-hidden="true"
                />
                Deadline &amp; Window Watch
              </div>
              <ul className="divide-y divide-slate-200">
                {deadlineWatch.map((s) => (
                  <li key={s.scheme_id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/schemes/${s.slug}`}
                      className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] block"
                    >
                      {s.name}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">
                      {s.deadline}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 7. TRUST & ABOUT US SECTION */}
      <section
        id="about-us"
        aria-labelledby="trust-heading"
        className="border-t border-slate-200 bg-[#F7FAFC] py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                About GovtConnect &amp; Public Trust
              </div>
              <h2
                id="trust-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
              >
                {t.sections.trustTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {t.sections.trustSubtitle}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href="/sources"
                  className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
                >
                  Inspect Official Sources
                </Link>
                <Link
                  href="/support"
                  className="inline-flex min-h-[42px] items-center rounded-lg px-4 py-2 text-sm font-semibold text-[#1D4ED8] hover:underline"
                >
                  Report a Correction →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  Information Sourced from Official Portals
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Every scheme entry links directly to Central and State government portals (<code>.gov.in</code> / <code>.nic.in</code>) and records its review date and verification status.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  Eligibility Subject to Official Rules
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Our eligibility checker helps narrow down relevant programs, while final qualification always depends on official department guidelines and Government Orders.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  Applications Happen Through Official Channels
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  GovtConnect never submits applications on your behalf or collects fees. Citizens apply directly on official portals or authorized centres such as BSKs and CSCs.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  Independent Information Platform
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  GovtConnect is an independent civic guide not affiliated with any government ministry. We never ask for Aadhaar numbers, OTPs, or banking passwords.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
