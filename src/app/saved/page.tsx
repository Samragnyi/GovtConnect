"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { Scheme } from "@/lib/types";
import { SchemeCard } from "@/components/SchemeCard";

export default function SavedSchemesPage() {
  const { user, authLoading, savedIds, toggleSave, ui } = useApp();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/schemes", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as { schemes: Scheme[] };
          setSchemes(data.schemes);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const savedSchemes = useMemo(() => {
    if (savedIds.length === 0 || schemes.length === 0) return [];
    const byId = new Map(schemes.map((s) => [s.scheme_id, s]));
    return savedIds
      .map((id) => byId.get(id))
      .filter((s): s is Scheme => Boolean(s));
  }, [schemes, savedIds]);

  const isLoading = loading || authLoading;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
            <Bookmark className="h-6 w-6 sm:h-7 sm:w-7 text-[#1D4ED8] shrink-0" aria-hidden="true" />
            <span>
              {ui.dashboard.savedCountLabel}
              {!isLoading ? ` (${savedSchemes.length})` : ""}
            </span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {user ? (
              ui.dashboard.savedSyncedNote
            ) : (
              <>
                {ui.dashboard.savedBrowserNote}{" "}
                <Link
                  href="/auth/login"
                  className="font-semibold text-[#1D4ED8] hover:underline"
                >
                  {ui.navigation.login}
                </Link>
              </>
            )}
          </p>
        </div>
        <Link
          href="/schemes"
          className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
        >
          {ui.dashboard.discoverMoreSchemes}
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">{ui.dashboard.loadingSavedSchemes}</p>
        </div>
      ) : savedSchemes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
            <Bookmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="font-display text-lg font-semibold text-[#0F2744]">
            {ui.dashboard.noSavedTitle}
          </p>
          <p className="mx-auto max-w-md text-sm text-slate-600">
            {ui.dashboard.noSavedBody}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/schemes"
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
            >
              {ui.dashboard.browseSchemes}
            </Link>
            <Link
              href="/eligibility"
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-[#0F2744] hover:bg-slate-50 transition-colors"
            >
              {ui.navigation.eligibilityChecker}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {savedSchemes.map((s) => (
            <div key={s.scheme_id} className="flex flex-col gap-2 [&>article]:flex-1">
              <SchemeCard scheme={s} />
              <button
                type="button"
                onClick={() => void toggleSave(s.scheme_id)}
                className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 px-1 py-0.5 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ui.dashboard.removeBookmark}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
