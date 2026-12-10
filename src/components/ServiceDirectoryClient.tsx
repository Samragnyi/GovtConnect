"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Building2, Clock, ExternalLink, MapPin, Phone, Search } from "lucide-react";
import { INDIAN_STATES_AND_UTS, getDistrictsForState } from "@/lib/constants/geography";
import type { ServiceCenter } from "@/lib/types";
import { LevelBadge, VerificationBadge } from "@/components/VerificationBadge";
import { useApp } from "@/components/AppProvider";

interface ServiceUiSnapshot {
  q: string;
  state: string;
  district: string;
}

export function ServiceDirectoryClient({
  initialCenters,
}: {
  initialCenters: ServiceCenter[];
}) {
  const { isClientHydrated, currentNavId, getEntryPageState, setEntryPageState } =
    useApp();
  const initialSaved = isClientHydrated
    ? getEntryPageState<ServiceUiSnapshot>("services")
    : null;

  const [q, setQ] = useState(() => initialSaved?.q || "");
  const [state, setState] = useState(() => initialSaved?.state || "All");
  const [district, setDistrict] = useState(
    () => initialSaved?.district || "All"
  );

  useLayoutEffect(() => {
    const saved = getEntryPageState<ServiceUiSnapshot>("services");
    if (!saved) return;
    queueMicrotask(() => {
      setQ(saved.q || "");
      setState(saved.state || "All");
      setDistrict(saved.district || "All");
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<ServiceUiSnapshot>("services", { q, state, district });
  }, [isClientHydrated, q, state, district, setEntryPageState]);

  const districts = useMemo(
    () => (state === "All" ? [] : getDistrictsForState(state)),
    [state]
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return initialCenters.filter((c) => {
      if (state !== "All" && c.state !== "All India" && c.state !== state) {
        return false;
      }
      if (
        district !== "All" &&
        c.district !== "All Districts" &&
        c.district !== district
      ) {
        return false;
      }
      if (query) {
        const hay = `${c.name} ${c.service_type} ${c.district} ${c.state} ${c.address}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [initialCenters, q, state, district]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search BSK, CSC, Employment Exchange..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by state"
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setDistrict("All");
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="All">All States & Central Networks</option>
          {INDIAN_STATES_AND_UTS.map((s) => (
            <option key={s.code} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by district"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          disabled={districts.length === 0}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none disabled:bg-slate-50"
        >
          <option value="All">All Districts</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((c) => (
          <article
            key={c.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <LevelBadge level={c.government_level} />
              <VerificationBadge status={c.verification_status} isDemo />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#0F2744] flex items-start gap-2">
                <Building2 className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                <span>{c.name}</span>
              </h2>
              <p className="text-xs font-medium text-blue-800 mt-1">
                {c.service_type}
              </p>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {c.district}, {c.state} — {c.address}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span>{c.timings}</span>
              </p>
              <p className="flex items-start gap-2">
                <Phone className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span>Helpline: {c.helpline || "Unavailable"}</span>
              </p>
            </div>

            {c.official_url && (
              <div className="pt-2 border-t border-slate-100">
                <a
                  href={c.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Visit Official Directory / Portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
