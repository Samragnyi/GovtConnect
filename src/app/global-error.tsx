"use client";

import { useSyncExternalStore } from "react";

type Lang = "en" | "hi" | "bn";

function detectClientLanguage(): Lang {
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/(?:^|;\s*)gc_language=(en|hi|bn)/);
    if (match?.[1] === "hi" || match?.[1] === "bn" || match?.[1] === "en") {
      return match[1];
    }
  }
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem("gc_language");
      if (stored === "hi" || stored === "bn" || stored === "en") {
        return stored;
      }
    } catch {
      // ignore storage errors
    }
  }
  return "en";
}

const subscribeNoop = () => () => {};
const getServerLang = (): Lang => "en";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const language = useSyncExternalStore(
    subscribeNoop,
    detectClientLanguage,
    getServerLang
  );

  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  return (
    <html lang={language}>
      <body className="min-h-screen flex items-center justify-center bg-[#F7FAFC] px-4 text-[#0F2744]">
        <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-[#0F2744]">
            {pick(
              "Service temporarily unavailable",
              "सेवा अस्थायी रूप से अनुपलब्ध है",
              "পরিষেবা সাময়িকভাবে অনুপলব্ধ"
            )}
          </h2>
          <p className="mt-2 text-sm text-[#4A607A]">
            {pick(
              "Please reload the page to try again.",
              "पुनः प्रयास करने के लिए कृपया पृष्ठ को रीलोड करें।",
              "আবার চেষ্টা করতে অনুগ্রহ করে পৃষ্ঠাটি রিলোড করুন।"
            )}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer"
          >
            {pick("Reload", "रीलोड करें", "রিলোড করুন")}
          </button>
        </div>
      </body>
    </html>
  );
}
