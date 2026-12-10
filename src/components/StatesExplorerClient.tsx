"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Search } from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import type { Scheme, ServiceCenter } from "@/lib/types";
import { SchemeCard } from "@/components/SchemeCard";
import { useApp } from "@/components/AppProvider";

interface StatesUiSnapshot {
  selectedState: string;
  selectedDistrict: string;
  stateSearch: string;
}

export function StatesExplorerClient({
  schemes,
  serviceCenters,
}: {
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
}) {
  const { isClientHydrated, currentNavId, getEntryPageState, setEntryPageState } =
    useApp();
  const initialSaved = isClientHydrated
    ? getEntryPageState<StatesUiSnapshot>("states")
    : null;

  const [selectedState, setSelectedState] = useState(
    () => initialSaved?.selectedState || "West Bengal"
  );
  const [selectedDistrict, setSelectedDistrict] = useState(
    () => initialSaved?.selectedDistrict || "All"
  );
  const [stateSearch, setStateSearch] = useState(
    () => initialSaved?.stateSearch || ""
  );

  useLayoutEffect(() => {
    const saved = getEntryPageState<StatesUiSnapshot>("states");
    if (!saved) return;
    queueMicrotask(() => {
      setSelectedState(saved.selectedState || "West Bengal");
      setSelectedDistrict(saved.selectedDistrict || "All");
      setStateSearch(saved.stateSearch || "");
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<StatesUiSnapshot>("states", {
      selectedState,
      selectedDistrict,
      stateSearch,
    });
  }, [
    isClientHydrated,
    selectedState,
    selectedDistrict,
    stateSearch,
    setEntryPageState,
  ]);

  const stateObj = useMemo(
    () =>
      INDIAN_STATES_AND_UTS.find((s) => s.name === selectedState) ||
      INDIAN_STATES_AND_UTS[0],
    [selectedState]
  );

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return INDIAN_STATES_AND_UTS;
    return INDIAN_STATES_AND_UTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [stateSearch]);

  const matchingSchemes = useMemo(() => {
    return schemes.filter((s) => {
      const stateMatch =
        s.state_coverage === "All India" ||
        s.state_coverage.toLowerCase() === selectedState.toLowerCase();
      if (!stateMatch) return false;
      if (
        selectedDistrict !== "All" &&
        !s.district_coverage.toLowerCase().startsWith("all")
      ) {
        return s.district_coverage
          .toLowerCase()
          .includes(selectedDistrict.toLowerCase());
      }
      return true;
    });
  }, [schemes, selectedState, selectedDistrict]);

  const matchingCenters = useMemo(() => {
    return serviceCenters.filter((c) => {
      const stOk = c.state === "All India" || c.state === selectedState;
      if (!stOk) return false;
      if (selectedDistrict !== "All") {
        return (
          c.district === "All Districts" || c.district === selectedDistrict
        );
      }
      return true;
    });
  }, [serviceCenters, selectedState, selectedDistrict]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Sidebar: All 28 States + 8 UTs */}
      <aside className="lg:col-span-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm space-y-3 h-fit">
        <h2 className="text-sm font-bold text-[#0F2744]">
          States & Union Territories ({INDIAN_STATES_AND_UTS.length})
        </h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={stateSearch}
            onChange={(e) => setStateSearch(e.target.value)}
            placeholder="Find state or UT..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="max-h-[460px] overflow-y-auto space-y-1 pr-1">
          {filteredStates.map((st) => {
            const active = st.name === selectedState;
            return (
              <button
                key={st.code}
                type="button"
                onClick={() => {
                  setSelectedState(st.name);
                  setSelectedDistrict("All");
                }}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition cursor-pointer ${
                  active
                    ? "bg-[#1D4ED8] text-white font-semibold"
                    : "hover:bg-blue-50 text-slate-700"
                }`}
              >
                <span>{st.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : st.pilotStatus.startsWith("Pilot")
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {st.pilotStatus.startsWith("Pilot") ? "Pilot" : st.code}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Main Area */}
      <div className="lg:col-span-8 space-y-6">
        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-[#0F2744]">
                  {stateObj.name}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                    stateObj.pilotStatus.startsWith("Pilot")
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-blue-50 text-blue-800 border-blue-200"
                  }`}
                >
                  {stateObj.pilotStatus}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {stateObj.type} • Showing Central (All-India) programs plus available {stateObj.name} state & district schemes.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter by District
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="All">All Districts ({stateObj.districts.length})</option>
                {stateObj.districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {stateObj.pilotStatus !== "Pilot Region (Deep Coverage)" && (
            <div className="rounded-xl border border-blue-100 bg-[#F5F9FF] p-3.5 text-xs text-slate-700">
              <strong>Coverage Note:</strong> State-specific schemes for {stateObj.name} are being progressively onboarded and verified. Central Government schemes below remain applicable nationwide subject to individual eligibility rules.
            </div>
          )}
        </div>

        {/* Local Facilitation Centers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-700" />
              Public Facilitation Centres ({matchingCenters.length})
            </h3>
            <Link
              href="/services"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Full Service Directory →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchingCenters.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-3.5 text-xs space-y-1"
              >
                <p className="font-semibold text-[#0F2744]">{c.name}</p>
                <p className="text-blue-800 font-medium">{c.service_type}</p>
                <p className="text-slate-600 flex items-start gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                  {c.district}, {c.state} — {c.address}
                </p>
                <p className="text-slate-500">Timings: {c.timings}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Schemes */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-[#0F2744]">
            Available Schemes ({matchingSchemes.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {matchingSchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
