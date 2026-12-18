"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Accessibility,
  ArrowRight,
  Bell,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  GitCompareArrows,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareText,
  Mic,
  Phone,
  Plus,
  Search,
  Settings,
  Sparkles,
  Stethoscope,
  User as UserIcon,
  Wallet,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LifeStageDiscoverySection } from "@/components/LifeStageDiscoverySection";
import { useTouchHighlight } from "@/lib/use-touch-highlight";
import {
  buildSuggestedReminders,
  discoverMissedBenefits,
  type SuggestedReminder,
} from "@/lib/citizen-assistance";
import type {
  EligibilityResult,
  ReminderItem,
  Scheme,
  SchemeApplication,
  ServiceCenter,
  User,
  UserProfile,
} from "@/lib/types";

export interface DashboardCategoryBucket {
  id:
    | "education"
    | "financial-support"
    | "healthcare"
    | "employment"
    | "housing"
    | "social-welfare";
  label: string;
  subtitle: string;
}

const DASHBOARD_CATEGORIES: DashboardCategoryBucket[] = [
  {
    id: "education",
    label: "Education",
    subtitle: "Scholarships, fellowships & student credit",
  },
  {
    id: "financial-support",
    label: "Financial Support",
    subtitle: "Direct transfers, farmer aid & micro-grants",
  },
  {
    id: "healthcare",
    label: "Healthcare",
    subtitle: "Cashless hospitalization & health assurance",
  },
  {
    id: "employment",
    label: "Employment",
    subtitle: "Skill training, placements & enterprise loans",
  },
  {
    id: "housing",
    label: "Housing",
    subtitle: "Affordable urban & rural housing subsidies",
  },
  {
    id: "social-welfare",
    label: "Social Welfare",
    subtitle: "Women, senior citizen & disability pensions",
  },
];

function getSchemeDashboardCategories(
  scheme: Scheme
): DashboardCategoryBucket["id"][] {
  const buckets = new Set<DashboardCategoryBucket["id"]>();
  const text = `${scheme.name} ${scheme.description}`.toLowerCase();

  if (
    scheme.category === "scholarships" ||
    scheme.scheme_id === "WB-WCD-KANYASHREE-001"
  ) {
    buckets.add("education");
  }
  if (
    scheme.category === "farmers" ||
    scheme.scheme_id === "WB-WCD-LAKSHMIRBHANDAR-009" ||
    scheme.scheme_id === "IN-MSME-PMMY-MUDRA-012" ||
    scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016"
  ) {
    buckets.add("financial-support");
  }
  if (scheme.category === "healthcare") {
    buckets.add("healthcare");
  }
  if (
    scheme.category === "employment-skills" ||
    scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016"
  ) {
    buckets.add("employment");
  }
  if (
    scheme.scheme_id === "IN-MOHUA-PMAY-014" ||
    text.includes("housing") ||
    text.includes("awas")
  ) {
    buckets.add("housing");
  }
  if (
    scheme.category === "women-child" ||
    scheme.category === "senior-citizens" ||
    scheme.category === "disability"
  ) {
    buckets.add("social-welfare");
  }

  if (buckets.size === 0) {
    buckets.add("social-welfare");
  }
  return Array.from(buckets);
}

function CategoryIcon({ id }: { id: DashboardCategoryBucket["id"] }) {
  switch (id) {
    case "education":
      return <GraduationCap className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />;
    case "financial-support":
      return <Wallet className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />;
    case "healthcare":
      return <Stethoscope className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />;
    case "employment":
      return <Briefcase className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />;
    case "housing":
      return <Home className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />;
    case "social-welfare":
      return <HeartHandshake className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />;
  }
}

function getVerificationLabel(scheme: Scheme): string {
  if (scheme.verification_status === "verified_official") {
    return "Verified Official";
  }
  if (scheme.verification_status === "needs_review") {
    return "Needs Review";
  }
  if (scheme.verification_status === "unverified") {
    return "Unverified";
  }
  return "Demo Sample";
}

function hasConcreteDeadline(deadline: string): boolean {
  const lower = deadline.toLowerCase();
  return (
    Boolean(deadline.trim()) &&
    !lower.startsWith("unavailable") &&
    !lower.startsWith("ongoing / no fixed") &&
    lower !== "ongoing"
  );
}

