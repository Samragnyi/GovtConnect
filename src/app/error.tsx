"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { language } = useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  useEffect(() => {
    console.error("[GovtConnect] Route error:", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 bg-[#F7FAFC]">
      <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        <h2 className="font-display text-xl font-bold text-[#0F2744]">
          {pick(
            "Unable to load this page",
            "यह पृष्ठ लोड करने में असमर्थ",
            "এই পৃষ্ঠাটি লোড করা যায়নি"
          )}
        </h2>
        <p className="mt-2 text-sm text-[#4A607A]">
          {pick(
            "A temporary error occurred while loading this view. Please try reloading or return to the home page.",
            "इस दृश्य को लोड करते समय एक अस्थायी त्रुटि हुई। कृपया पुनः लोड करें या होम पेज पर लौट जाएं।",
            "এই পৃষ্ঠাটি লোড করার সময় একটি অস্থায়ী ত্রুটি ঘটেছে। অনুগ্রহ করে পুনরায় লোড করুন অথবা হোম পেজে ফিরে যান।"
          )}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer"
          >
            {pick("Try again", "पुनः प्रयास करें", "আবার চেষ্টা করুন")}
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F2744] hover:bg-[#F8FAFC] transition-colors"
          >
            {pick("Go Home", "होम पेज पर जाएं", "হোম পেজে যান")}
          </Link>
        </div>
      </div>
    </div>
  );
}
