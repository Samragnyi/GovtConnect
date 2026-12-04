"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  ChevronDown,
  FileCheck2,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, savedIds, compareIds, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 backdrop-blur">
      {/* Independent Platform Notice */}
      <div className="bg-[#0F2744] text-blue-50 text-xs py-1.5 px-4">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-sky-300 shrink-0" />
            <span>
              <strong>Independent Citizen Discovery Platform</strong> — Not an official government portal. Pilot focus: West Bengal + All-India Central schemes.
            </span>
          </p>
          <div className="flex items-center gap-3 text-sky-200">
            <span>No Aadhaar needed to browse</span>
            <Link href="/support" className="underline hover:text-white">
              Report Correction
            </Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="text-lg font-bold tracking-tight text-[#0F2744]">
                Govt<span className="text-[#1D4ED8]">Connect</span>
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Benefits Discovery
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary Navigation">
            <Link
              href="/schemes"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive("/schemes")
                  ? "bg-blue-50 text-[#1D4ED8]"
                  : "text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
              }`}
            >
              Explore Schemes
            </Link>

            <Link
              href="/eligibility"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive("/eligibility")
                  ? "bg-blue-50 text-[#1D4ED8]"
                  : "text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
              }`}
            >
              Eligibility Checker
            </Link>

            {/* Discover Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setDiscoverOpen(true)}
              onMouseLeave={() => setDiscoverOpen(false)}
            >
              <button
                type="button"
                onClick={() => setDiscoverOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744] cursor-pointer"
              >
                Discover
                <ChevronDown className="h-4 w-4" />
              </button>
              {discoverOpen && (
                <div className="absolute left-0 top-full w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  <Link
                    href="/categories"
                    onClick={() => setDiscoverOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <span className="font-medium block">All Benefit Categories</span>
                    <span className="text-xs text-slate-500">Scholarships, Farmers, Women, Health & more</span>
                  </Link>
                  <Link
                    href="/categories/scholarships"
                    onClick={() => setDiscoverOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    Scholarship Finder
                  </Link>
                  <Link
                    href="/states"
                    onClick={() => setDiscoverOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <span className="font-medium block">State & District Explorer</span>
                    <span className="text-xs text-slate-500">All 28 States, 8 UTs & WB Pilot</span>
                  </Link>
                  <Link
                    href="/services"
                    onClick={() => setDiscoverOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    Government Service Directory
                  </Link>
                </div>
              )}
            </div>

            {/* Citizen Tools Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setToolsOpen(true)}
              onMouseLeave={() => setToolsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744] cursor-pointer"
              >
                Citizen Tools
                <ChevronDown className="h-4 w-4" />
              </button>
              {toolsOpen && (
                <div className="absolute left-0 top-full w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  <Link
                    href="/documents"
                    onClick={() => setToolsOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <FileCheck2 className="h-4 w-4" />
                    Document Prep Assistant
                  </Link>
                  <Link
                    href="/compare"
                    onClick={() => setToolsOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <span className="flex items-center gap-2">
                      <GitCompareArrows className="h-4 w-4" />
                      Scheme Comparison
                    </span>
                    {compareIds.length > 0 && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">
                        {compareIds.length}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/applications"
                    onClick={() => setToolsOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Application Tracker
                  </Link>
                  <Link
                    href="/assistant"
                    onClick={() => setToolsOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    <MessageSquareText className="h-4 w-4" />
                    AI Government Assistant
                  </Link>
                  <Link
                    href="/support"
                    onClick={() => setToolsOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]"
                  >
                    Support & Feedback
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/assistant"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive("/assistant")
                  ? "bg-blue-50 text-[#1D4ED8]"
                  : "text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
              }`}
            >
              AI Assistant
            </Link>
          </nav>

          {/* Right Action Controls */}
          <div className="hidden lg:flex items-center gap-2">
            <Link
              href="/saved"
              title="Saved Schemes"
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Bookmark className="h-4 w-4 text-blue-700" />
              <span>Saved</span>
              {savedIds.length > 0 && (
                <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold text-blue-800">
                  {savedIds.length}
                </span>
              )}
            </Link>

            {user ? (
              <>
                <Link
                  href="/notifications"
                  title="Notifications & Reminders"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                >
                  <Bell className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                {(user.role === "admin" || user.role === "verifier") && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/profile"
                  title="Profile & Privacy"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <UserIcon className="h-4 w-4" />
                  <span className="max-w-[90px] truncate">{user.full_name.split(" ")[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign Out"
                  className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-red-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register"
                  className="rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] transition"
                >
                  Create Profile
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link href="/schemes" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Explore Schemes</Link>
            <Link href="/eligibility" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Eligibility Checker</Link>
            <Link href="/categories" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Categories</Link>
            <Link href="/states" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">States & Districts</Link>
            <Link href="/services" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Service Directory</Link>
            <Link href="/documents" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Document Prep</Link>
            <Link href="/compare" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Compare ({compareIds.length})</Link>
            <Link href="/saved" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Saved ({savedIds.length})</Link>
            <Link href="/applications" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Applications</Link>
            <Link href="/assistant" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">AI Assistant</Link>
            <Link href="/support" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Support</Link>
            <Link href="/notifications" onClick={() => setMobileOpen(false)} className="rounded-lg bg-slate-50 px-3 py-2 font-medium">Reminders</Link>
          </div>
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-semibold text-white">Dashboard</Link>
                <Link href="/profile" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium">Profile</Link>
                {(user.role === "admin" || user.role === "verifier") && (
                  <Link href="/admin" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-900">Admin</Link>
                )}
                <button type="button" onClick={() => { logout(); setMobileOpen(false); }} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Sign Out</button>
              </>
            ) : (
              <>
                <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium">Sign In</Link>
                <Link href="/auth/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-semibold text-white">Create Profile</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
