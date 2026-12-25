"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Accessibility,
  Bookmark,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "@/lib/i18n";

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    authLoading,
    savedIds,
    language,
    simplifiedMode,
    theme,
    t,
    ui,
    setLanguage,
    toggleSimplifiedMode,
    toggleTheme,
    logout,
  } = useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;
  const isDark = theme === "dark";
  const themeToggleLabel = isDark
    ? pick("Switch to Light Mode", "लाइट मोड चालू करें", "লাইট মোডে যান")
    : pick("Switch to Dark Mode", "डार्क मोड चालू करें", "ডার্ক মোডে যান");
  const themeModeName = isDark
    ? pick("Light Mode", "लाइट मोड", "লাইট মোড")
    : pick("Dark Mode", "डार्क मोड", "ডার্ক মোড");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href);

  const savedCount = savedIds.length;

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/schemes", label: t.nav.exploreSchemes },
    { href: "/categories", label: t.nav.categories },
    { href: "/services", label: t.nav.services },
    { href: "/#how-it-works", label: t.nav.howItWorks },
    { href: "/#about-us", label: t.nav.aboutUs },
    { href: "/saved", label: ui.navigation.saved },
  ];

  const displayName = user?.full_name?.trim() || ui.navigation.citizenFallback;
  const firstName = displayName.split(" ")[0] || displayName;
  const welcomePrefix = ui.navigation.welcomePrefix;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl 2xl:max-w-[90rem] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 xl:gap-4">
          {/* Zone 1: Brand Mark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#0F2744]">
              {ui.common.brandName}
            </span>
          </Link>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            className={`hidden xl:flex items-center min-w-0 ${
              user ? "gap-3 2xl:gap-5" : "gap-4 2xl:gap-6"
            }`}
            aria-label={ui.navigation.primaryNavigation}
          >
            {navLinks.map((item) => {
              const active = !item.href.includes("#") && isActive(item.href);
              const isSaved = item.href === "/saved";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={isSaved ? "nav-saved-link" : undefined}
                  aria-label={
                    isSaved && savedCount > 0
                      ? `${item.label} (${savedCount})`
                      : undefined
                  }
                  className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    user ? "text-[13px] 2xl:text-sm" : "text-sm"
                  } font-medium transition-colors py-1 border-b-2 ${
                    active
                      ? "border-[#1D4ED8] text-[#1D4ED8]"
                      : "border-transparent text-slate-700 hover:text-[#0F2744] hover:border-slate-300"
                  }`}
                >
                  {isSaved && (
                    <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                  {isSaved && savedCount > 0 && (
                    <span
                      data-testid="nav-saved-count"
                      className={`inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none ${
                        active
                          ? "bg-[#1D4ED8] text-white"
                          : "border border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]"
                      }`}
                    >
                      {savedCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Language Selector + Auth Action */}
          <div className="hidden xl:flex items-center gap-3 shrink-0">
            <button
              type="button"
              data-testid="theme-toggle-desktop"
              onClick={toggleTheme}
              aria-label={themeToggleLabel}
              aria-pressed={isDark}
              title={themeToggleLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#0F2744]" aria-hidden="true" />
              )}
            </button>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300">
              <Globe className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span className="sr-only">{ui.navigation.languageSelectorLabel}</span>
              <select
                data-testid="language-selector-desktop"
                aria-label={ui.navigation.selectLanguageLabel}
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="bg-transparent text-xs font-medium text-[#0F2744] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </label>

            {authLoading ? (
              <div
                aria-label={ui.navigation.loadingAccount}
                className="inline-flex h-9 w-40 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-500 animate-pulse"
              >
                {ui.navigation.loadingAccount}
              </div>
            ) : user ? (
              <div className="flex items-center gap-2.5">
                <span
                  data-testid="header-welcome"
                  className="hidden 2xl:inline-block text-xs font-semibold text-[#0F2744] bg-[#F5F9FF] border border-blue-100 rounded-lg px-2.5 py-1.5 whitespace-nowrap max-w-[200px] truncate"
                >
                  {welcomePrefix}
                  <strong className="text-[#1D4ED8]">{displayName}</strong>!
                </span>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.nav.dashboard}
                </Link>
                <Link
                  href="/profile"
                  title={ui.navigation.profile}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="max-w-[72px] 2xl:max-w-[90px] truncate">{firstName}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  aria-label={ui.navigation.signOut}
                  title={ui.navigation.signOut}
                  className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-red-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/auth/register"
                  className="rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.nav.register}
                </Link>
                <Link
                  href="/auth/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.nav.login}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle & Compact Welcome */}
          <div className="flex xl:hidden items-center gap-2 min-w-0">
            {!authLoading && user && (
              <Link
                href="/profile"
                data-testid="mobile-header-welcome"
                className="hidden sm:inline-block rounded-lg border border-blue-100 bg-[#F5F9FF] px-2.5 py-1.5 text-xs font-semibold text-[#0F2744] sm:max-w-[180px] truncate whitespace-nowrap"
              >
                {welcomePrefix}
                <strong className="text-[#1D4ED8]">{firstName}</strong>!
              </Link>
            )}

            <Link
              href="/saved"
              data-testid="mobile-nav-saved-link"
              aria-label={
                savedCount > 0
                  ? `${ui.navigation.saved} (${savedCount})`
                  : ui.navigation.saved
              }
              title={ui.navigation.saved}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors shrink-0 ${
                isActive("/saved")
                  ? "border-blue-300 bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
              {savedCount > 0 && (
                <span
                  data-testid="mobile-nav-saved-count"
                  className="tabular-nums text-[11px] font-semibold text-[#1D4ED8]"
                >
                  {savedCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              data-testid="theme-toggle-mobile"
              onClick={toggleTheme}
              aria-label={themeToggleLabel}
              aria-pressed={isDark}
              title={themeToggleLabel}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#0F2744]" aria-hidden="true" />
              )}
            </button>

            <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2 min-h-[44px] text-xs font-medium text-slate-700 shrink-0">
              <Globe className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span className="sr-only">{ui.navigation.languageSelectorLabel}</span>
              <select
                data-testid="language-selector-mobile"
                aria-label={ui.navigation.selectLanguageLabel}
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="bg-transparent text-xs font-medium text-[#0F2744] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={ui.navigation.toggleMenu}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label={ui.navigation.mobileNavigation}
          className="xl:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3"
        >
          {!authLoading && user && (
            <div
              data-testid="mobile-drawer-welcome"
              className="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-[#F5F9FF] px-3.5 py-2.5 text-xs font-semibold text-[#0F2744]"
            >
              <span className="truncate">
                {welcomePrefix}
                <strong className="text-[#1D4ED8]">{displayName}</strong>!
              </span>
              <span className="text-[11px] font-medium text-slate-500 shrink-0">
                {ui.navigation.signedIn}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {navLinks.map((item) => {
              const isSaved = item.href === "/saved";
              const active = !item.href.includes("#") && isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 font-medium ${
                    active
                      ? "border-blue-300 bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-slate-200 bg-slate-50/70 text-[#0F2744] hover:border-blue-300"
                  }`}
                >
                  {isSaved && (
                    <Bookmark className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                  {isSaved && savedCount > 0 && (
                    <span className="ml-auto inline-flex items-center justify-center rounded border border-blue-200 bg-[#EFF6FF] px-1.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] tabular-nums leading-none">
                      {savedCount}
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href="/eligibility"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 font-medium text-[#0F2744] hover:border-blue-300"
            >
              {ui.navigation.eligibilityChecker}
            </Link>
            <Link
              href="/states"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 font-medium text-[#0F2744] hover:border-blue-300"
            >
              {ui.navigation.stateExplorer}
            </Link>
            <Link
              href="/assistant"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 font-medium text-[#0F2744] hover:border-blue-300"
            >
              <Mic className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              {t.nav.assistant}
            </Link>
            <button
              type="button"
              onClick={() => {
                toggleSimplifiedMode();
                setMobileOpen(false);
              }}
              aria-pressed={simplifiedMode}
              className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 font-medium text-left cursor-pointer ${
                simplifiedMode
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-slate-200 bg-slate-50/70 text-[#0F2744] hover:border-blue-300"
              }`}
            >
              <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {simplifiedMode
                  ? t.accessibility.disableSimplified
                  : t.accessibility.enableSimplified}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                toggleTheme();
                setMobileOpen(false);
              }}
              aria-pressed={isDark}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 font-medium text-left text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              {isDark ? (
                <Sun className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{themeModeName}</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
            {authLoading ? (
              <div className="w-full min-h-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
                {ui.navigation.loadingAccount}
              </div>
            ) : user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white"
                >
                  {t.nav.dashboard}
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#0F2744]"
                >
                  {ui.navigation.profile}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    setMobileOpen(false);
                  }}
                  className="min-h-[44px] rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 cursor-pointer"
                >
                  {ui.navigation.signOut}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white"
                >
                  {t.nav.register}
                </Link>
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#0F2744]"
                >
                  {t.nav.login}
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
