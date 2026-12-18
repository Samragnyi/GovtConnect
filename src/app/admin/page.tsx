"use client";

import React, { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type {
  DiscoveryCategory,
  FeedbackTicket,
  Scheme,
  SchemeCategorySlug,
  VerificationLog,
  VerificationStatus,
} from "@/lib/types";
import { SCHEME_CATEGORIES } from "@/lib/constants/categories";
import { useApp } from "@/components/AppProvider";
import { VerificationBadge } from "@/components/VerificationBadge";
import { AdminMaintenancePanel } from "@/components/AdminMaintenancePanel";

interface AnalyticsData {
  totalSchemes: number;
  totalUsers: number;
  totalApplications: number;
  openTicketsCount: number;
  byCategory: Record<string, number>;
  byVerification: Record<string, number>;
}

type AdminTab =
  | "overview"
  | "schemes"
  | "categories"
  | "verification"
  | "tickets"
  | "maintenance"
  | "deploy";

export default function AdminDashboardPage() {
  const {
    user,
    authLoading,
    notify,
    isClientHydrated,
    currentNavId,
    getEntryPageState,
    setEntryPageState,
  } = useApp();
  const [tab, setTab] = useState<AdminTab>(() => {
    const saved = isClientHydrated
      ? getEntryPageState<AdminTab>("admin_tab")
      : null;
    return saved || "overview";
  });

  useLayoutEffect(() => {
    const saved = getEntryPageState<AdminTab>("admin_tab");
    if (!saved) return;
    queueMicrotask(() => {
      setTab(saved);
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState("admin_tab", tab);
  }, [isClientHydrated, tab, setEntryPageState]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [categoriesList, setCategoriesList] = useState<
    Array<DiscoveryCategory & { matchedSchemeCount?: number }>
  >([]);
  const [tickets, setTickets] = useState<FeedbackTicket[]>([]);
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Create scheme form state
  const [newName, setNewName] = useState("");
  const [newId, setNewId] = useState("");
  const [newDept, setNewDept] = useState("");
  const [newLevel, setNewLevel] = useState<"Central" | "State" | "District" | "Local">("State");
  const [newState, setNewState] = useState("West Bengal");
  const [newCategory, setNewCategory] = useState<SchemeCategorySlug>("scholarships");
  const [newDesc, setNewDesc] = useState("");
  const [newAssist, setNewAssist] = useState("");
  const [newUrl, setNewUrl] = useState("");

  // Create category form state
  const [catTitle, setCatTitle] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catAudience, setCatAudience] = useState("");
  const [catIntro, setCatIntro] = useState("");
  const [catOverview, setCatOverview] = useState("");
  const [catSubcategories, setCatSubcategories] = useState("");
  const [catKeywords, setCatKeywords] = useState("");
  const [catBenefits, setCatBenefits] = useState("");
  const [catEligibility, setCatEligibility] = useState("");
  const [catDocuments, setCatDocuments] = useState("");
  const [catFinSummary, setCatFinSummary] = useState("");
  const [catFaqQ, setCatFaqQ] = useState("");
  const [catFaqA, setCatFaqA] = useState("");

  // Verification modal/inline state
  const [verifyNotes, setVerifyNotes] = useState<Record<string, string>>({});
  const [confirmDeleteSchemeId, setConfirmDeleteSchemeId] = useState<string | null>(
    null
  );

  async function loadOverview() {
    setLoading(true);
    try {
      const [ovRes, catRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);
      if (ovRes.ok) {
        const data = await ovRes.json();
        setAnalytics(data.analytics);
        setSchemes(data.schemes);
        setTickets(data.tickets);
        setLogs(data.verificationLogs);
      }
      if (catRes.ok) {
        const cData = await catRes.json();
        setCategoriesList(cData.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "admin" && user.role !== "verifier")) {
      return;
    }
    let active = true;
    async function init() {
      try {
        const [ovRes, catRes] = await Promise.all([
          fetch("/api/admin/overview", { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);
        if (ovRes.ok && active) {
          const data = await ovRes.json();
          setAnalytics(data.analytics);
          setSchemes(data.schemes);
          setTickets(data.tickets);
          setLogs(data.verificationLogs);
        }
        if (catRes.ok && active) {
          const cData = await catRes.json();
          setCategoriesList(cData.categories || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-600">
        Loading governance workspace...
      </div>
    );
  }

  if (!user || (user.role !== "admin" && user.role !== "verifier")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-amber-200 bg-white p-8 shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Admin & Content Verification Access Required
          </h1>
          <p className="text-sm text-slate-600">
            This module is protected by Role-Based Access Control (RBAC). Sign in with an <strong>admin</strong> or <strong>verifier</strong> account to manage schemes and verify content.
          </p>
          <Link
            href="/auth/login"
            className="inline-block rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-600">
        Loading governance workspace...
      </div>
    );
  }

  async function handleCreateScheme(e: React.FormEvent) {
    e.preventDefault();
    const slug = newName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const res = await fetch("/api/schemes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheme_id: newId.trim().toUpperCase(),
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        name: newName,
        description: newDesc,
        department: newDept,
        government_level: newLevel,
        state_coverage: newState,
        district_coverage: "All Districts",
        category: newCategory,
        target_beneficiaries: ["Eligible citizens per official circular"],
        financial_assistance: newAssist || "Unavailable / Check official portal",
        official_url: newUrl.trim() ? newUrl.trim() : null,
        official_source: newDept,
        verification_status: "unverified",
        is_demonstration_data: true,
        status: "under_review",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to add scheme.", "error");
      return;
    }
    setNewName("");
    setNewId("");
    setNewDept("");
    setNewDesc("");
    setNewAssist("");
    setNewUrl("");
    notify("Scheme added to Content Verification queue.", "success");
    await loadOverview();
  }

  async function handleDeleteScheme(schemeId: string) {
    const res = await fetch(`/api/schemes/${encodeURIComponent(schemeId)}`, {
      method: "DELETE",
    });
    setConfirmDeleteSchemeId(null);
    if (res.ok) {
      notify("Scheme deleted.", "info");
      await loadOverview();
    } else {
      const d = await res.json();
      notify(d.error || "Only admins can delete schemes.", "error");
    }
  }

  async function handleVerify(
    schemeId: string,
    newStatus: VerificationStatus,
    schemeStatus: Scheme["status"]
  ) {
    const notes =
      verifyNotes[schemeId]?.trim() ||
      `Status updated to ${newStatus} by ${user?.full_name}`;
    const res = await fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheme_id: schemeId,
        new_status: newStatus,
        scheme_status: schemeStatus,
        notes,
        is_demonstration_data: newStatus !== "verified_official",
      }),
    });
    if (res.ok) {
      notify(`Verification recorded for ${schemeId}.`, "success");
      await loadOverview();
    } else {
      notify("Failed to record verification.", "error");
    }
  }

  async function resolveTicket(
    ticketId: string,
    status: FeedbackTicket["status"]
  ) {
    const res = await fetch("/api/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: ticketId,
        status,
        resolution_note:
          status === "resolved"
            ? `Reviewed and resolved by ${user?.full_name}`
            : "Under review by verification team",
      }),
    });
    if (res.ok) {
      notify("Ticket status updated.", "success");
      await loadOverview();
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
            <ShieldCheck className="h-7 w-7 text-blue-700" />
            Admin & Content Verification Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong>{user.full_name}</strong> ({user.role.toUpperCase()})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["overview", "Admin Analytics"],
              ["schemes", "Scheme Management"],
              ["categories", `Categories (${categoriesList.length})`],
              ["verification", "Content Verification"],
              ["tickets", `Corrections & Support (${tickets.length})`],
              ["maintenance", "Maintenance & Links"],
              ["deploy", "Deploy & Monitoring"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                tab === id
                  ? "bg-[#0F2744] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {tab === "overview" && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Total Schemes</p>
              <p className="text-3xl font-bold text-[#0F2744] mt-1">
                {analytics.totalSchemes}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Registered Citizens</p>
              <p className="text-3xl font-bold text-[#1D4ED8] mt-1">
                {analytics.totalUsers}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Tracked Applications</p>
              <p className="text-3xl font-bold text-[#0F2744] mt-1">
                {analytics.totalApplications}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm">
              <p className="text-xs text-amber-900">Open Verification / Support Tickets</p>
              <p className="text-3xl font-bold text-amber-800 mt-1">
                {analytics.openTicketsCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-[#0F2744]">
                Schemes by Verification Status
              </h2>
              <div className="space-y-2 text-sm">
                {Object.entries(analytics.byVerification).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between border-b border-slate-100 pb-2"
                  >
                    <span className="font-mono text-xs text-slate-600">{k}</span>
                    <span className="font-bold text-[#0F2744]">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-[#0F2744]">
                Schemes by Category
              </h2>
              <div className="space-y-2 text-sm">
                {Object.entries(analytics.byCategory).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between border-b border-slate-100 pb-2"
                  >
                    <span className="text-xs text-slate-600">{k}</span>
                    <span className="font-bold text-[#0F2744]">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scheme Management Tab */}
      {tab === "schemes" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateScheme}
            className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-700" />
              Add New Scheme Record (Enters Unverified Queue)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder="Scheme ID (e.g., WB-EDU-DEMO-017)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Official Scheme Name"
                className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                placeholder="Government Department"
                className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={newLevel}
                onChange={(e) =>
                  setNewLevel(e.target.value as "Central" | "State" | "District" | "Local")
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="Central">Central</option>
                <option value="State">State</option>
                <option value="District">District</option>
                <option value="Local">Local</option>
              </select>
              <input
                required
                value={newState}
                onChange={(e) => setNewState(e.target.value)}
                placeholder="State (e.g., West Bengal or All India)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as SchemeCategorySlug)
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {SCHEME_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortTitle}
                  </option>
                ))}
              </select>
              <input
                value={newAssist}
                onChange={(e) => setNewAssist(e.target.value)}
                placeholder="Financial Assistance (or leave blank if unavailable)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="Official .gov.in URL (optional)"
                className="sm:col-span-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                required
                minLength={10}
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Accurate scheme description..."
                className="sm:col-span-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0F2744] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
            >
              Create Scheme Record
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F5F9FF] border-b border-slate-200">
                <tr>
                  <th className="p-3.5 font-bold text-[#0F2744]">Scheme</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Coverage</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Verification</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schemes.map((s) => (
                  <tr key={s.scheme_id}>
                    <td className="p-3.5">
                      <Link
                        href={`/schemes/${s.slug}`}
                        className="font-semibold text-[#0F2744] hover:text-blue-700"
                      >
                        {s.name}
                      </Link>
                      <p className="text-[11px] font-mono text-slate-500">
                        {s.scheme_id}
                      </p>
                    </td>
                    <td className="p-3.5 text-slate-600 text-xs">
                      {s.government_level} • {s.state_coverage}
                    </td>
                    <td className="p-3.5">
                      <VerificationBadge
                        status={s.verification_status}
                        isDemo={s.is_demonstration_data}
                      />
                    </td>
                    <td className="p-3.5">
                      {user.role === "admin" &&
                        (confirmDeleteSchemeId === s.scheme_id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteScheme(s.scheme_id)}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSchemeId(null)}
                              className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSchemeId(s.scheme_id)}
                            aria-label={`Delete scheme ${s.name}`}
                            className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                          </button>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Data-Driven Categories Tab */}
      {tab === "categories" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const finalSlug = (
                catSlug.trim() ||
                catTitle
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "")
              )
                .toLowerCase()
                .replace(/[^a-z0-9-]+/g, "");
              const kwList = catKeywords
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              const subList = catSubcategories
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .map((sTitle) => ({
                  slug: sTitle
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, ""),
                  title: sTitle,
                  description: `Explore schemes related to ${sTitle.toLowerCase()} under ${catTitle}.`,
                  keywords: [sTitle.toLowerCase(), ...kwList.slice(0, 2)],
                }));
              const res = await fetch("/api/categories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  slug: finalSlug,
                  title: catTitle.trim(),
                  short_title: catTitle.trim(),
                  description: catIntro.trim(),
                  intro: catIntro.trim(),
                  overview: catOverview.trim() || catIntro.trim(),
                  audience: catAudience.trim() || "Eligible Indian citizens",
                  icon_name: "LayoutGrid",
                  illustration_key: "civic",
                  subcategories: subList,
                  available_benefits: catBenefits
                    .split("\n")
                    .map((x) => x.trim())
                    .filter(Boolean),
                  eligibility_conditions: catEligibility
                    .split("\n")
                    .map((x) => x.trim())
                    .filter(Boolean),
                  financial_assistance_summary: catFinSummary.trim(),
                  essential_documents: catDocuments
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean),
                  faqs:
                    catFaqQ.trim() && catFaqA.trim()
                      ? [{ question: catFaqQ.trim(), answer: catFaqA.trim() }]
                      : [],
                  related_slugs: ["social-welfare", "economically-weaker-sections"],
                  match_rules: { keywords: kwList },
                  sort_order: categoriesList.length + 1,
                }),
              });
              const data = await res.json();
              if (!res.ok) {
                notify(data.error || "Failed to add category.", "error");
                return;
              }
              setCatTitle("");
              setCatSlug("");
              setCatAudience("");
              setCatIntro("");
              setCatOverview("");
              setCatSubcategories("");
              setCatKeywords("");
              setCatBenefits("");
              setCatEligibility("");
              setCatDocuments("");
              setCatFinSummary("");
              setCatFaqQ("");
              setCatFaqA("");
              notify(
                `Category "${data.category.title}" added and live at /categories/${data.category.slug}`,
                "success"
              );
              await loadOverview();
            }}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#1D4ED8]" />
              Add Data-Driven Discovery Category (Live Without Rebuild)
            </h2>
            <p className="text-xs text-slate-600">
              Categories added here immediately generate a dedicated landing page at <code className="font-mono text-[#1D4ED8]">/categories/[slug]</code> with dynamic scheme matching, subcategories, overview, benefits, documents, and FAQs.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={catTitle}
                onChange={(e) => setCatTitle(e.target.value)}
                placeholder="Category Title (e.g., Artisans & Weavers)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="URL Slug (auto if blank, e.g. artisans-weavers)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
              />
              <input
                required
                value={catAudience}
                onChange={(e) => setCatAudience(e.target.value)}
                placeholder="Target Audience (e.g., Handloom artisans & craftspeople)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                minLength={10}
                value={catIntro}
                onChange={(e) => setCatIntro(e.target.value)}
                placeholder="Short Introduction (shown on hub & landing hero)..."
                className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={catKeywords}
                onChange={(e) => setCatKeywords(e.target.value)}
                placeholder="Scheme Match Keywords (comma-separated, e.g. mudra, skill, artisan)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={catSubcategories}
                onChange={(e) => setCatSubcategories(e.target.value)}
                placeholder="Subcategories (comma-separated, e.g. Toolkit aid, Credit access, Marketing)"
                className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={catFinSummary}
                onChange={(e) => setCatFinSummary(e.target.value)}
                placeholder="Financial Assistance Summary"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={catOverview}
                onChange={(e) => setCatOverview(e.target.value)}
                placeholder="Category Overview paragraph..."
                className="sm:col-span-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={catBenefits}
                onChange={(e) => setCatBenefits(e.target.value)}
                placeholder="Available Benefits (one per line)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={catEligibility}
                onChange={(e) => setCatEligibility(e.target.value)}
                placeholder="Key Eligibility Conditions (one per line)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={catDocuments}
                onChange={(e) => setCatDocuments(e.target.value)}
                placeholder="Required Documents (comma-separated)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={catFaqQ}
                onChange={(e) => setCatFaqQ(e.target.value)}
                placeholder="FAQ Question (optional)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={catFaqA}
                onChange={(e) => setCatFaqA(e.target.value)}
                placeholder="FAQ Answer (optional)"
                className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#0F2744] px-5 py-2 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
            >
              Publish Category Page
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F5F9FF] border-b border-slate-200">
                <tr>
                  <th className="p-3.5 font-bold text-[#0F2744]">Category Title</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Slug</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Subcategories</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Matched Schemes</th>
                  <th className="p-3.5 font-bold text-[#0F2744]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoriesList.map((cat) => (
                  <tr key={cat.id}>
                    <td className="p-3.5 font-semibold text-[#0F2744]">
                      <Link
                        href={`/categories/${cat.slug}`}
                        className="hover:text-[#1D4ED8] hover:underline"
                      >
                        {cat.title}
                      </Link>
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-500">
                      /categories/{cat.slug}
                    </td>
                    <td className="p-3.5 font-mono text-xs tabular-nums text-slate-600">
                      {cat.subcategories.length}
                    </td>
                    <td className="p-3.5 font-mono text-xs tabular-nums text-[#0F2744] font-semibold">
                      {cat.matchedSchemeCount ?? 0}
                    </td>
                    <td className="p-3.5 flex items-center gap-3">
                      <Link
                        href={`/categories/${cat.slug}`}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Open Page
                      </Link>
                      {user.role === "admin" && cat.sort_order > 15 && (
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await fetch(
                              `/api/categories?slug=${encodeURIComponent(cat.slug)}`,
                              { method: "DELETE" }
                            );
                            if (r.ok) {
                              notify("Custom category removed.", "info");
                              await loadOverview();
                            }
                          }}
                          className="text-xs text-red-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Content Verification Tab */}
      {tab === "verification" && (
        <div className="space-y-6">
          <div className="space-y-4">
            {schemes.map((s) => (
              <div
                key={s.scheme_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#0F2744]">{s.name}</p>
                    <p className="text-xs font-mono text-slate-500">
                      {s.scheme_id} • Last Verified: {s.last_verified_date || "Never"}
                    </p>
                  </div>
                  <VerificationBadge
                    status={s.verification_status}
                    isDemo={s.is_demonstration_data}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={verifyNotes[s.scheme_id] || ""}
                    onChange={(e) =>
                      setVerifyNotes((prev) => ({
                        ...prev,
                        [s.scheme_id]: e.target.value,
                      }))
                    }
                    placeholder="Verification audit note (e.g., Confirmed circular # on wb.gov.in)..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleVerify(s.scheme_id, "verified_official", "active")
                      }
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      Mark Verified
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleVerify(s.scheme_id, "demo_sample", "active")
                      }
                      className="rounded-lg border border-[#0F2744] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors cursor-pointer"
                    >
                      Demo Sample
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleVerify(s.scheme_id, "unverified", "under_review")
                      }
                      className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800 cursor-pointer"
                    >
                      Flag Unverified
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-blue-700" />
              Recent Verification Audit Trail
            </h2>
            <div className="space-y-2 text-xs">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="rounded-lg bg-[#F8FBFF] border border-blue-100 p-3 flex flex-wrap justify-between gap-2"
                >
                  <div>
                    <strong className="text-[#0F2744]">{l.scheme_id}</strong>:{" "}
                    {l.previous_status} →{" "}
                    <span className="font-semibold text-blue-800">
                      {l.new_status}
                    </span>
                    <p className="text-slate-600 mt-0.5">{l.notes}</p>
                  </div>
                  <div className="text-right text-slate-500">
                    <p>{l.verifier_name}</p>
                    <p>{new Date(l.verified_at).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tickets Tab */}
      {tab === "tickets" && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {t.ticket_type}
                  </span>
                  <span className="font-bold text-[#0F2744] text-sm">
                    {t.subject}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      t.status === "resolved"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{t.description}</p>
                {t.scheme_id && (
                  <p className="text-[11px] font-mono text-blue-800">
                    Scheme: {t.scheme_id}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {t.status !== "resolved" && (
                  <button
                    type="button"
                    onClick={() => resolveTicket(t.id, "resolved")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Maintenance & Links Tab */}
      {tab === "maintenance" && <AdminMaintenancePanel mode="maintenance" />}

      {/* Deployment & Monitoring Tab */}
      {tab === "deploy" && <AdminMaintenancePanel mode="deploy" />}
    </div>
  );
}