export function DashboardClient({
  user,
  profile,
  completeness,
  evaluations,
  allSchemes,
  initialSavedIds,
  initialApplications,
  initialReminders,
  serviceCenters,
  readyDocsCount,
}: {
  user: User;
  profile: UserProfile;
  completeness: number;
  evaluations: EligibilityResult[];
  allSchemes: Scheme[];
  initialSavedIds: string[];
  initialApplications: SchemeApplication[];
  initialReminders: ReminderItem[];
  serviceCenters: ServiceCenter[];
  readyDocsCount: number;
}) {
  const router = useRouter();
  const {
    authLoading,
    savedIds,
    compareIds,
    simplifiedMode,
    t,
    toggleSave,
    toggleSimplifiedMode,
    logout,
    notify,
  } = useApp();
  const effectiveSavedIds = authLoading ? initialSavedIds : savedIds;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<"overview" | "recommended">(
    "overview"
  );
  const [matchFilter, setMatchFilter] = useState<
    "relevant" | "eligible" | "potential"
  >("relevant");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllRecommended, setShowAllRecommended] = useState(false);
  const [selectedCategory, setSelectedCategory] =
    useState<DashboardCategoryBucket["id"]>("education");
  const { isTouched, getTouchProps } = useTouchHighlight();
  const [reminders, setReminders] = useState<ReminderItem[]>(initialReminders);
  const [updatingReminderId, setUpdatingReminderId] = useState<string | null>(
    null
  );
  const [addingSuggestionKey, setAddingSuggestionKey] = useState<string | null>(
    null
  );

  const preferredName = user.full_name.trim() || "Citizen";
  const locationText = useMemo(() => {
    const parts = [
      profile.district,
      profile.state,
      profile.residence_type
        ? profile.residence_type === "rural"
          ? "Rural"
          : "Urban"
        : "",
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(" · ") : "Location not set";
  }, [profile.district, profile.state, profile.residence_type]);

  const relevantEvaluations = useMemo(
    () =>
      evaluations.filter(
        (e) => e.status === "eligible" || e.status === "potential"
      ),
    [evaluations]
  );
  const eligibleCount = useMemo(
    () => evaluations.filter((e) => e.status === "eligible").length,
    [evaluations]
  );
  const potentialCount = useMemo(
    () => evaluations.filter((e) => e.status === "potential").length,
    [evaluations]
  );

  const filteredRecommendations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluations.filter((item) => {
      if (
        matchFilter === "relevant" &&
        item.status !== "eligible" &&
        item.status !== "potential"
      ) {
        return false;
      }
      if (matchFilter === "eligible" && item.status !== "eligible") {
        return false;
      }
      if (matchFilter === "potential" && item.status !== "potential") {
        return false;
      }
      if (!q) return true;
      return (
        item.scheme.name.toLowerCase().includes(q) ||
        item.scheme.description.toLowerCase().includes(q) ||
        item.scheme.official_source.toLowerCase().includes(q) ||
        item.matchedRules.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [evaluations, matchFilter, searchQuery]);

  const visibleRecommendations = showAllRecommended
    ? filteredRecommendations
    : filteredRecommendations.slice(0, 6);

  const savedSchemesList = useMemo(
    () => allSchemes.filter((s) => effectiveSavedIds.includes(s.scheme_id)),
    [allSchemes, effectiveSavedIds]
  );

  const unreadReminders = useMemo(
    () => reminders.filter((r) => !r.is_read),
    [reminders]
  );

  const upcomingDeadlinesCount = useMemo(() => {
    const activeReminderDeadlines = unreadReminders.filter((r) =>
      Boolean(r.due_date)
    ).length;
    const savedConcreteDeadlines = savedSchemesList.filter((s) =>
      hasConcreteDeadline(s.deadline)
    ).length;
    return activeReminderDeadlines + savedConcreteDeadlines;
  }, [unreadReminders, savedSchemesList]);

  const categoryMap = useMemo(() => {
    const map: Record<DashboardCategoryBucket["id"], EligibilityResult[]> = {
      education: [],
      "financial-support": [],
      healthcare: [],
      employment: [],
      housing: [],
      "social-welfare": [],
    };
    for (const item of relevantEvaluations) {
      const cats = getSchemeDashboardCategories(item.scheme);
      for (const catId of cats) {
        map[catId].push(item);
      }
    }
    return map;
  }, [relevantEvaluations]);

  const selectedCategorySchemes = categoryMap[selectedCategory] || [];

  const missedBenefits = useMemo(
    () =>
      discoverMissedBenefits(
        evaluations,
        effectiveSavedIds,
        initialApplications,
        4
      ),
    [evaluations, effectiveSavedIds, initialApplications]
  );

  const suggestedReminders = useMemo(
    () =>
      buildSuggestedReminders(
        profile,
        evaluations,
        reminders,
        effectiveSavedIds
      ),
    [profile, evaluations, reminders, effectiveSavedIds]
  );

  const localCenters = useMemo(() => {
    const sorted = [...serviceCenters].sort((a, b) => {
      const aScore =
        (profile.district &&
        a.district.toLowerCase() === profile.district.toLowerCase()
          ? 4
          : 0) +
        (profile.state && a.state.toLowerCase() === profile.state.toLowerCase()
          ? 2
          : 0);
      const bScore =
        (profile.district &&
        b.district.toLowerCase() === profile.district.toLowerCase()
          ? 4
          : 0) +
        (profile.state && b.state.toLowerCase() === profile.state.toLowerCase()
          ? 2
          : 0);
      return bScore - aScore;
    });
    return sorted.slice(0, 3);
  }, [serviceCenters, profile.district, profile.state]);

  async function handleToggleReminder(id: string, currentRead: boolean) {
    setUpdatingReminderId(id);
    try {
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, is_read: !currentRead }),
      });
      if (res.ok) {
        setReminders((prev) =>
          prev.map((r) => (r.id === id ? { ...r, is_read: !currentRead } : r))
        );
        notify(
          currentRead ? "Reminder marked active." : "Reminder marked done.",
          "info"
        );
      }
    } finally {
      setUpdatingReminderId(null);
    }
  }

  async function handleAddSuggestedReminder(item: SuggestedReminder) {
    setAddingSuggestionKey(item.key);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme_id: item.scheme_id,
          title: item.title,
          message: item.message,
          due_date: item.due_date,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { reminder: ReminderItem };
        setReminders((prev) => [
          {
            ...data.reminder,
            scheme_name: item.scheme_name ?? undefined,
          },
          ...prev,
        ]);
        notify("Reminder scheduled in your dashboard.", "success");
      } else {
        notify("Unable to schedule reminder right now.", "error");
      }
    } finally {
      setAddingSuggestionKey(null);
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  function jumpToSection(sectionId: string, navKey: "overview" | "recommended") {
    setActiveNav(navKey);
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const sidebarItems = (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => jumpToSection("dashboard-overview", "overview")}
        className={`w-full min-h-[42px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          activeNav === "overview"
            ? "bg-[#F5F9FF] text-[#1D4ED8] border border-blue-200"
            : "text-slate-700 hover:bg-slate-50 border border-transparent"
        }`}
      >
        <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Overview</span>
      </button>

      <Link
        href="/profile"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
      >
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
          <UserIcon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          My Profile
        </span>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {completeness}%
        </span>
      </Link>

      <button
        type="button"
        onClick={() => jumpToSection("recommended-schemes", "recommended")}
        className={`w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          activeNav === "recommended"
            ? "bg-[#F5F9FF] text-[#1D4ED8] border border-blue-200"
            : "text-slate-700 hover:bg-slate-50 border border-transparent"
        }`}
      >
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          Recommended Schemes
        </span>
        <span className="font-mono text-[11px] tabular-nums">
          {relevantEvaluations.length}
        </span>
      </button>

      <Link
        href="/saved"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
      >
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
          <Bookmark className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          Saved Schemes
        </span>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {effectiveSavedIds.length}
        </span>
      </Link>

      <Link
        href="/applications"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
      >
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
          <ClipboardCheck className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          Application Tracker
        </span>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {initialApplications.length}
        </span>
      </Link>

      <Link
        href="/notifications"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
      >
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
          <Bell className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          Notifications
        </span>
        {unreadReminders.length > 0 && (
          <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
            {unreadReminders.length}
          </span>
        )}
      </Link>

      <Link
        href="/documents"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
      >
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
          <FileCheck2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          Document Checklist
        </span>
        {readyDocsCount > 0 && (
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {readyDocsCount}
          </span>
        )}
      </Link>

      <Link
        href="/assistant"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744] whitespace-nowrap"
      >
        <Mic className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
        <span>{t.nav.assistant}</span>
      </Link>

      <button
        type="button"
        onClick={() => {
          toggleSimplifiedMode();
          setMobileMenuOpen(false);
        }}
        aria-pressed={simplifiedMode}
        className={`w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer ${
          simplifiedMode
            ? "bg-[#EFF6FF] text-[#1D4ED8] border border-blue-200"
            : "text-slate-700 hover:bg-slate-50 hover:text-[#0F2744]"
        }`}
      >
        <span className="inline-flex items-center gap-2.5">
          <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Simplified Mode</span>
        </span>
        <span className="font-mono text-[10px]">
          {simplifiedMode ? "ON" : "OFF"}
        </span>
      </button>

      <Link
        href="/profile#privacy-settings"
        onClick={() => setMobileMenuOpen(false)}
        className="w-full min-h-[42px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2744] whitespace-nowrap"
      >
        <Settings className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <span>Settings</span>
      </Link>

      <div className="pt-2 mt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[42px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      id="dashboard-overview"
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Tablet & Mobile Dashboard Menu Bar */}
      <div className="lg:hidden mb-5">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <LayoutDashboard className="h-4 w-4 text-[#1D4ED8] shrink-0" />
            <span className="text-xs font-bold text-[#0F2744] truncate">
              Dashboard Menu
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/notifications"
              aria-label={`Notifications (${unreadReminders.length} active)`}
              className="relative inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadReminders.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1D4ED8] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {unreadReminders.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="dashboard-mobile-sidebar"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F2744] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  Close
                </>
              ) : (
                <>
                  <Menu className="h-4 w-4" aria-hidden="true" />
                  Sections
                </>
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="dashboard-mobile-sidebar"
            aria-label="Dashboard Navigation"
            className="mt-2 rounded-xl border border-slate-200 bg-white p-3"
          >
            {sidebarItems}
          </nav>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Dashboard Sidebar */}
        <aside
          aria-label="Dashboard Sidebar"
          className="hidden lg:block w-64 shrink-0 sticky top-[122px] rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
        >
          <div className="px-2 pb-2.5 border-b border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Citizen Workspace
            </p>
            <p className="text-sm font-bold text-[#0F2744] truncate mt-0.5">
              {preferredName}
            </p>
          </div>
          <nav aria-label="Dashboard sections">{sidebarItems}</nav>
        </aside>

        {/* Main Dashboard Viewport */}
        <div className="flex-1 min-w-0 space-y-6 w-full">
          {/* Guided Setup Banner if onboarding incomplete */}
          {!user.onboarding_completed && completeness < 70 && (
            <div className="rounded-xl border border-blue-200 bg-[#F5F9FF] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#0F2744]">
                  Complete your guided profile setup ({completeness}% filled)
                </p>
                <p className="text-xs text-slate-600">
                  Add your state, age range, or occupation in our 4-step wizard to refine scheme matches.
                </p>
              </div>
              <Link
                href="/onboarding"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] whitespace-nowrap shrink-0"
              >
                Continue Setup Wizard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* Top Section: Welcome + Name + Completion + Location + Notification Icon */}
          <section
            aria-label="Dashboard header"
            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
                  Welcome back to GovtConnect
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]">
                  Hello, {preferredName}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    <span>{locationText}</span>
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-[#0F2744]">
                    Profile completion:{" "}
                    <span className="font-mono font-bold tabular-nums text-[#1D4ED8]">
                      {completeness}%
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href="/notifications"
                  aria-label={`Open notifications (${unreadReminders.length} unread)`}
                  className="relative inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Bell className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span className="hidden sm:inline">Notifications</span>
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      unreadReminders.length > 0
                        ? "text-[#1D4ED8]"
                        : "text-slate-500"
                    }`}
                  >
                    ({unreadReminders.length})
                  </span>
                </Link>

                <Link
                  href="/profile"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] whitespace-nowrap"
                >
                  Update Profile
                </Link>
              </div>
            </div>

            {/* Clean Profile Completion Bar */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-md">
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1D4ED8] transition-all"
                    style={{ width: `${Math.max(4, completeness)}%` }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>
                  {completeness >= 80
                    ? "Your profile is ready for accurate scheme matching."
                    : "Adding state, income range, or occupation improves match precision."}
                </span>
                {completeness < 100 && (
                  <Link
                    href="/onboarding"
                    className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    Open Setup Wizard →
                  </Link>
                )}
              </div>
            </div>
          </section>

          {/* Personalized Benefits Summary (4 Real-DB Cards) */}
          <section aria-label="Personalized benefits summary">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() =>
                  jumpToSection("recommended-schemes", "recommended")
                }
                className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-500">
                  Potentially Relevant Schemes
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-[#1D4ED8] tabular-nums">
                  {relevantEvaluations.length}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {eligibleCount} high match · {potentialCount} potential
                </p>
              </button>

              <Link
                href="/saved"
                className="rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
              >
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <Bookmark className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  Saved Schemes
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-[#0F2744] tabular-nums">
                  {effectiveSavedIds.length}
                </p>
                <p className="mt-1 text-xs font-medium text-[#1D4ED8]">
                  View saved bookmarks →
                </p>
              </Link>

              <a
                href="#application-reminders"
                className="rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
              >
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  Upcoming Deadlines
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-[#0F2744] tabular-nums">
                  {upcomingDeadlinesCount}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {unreadReminders.length} active reminder
                  {unreadReminders.length === 1 ? "" : "s"}
                </p>
              </a>

              <Link
                href="/applications"
                className="rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
              >
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Applications Being Tracked
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-[#0F2744] tabular-nums">
                  {initialApplications.length}
                </p>
                <p className="mt-1 text-xs font-medium text-[#1D4ED8]">
                  Open application tracker →
                </p>
              </Link>
            </div>
          </section>

          {/* Quick Actions */}
          <section
            aria-label="Quick actions"
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
          >
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
              <Link
                href="/profile"
                className="min-h-[44px] flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF]"
              >
                <UserIcon className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <span>Update Profile</span>
              </Link>
              <Link
                href="/eligibility"
                className="min-h-[44px] flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF]"
              >
                <Sparkles className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <span>Check New Benefits</span>
              </Link>
              <Link
                href="/compare"
                className="min-h-[44px] flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF]"
              >
                <span className="inline-flex items-center gap-2">
                  <GitCompareArrows className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                  Compare Schemes
                </span>
                {compareIds.length > 0 && (
                  <span className="font-mono text-[11px] text-[#1D4ED8] tabular-nums">
                    ({compareIds.length})
                  </span>
                )}
              </Link>
              <Link
                href="/assistant"
                className="min-h-[44px] flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF]"
              >
                <MessageSquareText className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <span>Ask AI Assistant</span>
              </Link>
              <Link
                href="/services"
                className="min-h-[44px] flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF]"
              >
                <Building2 className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <span>Explore Government Facilities</span>
              </Link>
            </div>
          </section>

          {/* Recommended Schemes */}
          <section id="recommended-schemes" className="space-y-4 scroll-mt-28">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F2744]">
                  Recommended Schemes for Your Profile
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Matched using your real profile rules with transparent eligibility explanations, official sources, and verification dates.
                </p>
              </div>
              <Link
                href="/eligibility"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
              >
                Full eligibility breakdown
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
              <div
                role="tablist"
                aria-label="Filter recommended schemes"
                className="flex flex-wrap gap-1"
              >
                {(
                  [
                    {
                      key: "relevant",
                      label: `All Relevant (${relevantEvaluations.length})`,
                    },
                    {
                      key: "eligible",
                      label: `High Match (${eligibleCount})`,
                    },
                    {
                      key: "potential",
                      label: `Potential (${potentialCount})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={matchFilter === tab.key}
                    onClick={() => {
                      setMatchFilter(tab.key);
                      setShowAllRecommended(false);
                    }}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      matchFilter === tab.key
                        ? "bg-[#0F2744] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <label className="relative flex-1 sm:max-w-xs">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter matched schemes..."
                  aria-label="Filter matched schemes"
                  className="w-full min-h-[38px] rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
            </div>

            {visibleRecommendations.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#0F2744]">
                  No schemes match your current filter
                </p>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Try clearing your search filter, switching to All Relevant schemes, or updating your state and occupation in your profile.
                </p>
                <div className="flex justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setMatchFilter("relevant");
                    }}
                    className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 cursor-pointer"
                  >
                    Reset Filters
                  </button>
                  <Link
                    href="/schemes"
                    className="rounded-lg bg-[#0F2744] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16365D]"
                  >
                    Browse All Schemes
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleRecommendations.map((item) => {
                    const { scheme } = item;
                    const isSaved = effectiveSavedIds.includes(scheme.scheme_id);
                    const matchExplanation =
                      item.matchedRules.length > 0
                        ? item.matchedRules.slice(0, 2).join(" · ")
                        : item.verifyConditions[0] ||
                          "Review full guidelines on scheme page";

                    return (
                      <article
                        key={scheme.scheme_id}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
                      >
                        <div className="space-y-3">
                          {/* Unboxed inline metadata row */}
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-600">
                            <span className="truncate">
                              {scheme.government_level} · {scheme.state_coverage} ·{" "}
                              {getVerificationLabel(scheme)}
                            </span>
                            <span
                              className={`font-mono font-semibold tabular-nums shrink-0 ${
                                item.status === "eligible"
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              {item.status === "eligible"
                                ? `Likely Eligible (${item.score}%)`
                                : `Check Conditions (${item.score}%)`}
                            </span>
                          </div>

                          {/* Scheme Name */}
                          <div>
                            <Link
                              href={`/schemes/${scheme.slug}`}
                              className="font-display text-base font-bold text-[#0F2744] hover:text-[#1D4ED8] leading-snug block"
                            >
                              {scheme.name}
                            </Link>
                          </div>

                          {/* Benefit Description */}
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                            <strong className="text-[#0F2744]">Benefit:</strong>{" "}
                            {scheme.financial_assistance} — {scheme.description}
                          </p>

                          {/* Eligibility Match Explanation */}
                          <div className="rounded-lg border border-blue-100 bg-[#F5F9FF] px-3 py-2.5 text-xs text-slate-700 space-y-1">
                            <p>
                              <strong className="text-[#0F2744]">
                                Why it matches:
                              </strong>{" "}
                              {matchExplanation}
                            </p>
                            {item.verifyConditions.length > 0 && (
                              <p className="text-[11px] text-slate-600">
                                Note: {item.verifyConditions[0]}
                              </p>
                            )}
                          </div>

                          {/* Official Source & Verification Date */}
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-slate-600 pt-1">
                            <span className="truncate">
                              <strong className="text-[#0F2744]">
                                Official source:
                              </strong>{" "}
                              {scheme.official_url ? (
                                <a
                                  href={scheme.official_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5"
                                >
                                  {scheme.official_source}
                                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </a>
                              ) : (
                                scheme.official_source
                              )}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">
                              Verified:{" "}
                              {scheme.last_verified_date || "Pending review"}
                            </span>
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSave(scheme.scheme_id)}
                            aria-pressed={isSaved}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              isSaved
                                ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{isSaved ? "Saved" : "Save Scheme"}</span>
                          </button>

                          <Link
                            href={`/schemes/${scheme.slug}`}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] whitespace-nowrap"
                          >
                            <span>View Details</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {filteredRecommendations.length > 6 && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAllRecommended((v) => !v)}
                      className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300 cursor-pointer"
                    >
                      {showAllRecommended
                        ? "Show fewer schemes"
                        : `Show all ${filteredRecommendations.length} matched schemes`}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Missed-Benefit Discovery */}
          {missedBenefits.length > 0 && (
            <section
              aria-labelledby="missed-benefits-heading"
              className="rounded-xl border border-blue-200 bg-[#F8FBFF] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                    Missed-Benefit Discovery
                  </p>
                  <h2
                    id="missed-benefits-heading"
                    className="font-display text-xl font-bold text-[#0F2744] mt-0.5"
                  >
                    {t.dashboard.missedBenefitsTitle}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                    {t.dashboard.missedBenefitsSubtitle}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                  {missedBenefits.length} unexplored match
                  {missedBenefits.length === 1 ? "" : "es"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {missedBenefits.map((item) => {
                  const s = item.evaluation.scheme;
                  return (
                    <article
                      key={`missed-${s.scheme_id}`}
                      className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-600">
                            {s.government_level} · {s.state_coverage}
                          </span>
                          <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                            {item.evaluation.score}% profile match
                          </span>
                        </div>
                        <Link
                          href={`/schemes/${s.slug}`}
                          className="font-display text-sm font-bold text-[#0F2744] hover:text-[#1D4ED8] block"
                        >
                          {s.name}
                        </Link>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <strong className="text-[#0F2744]">Benefit:</strong>{" "}
                          {s.financial_assistance}
                        </p>
                        <p className="text-[11px] text-slate-600 bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200/80">
                          {item.priorityReason}. Next: {item.nextStepLabel}.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => toggleSave(s.scheme_id)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer"
                        >
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save to Watchlist</span>
                        </button>
                        <div className="flex items-center gap-3 text-xs font-semibold">
                          <Link
                            href={item.checklistHref}
                            className="text-slate-700 hover:text-[#1D4ED8]"
                          >
                            Docs
                          </Link>
                          <Link
                            href={`/schemes/${s.slug}`}
                            className="text-[#1D4ED8] hover:underline"
                          >
                            Review →
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Life-Stage Discovery */}
          <LifeStageDiscoverySection
            schemes={allSchemes}
            initialAge={profile.age}
            initialStudent={profile.is_student}
            initialFarmer={profile.is_farmer}
            initialEntrepreneur={profile.is_entrepreneur}
            initialDisability={profile.has_disability}
            initialGender={profile.gender}
            initialResidence={profile.residence_type}
            compact
          />

          {/* Eligibility Categories (6 Personalized Categories) */}
          <section
            aria-label="Eligibility categories"
            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F2744]">
                  Eligibility Categories
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Explore your personalized matches grouped across core citizen life areas.
                </p>
              </div>
              <Link
                href="/categories"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                All Categories →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
              {DASHBOARD_CATEGORIES.map((cat) => {
                const count = categoryMap[cat.id]?.length || 0;
                const active = selectedCategory === cat.id;
                const catTouchKey = `dash-cat:${cat.id}`;
                const catTouched = isTouched(catTouchKey);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={active}
                    {...getTouchProps(catTouchKey)}
                    className={`text-left rounded-lg border p-3 cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-1 hover:scale-[1.015] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-md hover:shadow-blue-900/10 active:-translate-y-1 active:scale-[1.015] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 ${
                      catTouched
                        ? "relative z-10 -translate-y-1.5 scale-[1.02] ring-2 ring-[#1D4ED8]/35 shadow-md shadow-blue-900/15"
                        : ""
                    } ${
                      active || catTouched
                        ? "border-[#1D4ED8] bg-[#F5F9FF]"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <CategoryIcon id={cat.id} />
                      <span className="font-mono text-xs font-bold text-[#0F2744] tabular-nums">
                        {count}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-bold text-[#0F2744]">
                      {cat.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                      {cat.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Category Personalized Results */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F2744]">
                  {
                    DASHBOARD_CATEGORIES.find((c) => c.id === selectedCategory)
                      ?.label
                  }{" "}
                  Recommendations ({selectedCategorySchemes.length})
                </h3>
              </div>

              {selectedCategorySchemes.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                  <span>
                    No high or partial matches found in this category for your current profile filters.
                  </span>
                  <Link
                    href="/schemes"
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Browse full catalog →
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedCategorySchemes.map((item) => {
                    const isSaved = effectiveSavedIds.includes(item.scheme.scheme_id);
                    return (
                      <div
                        key={`${selectedCategory}-${item.scheme.scheme_id}`}
                        className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/schemes/${item.scheme.slug}`}
                              className="text-sm font-bold text-[#0F2744] hover:text-[#1D4ED8]"
                            >
                              {item.scheme.name}
                            </Link>
                            <span className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums shrink-0">
                              {item.score}% match
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {item.scheme.financial_assistance}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.matchedRules[0] ||
                              item.verifyConditions[0] ||
                              item.scheme.state_coverage}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => toggleSave(item.scheme.scheme_id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8] cursor-pointer"
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" />
                            )}
                            {isSaved ? "Saved" : "Save Scheme"}
                          </button>
                          <Link
                            href={`/schemes/${item.scheme.slug}`}
                            className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                          >
                            View Details →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Application Reminders & Saved Scheme Deadlines */}
          <section
            id="application-reminders"
            aria-label="Application reminders and deadlines"
            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 scroll-mt-28"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F2744]">
                  Application Reminders & Saved Scheme Deadlines
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Track portal deadlines, document windows, and personal reminders for your saved schemes.
                </p>
              </div>
              <Link
                href="/notifications"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 whitespace-nowrap"
              >
                <Bell className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                Manage All Reminders
              </Link>
            </div>

            {reminders.length === 0 && savedSchemesList.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-6 text-center space-y-2.5">
                <p className="text-sm font-semibold text-[#0F2744]">
                  No saved schemes or reminders yet
                </p>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Save any scheme above or add a personal deadline reminder to keep track of official application windows.
                </p>
                <Link
                  href="/schemes"
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D]"
                >
                  Explore Schemes
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Personal Reminders */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Your Active Reminders ({unreadReminders.length})
                  </h3>
                  {reminders.length === 0 ? (
                    <div className="rounded-lg border border-slate-200 p-4 text-xs text-slate-600">
                      No custom reminders added yet.{" "}
                      <Link
                        href="/notifications"
                        className="font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Create one →
                      </Link>
                    </div>
                  ) : (
                    reminders.slice(0, 4).map((r) => (
                      <div
                        key={r.id}
                        className={`rounded-lg border p-3.5 flex items-start justify-between gap-3 ${
                          r.is_read
                            ? "border-slate-200 bg-slate-50/70 opacity-75"
                            : "border-blue-200 bg-[#F5F9FF]/60"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-xs font-bold text-[#0F2744]">
                            {r.title}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {r.message}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-mono tabular-nums">
                            {r.due_date && <span>Due: {r.due_date}</span>}
                            {r.scheme_name && (
                              <span className="font-sans text-[#1D4ED8]">
                                {r.scheme_name}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={updatingReminderId === r.id}
                          onClick={() => handleToggleReminder(r.id, r.is_read)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          {r.is_read ? "Reopen" : "Done"}
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Saved Schemes Deadlines */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Deadlines for Saved Schemes ({savedSchemesList.length})
                  </h3>
                  {savedSchemesList.length === 0 ? (
                    <div className="rounded-lg border border-slate-200 p-4 text-xs text-slate-600">
                      Save any scheme card to monitor its official application window and required documents here.
                    </div>
                  ) : (
                    savedSchemesList.slice(0, 4).map((s) => (
                      <div
                        key={s.scheme_id}
                        className="rounded-lg border border-slate-200 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/schemes/${s.slug}`}
                            className="text-xs font-bold text-[#0F2744] hover:text-[#1D4ED8]"
                          >
                            {s.name}
                          </Link>
                          <span className="text-[11px] font-mono text-slate-500 shrink-0">
                            {s.state_coverage}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          <strong className="text-[#0F2744]">Deadline:</strong>{" "}
                          {s.deadline}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-semibold">
                          <Link
                            href={`/documents?scheme=${encodeURIComponent(s.scheme_id)}`}
                            className="text-[#1D4ED8] hover:underline"
                          >
                            Document Checklist
                          </Link>
                          <Link
                            href={`/schemes/${s.slug}`}
                            className="text-slate-700 hover:text-[#1D4ED8]"
                          >
                            View Details →
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Smart Personalized Reminder Suggestions */}
            {suggestedReminders.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#1D4ED8]">
                    {t.dashboard.suggestedRemindersTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t.dashboard.suggestedRemindersSubtitle}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {suggestedReminders.map((sug) => (
                    <div
                      key={sug.key}
                      className="rounded-lg border border-blue-100 bg-[#F8FBFF] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-bold text-[#0F2744]">
                          {sug.title}
                        </p>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {sug.message}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500">
                          {sug.reason}
                          {sug.due_date ? ` · Suggested check-in: ${sug.due_date}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={addingSuggestionKey === sug.key}
                        onClick={() => handleAddSuggestedReminder(sug)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0F2744] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.dashboard.scheduleReminder}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Assisted Application Guidance & Nearby Citizen Centres */}
          {localCenters.length > 0 && (
            <section
              aria-label="Assisted application guidance and local centres"
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F2744]">
                    {t.dashboard.assistedCenterHeading}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Need help scanning certificates or submitting an official application? Visit a verified citizen facilitation centre near {profile.district || profile.state || "your area"}.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <Link href="/documents" className="text-[#1D4ED8] hover:underline">
                    Document Assistant
                  </Link>
                  <Link href="/services" className="text-[#0F2744] hover:text-[#1D4ED8]">
                    Full Directory →
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {localCenters.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-xs"
                  >
                    <p className="font-semibold text-[#1D4ED8] text-[11px]">
                      {c.service_type}
                    </p>
                    <p className="font-bold text-[#0F2744] text-sm">{c.name}</p>
                    <p className="text-slate-600">
                      {c.address}, {c.district}, {c.state}
                    </p>
                    <p className="text-slate-600 flex items-center gap-1.5 pt-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>{c.timings}</span>
                    </p>
                    {c.helpline && (
                      <p className="text-slate-600 flex items-center gap-1.5 font-mono tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>{c.helpline}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
