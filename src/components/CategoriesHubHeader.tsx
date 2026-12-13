"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function CategoriesHubHeader({ count }: { count: number }) {
  const { language, ui } = useApp();

  return (
    <header className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {ui.categories.hubKicker}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744]">
          {ui.categories.hubTitle}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {language === "hi"
            ? `शिक्षा, महिला व बालिका, पुरुष, वरिष्ठ नागरिक, कृषि, रोजगार, स्वास्थ्य सेवा, दिव्यांगजन, आवास, एमएसएमई और ग्रामीण कल्याण से संबंधित ${count} समर्पित नागरिक श्रेणियों का अन्वेषण करें। प्रत्येक श्रेणी पृष्ठ उप-श्रेणियों, पात्रता नियमों, आवश्यक दस्तावेजों और सत्यापित आधिकारिक स्रोतों का पूरा विवरण देता है।`
            : language === "bn"
            ? `শিক্ষা, নারী ও শিশু, পুরুষ, প্রবীণ নাগরিক, কৃষি, কর্মসংস্থান, স্বাস্থ্যসেবা, বিশেষভাবে সক্ষম সহায়তা, আবাসন, MSME ও গ্রামীণ কল্যাণ সংক্রান্ত ${count}টি নির্ধারিত নাগরিক বিভাগ দেখুন। প্রতিটি পৃষ্ঠায় উপ-বিভাগ, যোগ্যতার নিয়ম, প্রয়োজনীয় নথিপত্র এবং যাচাইকৃত সরকারি উৎসের বিবরণ রয়েছে।`
            : `Explore ${count} dedicated discovery portals across education, women and girls, men, senior citizens, agriculture, employment, healthcare, disability support, housing, MSMEs, and rural welfare. Each landing page details subcategories, eligibility rules, required documents, and verified official sources.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <Link
          href="/schemes"
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300"
        >
          <span>{ui.categories.allSchemesLink}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          href="/eligibility"
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          <span>{ui.homepage.heroPrimaryCta}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
