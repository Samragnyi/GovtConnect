"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { WhatIsGovtConnectSection } from "@/components/WhatIsGovtConnectSection";
import {
  localizeOption,
  localizeScheme,
  localizeStateName,
} from "@/lib/locales/helpers";
import { evaluateSchemeSearch } from "@/lib/scheme-search";

interface QuickCategoryCard {
  id: string;
  label: string;
  labelHi: string;
  labelBn: string;
  description: string;
  descriptionHi: string;
  descriptionBn: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchCount: (schemes: Scheme[]) => number;
}

const QUICK_CATEGORIES: QuickCategoryCard[] = [
  {
    id: "students",
    label: "Students and Education",
    labelHi: "विद्यार्थी एवं शिक्षा",
    labelBn: "শিক্ষার্থী ও শিক্ষা",
    description: "Scholarships, student credit cards, and academic stipends",
    descriptionHi: "छात्रवृत्ति, छात्र क्रेडिट कार्ड और शैक्षिक सहायता",
    descriptionBn: "বৃত্তি, স্টুডেন্ট ক্রেডিট কার্ড এবং শিক্ষামূলক অনুদান",
    href: "/categories/scholarships",
    icon: GraduationCap,
    matchCount: (s) => s.filter((x) => x.category === "scholarships").length,
  },
  {
    id: "women",
    label: "Women and Girls",
    labelHi: "महिलाएं एवं बालिकाएं",
    labelBn: "নারী ও কন্যাশিশু কল্যাণ",
    description: "Direct transfers, girl-child education, and marriage grants",
    descriptionHi: "प्रत्यक्ष वित्तीय सहायता, बालिका शिक्षा और विवाह अनुदान",
    descriptionBn: "সরাসরি আর্থিক সহায়তা, কন্যাশিশু শিক্ষা ও বিবাহ অনুদান",
    href: "/categories/women-girls",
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
    labelHi: "वरिष्ठ नागरिक",
    labelBn: "প্রবীণ নাগরিক",
    description: "Old-age pensions and senior healthcare protection",
    descriptionHi: "वृद्धावस्था पेंशन और वरिष्ठ स्वास्थ्य सुरक्षा",
    descriptionBn: "বার্ধক্য পেনশন ও প্রবীণ স্বাস্থ্য সুরক্ষা",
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
    label: "Farmers and Agriculture",
    labelHi: "किसान एवं कृषि",
    labelBn: "কৃষক ও কৃষি",
    description: "Crop-cycle financial support and agricultural assurance",
    descriptionHi: "फसल-चक्र वित्तीय सहायता और कृषि सुरक्षा योजनाएं",
    descriptionBn: "ফসল-চক্র আর্থিক সহায়তা ও কৃষি সুরক্ষা প্রকল্প",
    href: "/categories/farmers",
    icon: Sprout,
    matchCount: (s) => s.filter((x) => x.category === "farmers").length,
  },
  {
    id: "employment",
    label: "Youth and Employment",
    labelHi: "युवा एवं रोजगार",
    labelBn: "যুবসমাজ ও কর্মসংস্থান",
    description: "Vocational skilling, job training, and placement links",
    descriptionHi: "व्यावसायिक प्रशिक्षण, कौशल विकास और रोजगार सहायता",
    descriptionBn: "বৃত্তিমূলক প্রশিক্ষণ, দক্ষতা উন্নয়ন ও কর্মসংস্থান সহায়তা",
    href: "/categories/employment-skills",
    icon: Briefcase,
    matchCount: (s) =>
      s.filter((x) => x.category === "employment-skills").length,
  },
  {
    id: "healthcare",
    label: "Healthcare and Medical Assistance",
    labelHi: "स्वास्थ्य सेवा एवं चिकित्सा सहायता",
    labelBn: "স্বাস্থ্যসেবা ও চিকিৎসা সুরক্ষা",
    description: "Cashless hospitalization cover and family health cards",
    descriptionHi: "कैशलेस अस्पताल उपचार और पारिवारिक स्वास्थ्य कार्ड",
    descriptionBn: "নগদবিহীন হাসপাতালে চিকিৎসা ও পারিবারিক স্বাস্থ্য কার্ড",
    href: "/categories/healthcare",
    icon: Stethoscope,
    matchCount: (s) => s.filter((x) => x.category === "healthcare").length,
  },
  {
    id: "disability",
    label: "Persons with Disabilities",
    labelHi: "दिव्यांगजन सहायता",
    labelBn: "প্রতিবন্ধী সহায়তা",
    description: "UDID cards, assistive devices, and monthly pensions",
    descriptionHi: "UDID कार्ड, सहायक उपकरण और मासिक दिव्यांग पेंशन",
    descriptionBn: "UDID কার্ড, সহায়ক সরঞ্জাম ও মাসিক প্রতিবন্ধী ভাতা",
    href: "/categories/disability",
    icon: Accessibility,
    matchCount: (s) => s.filter((x) => x.category === "disability").length,
  },
  {
    id: "housing",
    label: "Housing and Infrastructure",
    labelHi: "आवास एवं अवसंरचना",
    labelBn: "আবাসন ও পরিকাঠামো সহায়তা",
    description: "Urban and rural housing subsidies for families",
    descriptionHi: "परिवारों के लिए शहरी और ग्रामीण पक्का आवास अनुदान",
    descriptionBn: "পরিবারের জন্য শহর ও গ্রামীণ পাকা আবাসন অনুদান",
    href: "/categories/housing-finance",
    icon: Home,
    matchCount: (s) => s.filter((x) => x.category === "housing-finance").length,
  },
  {
    id: "entrepreneurs",
    label: "Entrepreneurs and Small Businesses",
    labelHi: "उद्यमी एवं छोटे व्यवसाय",
    labelBn: "উদ্যোক্তা ও ক্ষুদ্র ব্যবসা",
    description: "Collateral-free micro-enterprise loans and SHG support",
    descriptionHi: "बिना गारंटी सूक्ष्म व्यवसाय ऋण और स्वयं सहायता समूह सहायता",
    descriptionBn: "জামানতবিহীন ক্ষুদ্র ব্যবসা ঋণ ও স্বনির্ভর গোষ্ঠী সহায়তা",
    href: "/categories/entrepreneurs-msme",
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
    labelHi: "बच्चे एवं परिवार",
    labelBn: "শিশু ও পরিবার",
    description: "Schoolgirl incentives, family welfare, and maternal aid",
    descriptionHi: "छात्रा प्रोत्साहन, परिवार कल्याण और मातृ सहायता",
    descriptionBn: "ছাত্রী উৎসাহ ভাতা, পরিবার কল্যাণ ও মাতৃত্বকালীন সহায়তা",
    href: "/categories/children-families",
    icon: Baby,
    matchCount: (s) => s.filter((x) => x.category === "women-child").length,
  },
];

