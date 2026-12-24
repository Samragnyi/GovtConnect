"use client";

import Link from "next/link";
import { useApp } from "@/components/AppProvider";

export function DashboardGuestCard() {
  const { language } = useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F2744]">
          {pick(
            "Personalized Benefits Dashboard",
            "व्यक्तिगत लाभ डैशबोर्ड",
            "ব্যক্তিগত সুবিধা ড্যাশবোর্ড"
          )}
        </h1>
        <p className="text-sm text-slate-600">
          {pick(
            "Sign in to view schemes matched to your personal profile, saved bookmarks, active applications, and upcoming deadline reminders.",
            "अपनी व्यक्तिगत प्रोफ़ाइल से मेल खाने वाली योजनाएं, सहेजे गए बुकमार्क, सक्रिय आवेदन और आगामी समय-सीमा रिमाइंडर देखने के लिए साइन इन करें।",
            "আপনার ব্যক্তিগত প্রোফাইল অনুযায়ী উপযুক্ত প্রকল্প, সংরক্ষিত বুকমার্ক, চলমান আবেদন এবং আসন্ন সময়সীমার রিমাইন্ডার দেখতে সাইন ইন করুন।"
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/auth/login"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D]"
          >
            {pick("Sign In", "साइन इन करें", "সাইন ইন করুন")}
          </Link>
          <Link
            href="/eligibility"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
          >
            {pick(
              "Try Guest Eligibility Checker",
              "अतिथि पात्रता जांचें",
              "অতিথি হিসেবে যোগ্যতা যাচাই করুন"
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
