"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GovtConnect] Route error:", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 bg-[#F7FAFC]">
      <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        <h2 className="font-display text-xl font-bold text-[#0F2744]">
          Unable to load this page
        </h2>
        <p className="mt-2 text-sm text-[#4A607A]">
          A temporary error occurred while loading this view. Please try reloading
          or return to the home page.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#1A56DB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F2744] hover:bg-[#F8FAFC] transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
