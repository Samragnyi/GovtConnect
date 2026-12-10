"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useApp } from "@/components/AppProvider";

function getFallbackDestination(pathname: string): {
  href: string;
  label: string;
} {
  if (pathname.startsWith("/schemes/")) {
    return { href: "/schemes", label: "Explore Schemes" };
  }
  if (pathname.startsWith("/categories/")) {
    return { href: "/categories", label: "Categories" };
  }
  if (pathname.startsWith("/states/")) {
    return { href: "/states", label: "State Explorer" };
  }
  if (pathname.startsWith("/services/")) {
    return { href: "/services", label: "Government Services" };
  }
  if (pathname.startsWith("/admin/")) {
    return { href: "/admin", label: "Admin Dashboard" };
  }
  if (pathname.startsWith("/eligibility/")) {
    return { href: "/eligibility", label: "Eligibility Checker" };
  }
  return { href: "/", label: "Homepage" };
}

export function BackButton({
  className = "",
  fallbackHref,
}: {
  className?: string;
  fallbackHref?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    canGoBackInternal,
    previousInternalUrl,
    popNavTrail,
    markBackNavigation,
  } = useApp();
  const fallbackTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
  }, [pathname]);

  if (pathname === "/") {
    return null;
  }

  const fallback = getFallbackDestination(pathname);
  const resolvedFallback = fallbackHref || fallback.href;

  function handleBack() {
    if (typeof window === "undefined") {
      router.push(resolvedFallback);
      return;
    }

    if (canGoBackInternal && previousInternalUrl) {
      const startHref = window.location.href;
      const targetUrl = popNavTrail() || previousInternalUrl;
      markBackNavigation();

      if (window.history.length > 1) {
        router.back();
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
        }
        fallbackTimerRef.current = window.setTimeout(() => {
          fallbackTimerRef.current = null;
          if (window.location.href === startHref) {
            router.push(targetUrl);
          }
        }, 200);
        return;
      }

      router.push(targetUrl);
      return;
    }

    router.push(resolvedFallback);
  }

  const ariaLabel = canGoBackInternal
    ? "Go back to previous page"
    : `Go back to ${fallback.label}`;

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label={ariaLabel}
      className={`relative z-10 pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[14px] font-medium text-[#0F2744] shadow-xs transition-colors duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer ${className}`}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Back</span>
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
      className="sticky top-16 z-30 w-full border-b border-slate-200/80 bg-[#F7FAFC]/95 backdrop-blur supports-[backdrop-filter]:bg-[#F7FAFC]/85"
    >
      <div className="mx-auto flex w-full max-w-7xl items-center px-4 py-2 sm:px-6 lg:px-8">
        <BackButton />
      </div>
    </div>
  );
}