export function HomePageClient({
  schemes,
  serviceCenters,
  categoryCounts,
}: {
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
  categoryCounts?: Record<string, number>;
}) {
  const router = useRouter();
  const { t, ui, language } = useApp();
  const pick = (en: string, hiText: string, bnText: string) =>
    language === "hi" ? hiText : language === "bn" ? bnText : en;
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [touchedCategoryId, setTouchedCategoryId] = useState<string | null>(null);
  const touchResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (touchResetTimerRef.current) {
        clearTimeout(touchResetTimerRef.current);
      }
    };
  }, []);

  const searchSuggestions = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return [];
    return schemes
      .map((s) => ({ scheme: s, match: evaluateSchemeSearch(s, q) }))
      .filter((x) => x.match.matched)
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 5)
      .map((x) => localizeScheme(x.scheme, language));
  }, [query, schemes, language]);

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
                className="font-display font-bold tracking-tight text-[#0F2744] text-balance leading-[1.16]"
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
                  aria-label={pick(
                    "Search government schemes",
                    "सरकारी योजनाएं खोजें",
                    "সরকারি প্রকল্প অনুসন্ধান করুন"
                  )}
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
                      aria-label={t.hero.searchPlaceholder}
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
                            {localizeStateName(item.state_coverage, language)} ·{" "}
                            {item.department}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#1D4ED8] shrink-0">
                          {pick("View →", "देखें →", "দেখুন →")}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>{pick("Popular searches:", "लोकप्रिय खोजें:", "জনপ্রিয় অনুসন্ধান:")}</span>
                  <Link
                    href="/schemes?q=scholarship"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    {pick("Scholarships", "छात्रवृत्ति", "বৃত্তি")}
                  </Link>
                  <Link
                    href="/schemes?q=Swasthya%20Sathi"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    {pick("Swasthya Sathi", "स्वास्थ्य साथी", "স্বাস্থ্য সাথী")}
                  </Link>
                  <Link
                    href="/schemes?q=PM-KISAN"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    {pick("PM-KISAN", "पीएम-किसान (PM-KISAN)", "পিএম-কিসান (PM-KISAN)")}
                  </Link>
                  <Link
                    href="/schemes?q=pension"
                    className="text-slate-700 hover:text-[#1D4ED8] hover:underline"
                  >
                    {pick("Senior Pension", "वरिष्ठ पेंशन", "প্রবীণ পেনশন")}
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
                {pick(
                  "Indexed Government Schemes",
                  "सूचीबद्ध सरकारी योजनाएं",
                  "নথিভুক্ত সরকারি প্রকল্প"
                )}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                {pick(String(schemes.length), "१६", "১৬")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                {pick(
                  "States & Union Territories",
                  "राज्य और केंद्र शासित प्रदेश",
                  "রাজ্য ও কেন্দ্রশাসিত অঞ্চল"
                )}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                {pick("28 + 8", "२८ + ८", "২৮ + ৮")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                {pick(
                  "West Bengal Pilot Districts",
                  "पश्चिम बंगाल पायलट जिले",
                  "পশ্চিমবঙ্গ পাইলট জেলা"
                )}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                {pick("23", "२३", "২৩")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                {pick(
                  "Public Facilitation Centres",
                  "जन सुविधा केंद्र",
                  "জনসহায়তা কেন্দ্র"
                )}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0F2744] tabular-nums">
                {pick(String(serviceCenters.length), "२३+", "২৩+")}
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
            {ui.homepage.browseCategoriesBtn}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {QUICK_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = categoryCounts?.[cat.id] ?? cat.matchCount(schemes);
            const isTouched = touchedCategoryId === cat.id;
            return (
              <Link
                key={cat.id}
                href={cat.href}
                onPointerDown={(e) => {
                  if (e.pointerType === "touch" || e.pointerType === "pen") {
                    if (touchResetTimerRef.current) {
                      clearTimeout(touchResetTimerRef.current);
                    }
                    setTouchedCategoryId(cat.id);
                  }
                }}
                onPointerUp={() => {
                  if (touchedCategoryId === cat.id) {
                    if (touchResetTimerRef.current) {
                      clearTimeout(touchResetTimerRef.current);
                    }
                    touchResetTimerRef.current = setTimeout(
                      () => setTouchedCategoryId(null),
                      220
                    );
                  }
                }}
                onPointerCancel={() => setTouchedCategoryId(null)}
                onPointerLeave={() => setTouchedCategoryId(null)}
                className={`group flex flex-col justify-between rounded-xl border bg-white p-5 min-h-[140px] touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-200 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-1 hover:scale-[1.015] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-lg hover:shadow-blue-900/10 active:-translate-y-1 active:scale-[1.015] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/30 active:shadow-lg active:shadow-blue-900/10 focus-visible:outline-none focus-visible:-translate-y-1 focus-visible:scale-[1.015] focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 focus-visible:shadow-lg focus-visible:shadow-blue-900/10 ${
                  isTouched
                    ? "-translate-y-1 scale-[1.015] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/30 shadow-lg shadow-blue-900/10"
                    : "border-slate-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-200 group-hover:bg-[#1D4ED8] group-hover:text-white group-active:bg-[#1D4ED8] group-active:text-white group-focus-visible:bg-[#1D4ED8] group-focus-visible:text-white ${
                        isTouched
                          ? "bg-[#1D4ED8] text-white"
                          : "bg-[#EFF6FF] text-[#1D4ED8]"
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {language === "hi"
                        ? `${count}`.replace(/\d/g, (d) => "०१२३४५६७८९"[+d])
                        : language === "bn"
                        ? `${count}`.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])
                        : count}{" "}
                      {pick(
                        count === 1 ? "scheme" : "schemes",
                        count === 1 ? "योजना" : "योजनाएं",
                        "টি প্রকল্প"
                      )}
                    </span>
                  </div>
                  <h3
                    className={`text-base font-bold transition-colors duration-200 group-hover:text-[#1D4ED8] group-active:text-[#1D4ED8] group-focus-visible:text-[#1D4ED8] ${
                      isTouched ? "text-[#1D4ED8]" : "text-[#0F2744]"
                    }`}
                  >
                    {pick(cat.label, cat.labelHi, cat.labelBn)}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {pick(cat.description, cat.descriptionHi, cat.descriptionBn)}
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
                  {pick("01.", "०१.", "০১.")}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0F2744]">
                  {ui.homepage.stepOneTitle}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.stepOneBody}
                </p>
              </div>
              <Link
                href="/eligibility"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                {ui.homepage.startEligibilityBtn}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col justify-between border-t-2 border-slate-300 pt-5">
              <div>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  {pick("02.", "०२.", "০২.")}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0F2744]">
                  {ui.homepage.stepTwoTitle}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.stepTwoBody}
                </p>
              </div>
              <Link
                href="/schemes"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                {t.hero.secondaryCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col justify-between border-t-2 border-slate-300 pt-5">
              <div>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  {pick("03.", "०३.", "০৩.")}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0F2744]">
                  {ui.homepage.stepThreeTitle}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.stepThreeBody}
                </p>
              </div>
              <Link
                href="/services"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                {ui.homepage.browseServicesBtn}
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
            {t.hero.secondaryCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredSchemes.map((rawScheme) => {
            const scheme = localizeScheme(rawScheme, language);
            const statusLabel =
              rawScheme.verification_status === "verified_official"
                ? ui.common.verifiedReference
                : ui.common.demoSample;
            const levelLabel = localizeOption(
              "governmentLevel",
              rawScheme.government_level,
              language
            );
            const stateLabel = localizeStateName(
              rawScheme.state_coverage,
              language
            );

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
                    <span>{levelLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{stateLabel}</span>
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
                        {pick("Benefit summary", "लाभ सारांश", "সুবিধার সারসংক্ষেপ")}
                      </dt>
                      <dd className="text-slate-800 mt-0.5 leading-snug">
                        {scheme.financial_assistance}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">
                        {pick("Eligible audience", "पात्र लाभार्थी", "যোগ্য উপভোক্তা")}
                      </dt>
                      <dd className="text-slate-700 mt-0.5">
                        {scheme.target_beneficiaries.join(", ")}
                      </dd>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          {pick("State coverage", "राज्य कवरेज", "রাজ্য পরিধি")}
                        </dt>
                        <dd className="text-slate-700 mt-0.5">{stateLabel}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-slate-500">
                          {pick("Official source", "आधिकारिक स्रोत", "সরকারি উৎস")}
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
                    {ui.common.viewDetails}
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
              {pick(
                "View verification log & sources",
                "सत्यापन लॉग और आधिकारिक स्रोत देखें",
                "যাচাইকরণ লগ ও সরকারি উৎস দেখুন"
              )}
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
                  {ui.homepage.updatesBadgeRecent}
                </div>
                <ul className="divide-y divide-slate-200">
                  {recentlyVerified.map((raw) => {
                    const s = localizeScheme(raw, language);
                    return (
                      <li key={s.scheme_id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href={`/schemes/${s.slug}`}
                          className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] block"
                        >
                          {s.name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          {ui.common.reviewed} {s.last_verified_date} ·{" "}
                          {localizeStateName(raw.state_coverage, language)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Active / New Announcements */}
              <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] p-6">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F2744] mb-4">
                  <FileCheck2
                    className="h-4 w-4 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  {ui.homepage.updatesBadgeSchedule}
                </div>
                <ul className="divide-y divide-slate-200">
                  {ongoingAnnouncements.map((raw) => {
                    const s = localizeScheme(raw, language);
                    return (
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
                    );
                  })}
                </ul>
              </div>

              {/* Approaching Deadlines / Schedule Watch */}
              <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] p-6">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F2744] mb-4">
                  <CalendarClock
                    className="h-4 w-4 text-amber-700"
                    aria-hidden="true"
                  />
                  {ui.homepage.updatesBadgeDeadline}
              </div>
              <ul className="divide-y divide-slate-200">
                {deadlineWatch.map((raw) => {
                  const s = localizeScheme(raw, language);
                  return (
                    <li key={s.scheme_id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/schemes/${s.slug}`}
                        className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] block"
                      >
                        {s.name}
                      </Link>
                      <p className="mt-1 text-xs text-slate-600">{s.deadline}</p>
                    </li>
                  );
                })}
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
                {pick(
                  "About GovtConnect & Public Trust",
                  "GovtConnect परिचय एवं जन-विश्वास",
                  "GovtConnect সম্পর্কে ও জন-আস্থা"
                )}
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
                  {ui.footer.officialSources}
                </Link>
                <Link
                  href="/support"
                  className="inline-flex min-h-[42px] items-center rounded-lg px-4 py-2 text-sm font-semibold text-[#1D4ED8] hover:underline"
                >
                  {pick(
                    "Report a Correction →",
                    "सुधार की रिपोर्ट करें →",
                    "সংশোধনের অভিযোগ জানান →"
                  )}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  {ui.homepage.trustCheck1Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.trustCheck1Desc}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  {ui.homepage.trustCheck2Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.trustCheck2Desc}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  {ui.homepage.trustCheck3Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.trustCheck3Desc}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-bold text-[#0F2744]">
                  {ui.homepage.trustCheck4Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {ui.homepage.trustCheck4Desc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. WHAT IS GOVTCONNECT Q & A SECTION */}
      <WhatIsGovtConnectSection />
    </div>
  );
}
