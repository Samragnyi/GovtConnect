"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { getFallbackDestination } from "@/lib/navigation";

export function BackButton({
  className = "",
  fallbackHref,
}: {
  className?: string;
  fallbackHref?: string;
}) {
  const pathname = usePathname();
  const { canGoBackInternal, navigateBack, ui, translate } = useApp();

  if (pathname === "/") {
    return null;
  }

  const fallback = getFallbackDestination(pathname);
  const resolvedFallback = fallbackHref || fallback.href;

  function handleBack() {
    navigateBack(resolvedFallback);
  }

  const ariaLabel = canGoBackInternal
    ? ui.common.backToPrev
    : translate("common.backToDestination", {
        destination: translate(fallback.labelKey),
      });

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label={ariaLabel}
      className={`relative z-10 pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[14px] font-medium text-[#0F2744] shadow-xs transition-colors duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer ${className}`}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{ui.common.back}</span>
    </button>
  );
}

export function BackBar() {
  const pathname = usePathname();

  if (pathname === "/") {
    return null;
  }

  return (
    <div
      data-testid="sticky-back-bar"
      className="sticky top-[65px] z-30 w-full border-b border-slate-200/80 bg-[#F7FAFC]/95 backdrop-blur supports-[backdrop-filter]:bg-[#F7FAFC]/85"
    >
      <div className="mx-auto flex w-full max-w-7xl items-center px-4 py-2 sm:px-6 lg:px-8">
        <BackButton />
      </div>
    </div>
  );
}
