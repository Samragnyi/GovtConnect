"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { Scheme } from "@/lib/types";
import { SchemeCard } from "@/components/SchemeCard";

export default function SavedSchemesPage() {
  const { user, savedIds, toggleSave } = useApp();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/schemes", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { schemes: Scheme[] };
          setSchemes(data.schemes);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const savedSchemes = schemes.filter((s) => savedIds.includes(s.scheme_id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
            <Bookmark className="h-7 w-7 text-blue-700" />
            Saved Schemes ({savedSchemes.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user
              ? "Synced with your GovtConnect account."
              : "Stored in this browser. Sign in to sync saved schemes across devices."}
          </p>
        </div>
        <Link
          href="/schemes"
          className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
        >
          Discover More Schemes
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-slate-600">Loading saved schemes...</p>
      ) : savedSchemes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <p className="font-semibold text-[#0F2744]">No saved schemes yet</p>
          <p className="text-sm text-slate-600">
            Click &ldquo;Save&rdquo; on any scheme card to bookmark it for quick document preparation and tracking.
          </p>
          <Link
            href="/schemes"
            className="inline-block rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse Schemes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedSchemes.map((s) => (
            <div key={s.scheme_id} className="space-y-2">
              <SchemeCard scheme={s} />
              <button
                type="button"
                onClick={() => toggleSave(s.scheme_id)}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 px-1 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Remove bookmark
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
