"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Filter,
  GitCompareArrows,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Scheme } from "@/lib/types";
import {
  EDUCATION_OPTIONS,
  OCCUPATION_OPTIONS,
  SCHEME_CATEGORIES,
} from "@/lib/constants/categories";
import {
  INDIAN_STATES_AND_UTS,
  getDistrictsForState,
} from "@/lib/constants/geography";
import {
  AGE_GROUP_OPTIONS,
  APPLICATION_STATUS_OPTIONS,
  BENEFIT_TYPE_OPTIONS,
  INCOME_BRACKET_OPTIONS,
  SOCIAL_CATEGORY_FILTER_OPTIONS,
  SORT_OPTIONS,
  buildSearchSuggestions,
  filterAndSortSchemes,
  type AgeGroupFilter,
  type BenefitTypeFilter,
  type IncomeBracketFilter,
  type SortOption,
} from "@/lib/scheme-search";
import { useApp } from "@/components/AppProvider";
import { SchemeCard } from "@/components/SchemeCard";

interface ExplorerFilterDefaults {
  q?: string;
  state?: string;
  district?: string;
  category?: string;
  level?: string;
  ageGroup?: string;
  gender?: string;
  occupation?: string;
  education?: string;
  incomeBracket?: string;
  socialCategory?: string;
  benefitType?: string;
  status?: string;
  age?: string;
  maxIncome?: string;
  verification?: string;
  sort?: string;
  view?: string;
  page?: string;
}

interface ParsedExplorerParams {
  q: string;
  state: string;
  district: string;
  category: string;
  level: string;
  ageGroup: AgeGroupFilter;
  gender: string;
  occupation: string;
  education: string;
  incomeBracket: IncomeBracketFilter;
  socialCategory: string;
  benefitType: BenefitTypeFilter;
  status: string;
  age: string;
  maxIncome: string;
  verification: string;
  sort: SortOption;
  view: "grid" | "list";
  page: number;
}

function parseDefaults(defaults: ExplorerFilterDefaults): ParsedExplorerParams {
  const pageNum = Math.max(1, Number(defaults.page || "1") || 1);
  return {
    q: defaults.q || "",
    state: defaults.state || "All",
    district: defaults.district || "All",
    category: defaults.category || "All",
    level: defaults.level || "All",
    ageGroup: (defaults.ageGroup || "All") as AgeGroupFilter,
    gender: defaults.gender || "All",
    occupation: defaults.occupation || "All",
    education: defaults.education || "All",
    incomeBracket: (defaults.incomeBracket || "All") as IncomeBracketFilter,
    socialCategory: defaults.socialCategory || "All",
    benefitType: (defaults.benefitType || "All") as BenefitTypeFilter,
    status: defaults.status || "All",
    age: defaults.age || "",
    maxIncome: defaults.maxIncome || "",
    verification: defaults.verification || "All",
    sort: (defaults.sort || "most_relevant") as SortOption,
    view: defaults.view === "list" ? "list" : "grid",
    page: pageNum,
  };
}

function readFiltersFromWindow(
  defaults: ExplorerFilterDefaults
): ParsedExplorerParams {
  if (typeof window === "undefined") {
    return parseDefaults(defaults);
  }
  const sp = new URLSearchParams(window.location.search);
  const rawView = sp.get("view") ?? defaults.view ?? "grid";
  const rawPage = sp.get("page") ?? defaults.page ?? "1";
  return {
    q: sp.get("q") ?? defaults.q ?? "",
    state: sp.get("state") ?? defaults.state ?? "All",
    district: sp.get("district") ?? defaults.district ?? "All",
    category: sp.get("category") ?? defaults.category ?? "All",
    level: sp.get("level") ?? defaults.level ?? "All",
    ageGroup: (sp.get("ageGroup") ??
      defaults.ageGroup ??
      "All") as AgeGroupFilter,
    gender: sp.get("gender") ?? defaults.gender ?? "All",
    occupation: sp.get("occupation") ?? defaults.occupation ?? "All",
    education: sp.get("education") ?? defaults.education ?? "All",
    incomeBracket: (sp.get("incomeBracket") ??
      defaults.incomeBracket ??
      "All") as IncomeBracketFilter,
    socialCategory:
      sp.get("socialCategory") ?? defaults.socialCategory ?? "All",
    benefitType: (sp.get("benefitType") ??
      defaults.benefitType ??
      "All") as BenefitTypeFilter,
    status: sp.get("status") ?? defaults.status ?? "All",
    age: sp.get("age") ?? defaults.age ?? "",
    maxIncome: sp.get("maxIncome") ?? defaults.maxIncome ?? "",
    verification: sp.get("verification") ?? defaults.verification ?? "All",
    sort: (sp.get("sort") ?? defaults.sort ?? "most_relevant") as SortOption,
    view: rawView === "list" ? "list" : "grid",
    page: Math.max(1, Number(rawPage) || 1),
  };
}

export function SchemeExplorerClient({
  initialSchemes,
  initialFilters,
  hideCategoryFilter = false,
}: {
  initialSchemes: Scheme[];
  initialFilters: ExplorerFilterDefaults;
  hideCategoryFilter?: boolean;
}) {
  const pathname = usePathname();
  const {
    isClientHydrated,
    currentNavId,
    replaceCurrentTrailUrl,
    compareIds,
    clearCompare,
  } = useApp();

  const initialResolved = readFiltersFromWindow(initialFilters);

  const [q, setQ] = useState(() =>
    isClientHydrated ? initialResolved.q : parseDefaults(initialFilters).q
  );
  const [state, setState] = useState(() =>
    isClientHydrated ? initialResolved.state : parseDefaults(initialFilters).state
  );
  const [district, setDistrict] = useState(() =>
    isClientHydrated
      ? initialResolved.district
      : parseDefaults(initialFilters).district
  );
  const [category, setCategory] = useState(() =>
    isClientHydrated
      ? initialResolved.category
      : parseDefaults(initialFilters).category
  );
  const [level, setLevel] = useState(() =>
    isClientHydrated ? initialResolved.level : parseDefaults(initialFilters).level
  );
  const [ageGroup, setAgeGroup] = useState<AgeGroupFilter>(() =>
    isClientHydrated
      ? initialResolved.ageGroup
      : parseDefaults(initialFilters).ageGroup
  );
  const [gender, setGender] = useState(() =>
    isClientHydrated
      ? initialResolved.gender
      : parseDefaults(initialFilters).gender
  );
  const [occupation, setOccupation] = useState(() =>
    isClientHydrated
      ? initialResolved.occupation
      : parseDefaults(initialFilters).occupation
  );
  const [education, setEducation] = useState(() =>
    isClientHydrated
      ? initialResolved.education
      : parseDefaults(initialFilters).education
  );
  const [incomeBracket, setIncomeBracket] = useState<IncomeBracketFilter>(() =>
    isClientHydrated
      ? initialResolved.incomeBracket
      : parseDefaults(initialFilters).incomeBracket
  );
  const [socialCategory, setSocialCategory] = useState(() =>
    isClientHydrated
      ? initialResolved.socialCategory
      : parseDefaults(initialFilters).socialCategory
  );
  const [benefitType, setBenefitType] = useState<BenefitTypeFilter>(() =>
    isClientHydrated
      ? initialResolved.benefitType
      : parseDefaults(initialFilters).benefitType
  );
  const [status, setStatus] = useState(() =>
    isClientHydrated
      ? initialResolved.status
      : parseDefaults(initialFilters).status
  );
  const [age, setAge] = useState(() =>
    isClientHydrated ? initialResolved.age : parseDefaults(initialFilters).age
  );
  const [maxIncome, setMaxIncome] = useState(() =>
    isClientHydrated
      ? initialResolved.maxIncome
      : parseDefaults(initialFilters).maxIncome
  );
  const [verification, setVerification] = useState(() =>
    isClientHydrated
      ? initialResolved.verification
      : parseDefaults(initialFilters).verification
  );
  const [sort, setSort] = useState<SortOption>(() =>
    isClientHydrated ? initialResolved.sort : parseDefaults(initialFilters).sort
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">(() =>
    isClientHydrated ? initialResolved.view : parseDefaults(initialFilters).view
  );
  const [pageSize, setPageSize] = useState<number>(6);
  const [currentPage, setCurrentPage] = useState<number>(() =>
    isClientHydrated ? initialResolved.page : parseDefaults(initialFilters).page
  );

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState<number>(-1);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);
  const searchSyncedRef = useRef(isClientHydrated);

  // Close search autocomplete dropdown when clicking/tapping outside searchWrapperRef
  React.useEffect(() => {
    if (!suggestionsOpen) return;
    function handleOutsidePointerDown(e: PointerEvent) {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setSuggestionsOpen(false);
        setActiveSuggestionIdx(-1);
      }
    }
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () =>
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [suggestionsOpen]);

  // Restore filters synchronously before paint on mount / Back / Forward navigation
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;

    const applyFromSearch = () => {
      const next = readFiltersFromWindow(initialFilters);
      searchSyncedRef.current = true;
      queueMicrotask(() => {
        setQ(next.q);
        setState(next.state);
        setDistrict(next.district);
        setCategory(next.category);
        setLevel(next.level);
        setAgeGroup(next.ageGroup);
        setGender(next.gender);
        setOccupation(next.occupation);
        setEducation(next.education);
        setIncomeBracket(next.incomeBracket);
        setSocialCategory(next.socialCategory);
        setBenefitType(next.benefitType);
        setStatus(next.status);
        setAge(next.age);
        setMaxIncome(next.maxIncome);
        setVerification(next.verification);
        setSort(next.sort);
        setViewMode(next.view);
        setCurrentPage(next.page);
      });
    };

    applyFromSearch();
    window.addEventListener("popstate", applyFromSearch);
    return () => window.removeEventListener("popstate", applyFromSearch);
  }, [currentNavId, initialFilters]);

  // Keep URL query parameters and current nav trail entry in sync with active filters
  useLayoutEffect(() => {
    if (typeof window === "undefined" || !searchSyncedRef.current) return;

    const sp = new URLSearchParams();
    const existingSub = new URLSearchParams(window.location.search).get("sub");
    if (existingSub) sp.set("sub", existingSub);
    if (q.trim()) sp.set("q", q);
    if (state !== "All") sp.set("state", state);
    if (district !== "All") sp.set("district", district);
    const defaultCategory = initialFilters.category || "All";
    if (category !== defaultCategory && category !== "All") {
      sp.set("category", category);
    } else if (!initialFilters.category && category !== "All") {
      sp.set("category", category);
    }
    if (level !== "All") sp.set("level", level);
    if (ageGroup !== "All") sp.set("ageGroup", ageGroup);
    if (gender !== "All") sp.set("gender", gender);
    if (occupation !== "All") sp.set("occupation", occupation);
    if (education !== "All") sp.set("education", education);
    if (incomeBracket !== "All") sp.set("incomeBracket", incomeBracket);
    if (socialCategory !== "All") sp.set("socialCategory", socialCategory);
    if (benefitType !== "All") sp.set("benefitType", benefitType);
    if (status !== "All") sp.set("status", status);
    if (age.trim()) sp.set("age", age);
    if (maxIncome.trim()) sp.set("maxIncome", maxIncome);
    if (verification !== "All") sp.set("verification", verification);
    if (sort !== "most_relevant") sp.set("sort", sort);
    if (viewMode !== "grid") sp.set("view", viewMode);
    if (currentPage > 1) sp.set("page", String(currentPage));

    const qs = sp.toString();
    const nextUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
    replaceCurrentTrailUrl(nextUrl);
  }, [
    pathname,
    q,
    state,
    district,
    category,
    level,
    ageGroup,
    gender,
    occupation,
    education,
    incomeBracket,
    socialCategory,
    benefitType,
    status,
    age,
    maxIncome,
    verification,
    sort,
    viewMode,
    currentPage,
    initialFilters.category,
    replaceCurrentTrailUrl,
  ]);

  const availableDistricts = useMemo(() => {
    if (state !== "All") {
      return getDistrictsForState(state);
    }
    // When All States is selected, offer West Bengal + popular metro districts
    return Array.from(
      new Set(
        INDIAN_STATES_AND_UTS.flatMap((s) =>
          s.name === "West Bengal" ? s.districts : s.districts.slice(0, 1)
        )
      )
    );
  }, [state]);

  const suggestions = useMemo(
    () => buildSearchSuggestions(initialSchemes, q, 7),
    [initialSchemes, q]
  );

  const { schemes: filteredSchemes, usedFuzzyFallback } = useMemo(
    () =>
      filterAndSortSchemes(initialSchemes, {
        q,
        level,
        state,
        district,
        ageGroup,
        age,
        gender,
        occupation,
        education,
        incomeBracket,
        maxIncome,
        socialCategory,
        benefitType,
        status,
        category,
        verification,
        sort,
      }),
    [
      initialSchemes,
      q,
      level,
      state,
      district,
      ageGroup,
      age,
      gender,
      occupation,
      education,
      incomeBracket,
      maxIncome,
      socialCategory,
      benefitType,
      status,
      category,
      verification,
      sort,
    ]
  );

  const totalPages = Math.max(1, Math.ceil(filteredSchemes.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSchemes = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredSchemes.slice(start, start + pageSize);
  }, [filteredSchemes, safePage, pageSize]);

  const startIdx =
    filteredSchemes.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(filteredSchemes.length, safePage * pageSize);

  const defaultCat = initialFilters.category || "All";

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (q.trim()) {
      chips.push({
        key: "q",
        label: `Search: "${q.trim()}"`,
        clear: () => {
          setQ("");
          setCurrentPage(1);
        },
      });
    }
    if (level !== "All") {
      chips.push({
        key: "level",
        label: `Level: ${level}`,
        clear: () => {
          setLevel("All");
          setCurrentPage(1);
        },
      });
    }
    if (state !== "All") {
      chips.push({
        key: "state",
        label: `State: ${state}`,
        clear: () => {
          setState("All");
          setDistrict("All");
          setCurrentPage(1);
        },
      });
    }
    if (district !== "All") {
      chips.push({
        key: "district",
        label: `District: ${district}`,
        clear: () => {
          setDistrict("All");
          setCurrentPage(1);
        },
      });
    }
    if (category !== defaultCat && category !== "All") {
      const catObj = SCHEME_CATEGORIES.find((c) => c.slug === category);
      chips.push({
        key: "category",
        label: `Category: ${catObj?.shortTitle || category}`,
        clear: () => {
          setCategory(defaultCat);
          setCurrentPage(1);
        },
      });
    }
    if (benefitType !== "All") {
      const bLabel =
        BENEFIT_TYPE_OPTIONS.find((b) => b.value === benefitType)?.label ||
        benefitType;
      chips.push({
        key: "benefitType",
        label: `Benefit: ${bLabel}`,
        clear: () => {
          setBenefitType("All");
          setCurrentPage(1);
        },
      });
    }
    if (status !== "All") {
      const sLabel =
        APPLICATION_STATUS_OPTIONS.find((st) => st.value === status)?.label ||
        status;
      chips.push({
        key: "status",
        label: `Status: ${sLabel}`,
        clear: () => {
          setStatus("All");
          setCurrentPage(1);
        },
      });
    }
    if (verification !== "All") {
      chips.push({
        key: "verification",
        label: `Verification: ${verification}`,
        clear: () => {
          setVerification("All");
          setCurrentPage(1);
        },
      });
    }
    if (ageGroup !== "All") {
      const aLabel =
        AGE_GROUP_OPTIONS.find((a) => a.value === ageGroup)?.label || ageGroup;
      chips.push({
        key: "ageGroup",
        label: aLabel,
        clear: () => {
          setAgeGroup("All");
          setCurrentPage(1);
        },
      });
    }
    if (age.trim()) {
      chips.push({
        key: "age",
        label: `Age: ${age} yrs`,
        clear: () => {
          setAge("");
          setCurrentPage(1);
        },
      });
    }
    if (gender !== "All") {
      chips.push({
        key: "gender",
        label: `Gender: ${gender}`,
        clear: () => {
          setGender("All");
          setCurrentPage(1);
        },
      });
    }
    if (occupation !== "All") {
      chips.push({
        key: "occupation",
        label: `Occupation: ${occupation}`,
        clear: () => {
          setOccupation("All");
          setCurrentPage(1);
        },
      });
    }
    if (education !== "All") {
      chips.push({
        key: "education",
        label: `Education: ${education}`,
        clear: () => {
          setEducation("All");
          setCurrentPage(1);
        },
      });
    }
    if (incomeBracket !== "All") {
      const iLabel =
        INCOME_BRACKET_OPTIONS.find((i) => i.value === incomeBracket)?.label ||
        incomeBracket;
      chips.push({
        key: "incomeBracket",
        label: iLabel,
        clear: () => {
          setIncomeBracket("All");
          setCurrentPage(1);
        },
      });
    }
    if (maxIncome.trim()) {
      chips.push({
        key: "maxIncome",
        label: `Income ≤ ₹${Number(maxIncome).toLocaleString("en-IN")}`,
        clear: () => {
          setMaxIncome("");
          setCurrentPage(1);
        },
      });
    }
    if (socialCategory !== "All") {
      chips.push({
        key: "socialCategory",
        label: `Social Category: ${socialCategory}`,
        clear: () => {
          setSocialCategory("All");
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [
    q,
    level,
    state,
    district,
    category,
    defaultCat,
    benefitType,
    status,
    verification,
    ageGroup,
    age,
    gender,
    occupation,
    education,
    incomeBracket,
    maxIncome,
    socialCategory,
  ]);

  function clearAllFilters() {
    setQ("");
    setState("All");
    setDistrict("All");
    setCategory(defaultCat);
    setLevel("All");
    setAgeGroup("All");
    setGender("All");
    setOccupation("All");
    setEducation("All");
    setIncomeBracket("All");
    setSocialCategory("All");
    setBenefitType("All");
    setStatus("All");
    setAge("");
    setMaxIncome("");
    setVerification("All");
    setCurrentPage(1);
  }

  function handleStateChange(nextState: string) {
    setState(nextState);
    if (nextState !== "All") {
      const nextDists = getDistrictsForState(nextState);
      if (district !== "All" && !nextDists.includes(district)) {
        setDistrict("All");
      }
    }
    setCurrentPage(1);
  }

  function handlePageChange(nextPage: number) {
    setCurrentPage(nextPage);
    if (resultsTopRef.current) {
      resultsTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleSuggestionPick(queryVal: string) {
    setQ(queryVal);
    setSuggestionsOpen(false);
    setActiveSuggestionIdx(-1);
    setCurrentPage(1);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!suggestionsOpen || suggestions.length === 0) {
      if (e.key === "ArrowDown") {
        setSuggestionsOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestionIdx((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestionIdx((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === "Enter") {
      if (activeSuggestionIdx >= 0) {
        e.preventDefault();
        const chosen = suggestions[activeSuggestionIdx];
        if (chosen) {
          handleSuggestionPick(chosen.queryValue);
          return;
        }
      }
      setSuggestionsOpen(false);
      setActiveSuggestionIdx(-1);
    } else if (e.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveSuggestionIdx(-1);
    }
  }

  const filterFormControls = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0F2744]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
          Refine Directory
        </span>
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Clear all filters
        </button>
      </div>

      {/* Government Level */}
      <div className="space-y-1.5">
        <label
          htmlFor="filter-level"
          className="block text-xs font-semibold text-[#0F2744]"
        >
          Government Level
        </label>
        <select
          id="filter-level"
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
        >
          <option value="All">All Levels (Central, State, District)</option>
          <option value="Central">Central Government</option>
          <option value="State">State Government</option>
          <option value="District">District Program</option>
        </select>
      </div>

      {/* State & District */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="space-y-1.5">
          <label
            htmlFor="filter-state"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            State / Union Territory
          </label>
          <select
            id="filter-state"
            value={state}
            onChange={(e) => handleStateChange(e.target.value)}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All States & UTs (incl. Central)</option>
            {INDIAN_STATES_AND_UTS.map((st) => (
              <option key={st.code} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-district"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            District
          </label>
          <select
            id="filter-district"
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All Districts</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category & Benefit Type */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        {!hideCategoryFilter && (
          <div className="space-y-1.5">
            <label
              htmlFor="filter-category"
              className="block text-xs font-semibold text-[#0F2744]"
            >
              Scheme Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">All Scheme Categories</option>
              {SCHEME_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.shortTitle}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="filter-benefit-type"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Benefit Type
          </label>
          <select
            id="filter-benefit-type"
            value={benefitType}
            onChange={(e) => {
              setBenefitType(e.target.value as BenefitTypeFilter);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            {BENEFIT_TYPE_OPTIONS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Application Status & Verification */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="space-y-1.5">
          <label
            htmlFor="filter-status"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Application Status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            {APPLICATION_STATUS_OPTIONS.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-verification"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Source Verification
          </label>
          <select
            id="filter-verification"
            value={verification}
            onChange={(e) => {
              setVerification(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All Verification Statuses</option>
            <option value="verified_official">Verified Official</option>
            <option value="demo_sample">Demonstration Sample</option>
            <option value="unverified">Unverified — Confirm Locally</option>
            <option value="needs_review">Needs Review</option>
          </select>
        </div>
      </div>

      {/* Demographics & Eligibility Criteria */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="space-y-1.5">
          <label
            htmlFor="filter-age-group"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Age Group
          </label>
          <select
            id="filter-age-group"
            value={ageGroup}
            onChange={(e) => {
              setAgeGroup(e.target.value as AgeGroupFilter);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            {AGE_GROUP_OPTIONS.map((ag) => (
              <option key={ag.value} value={ag.value}>
                {ag.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-exact-age"
            className="block text-[11px] font-medium text-slate-600"
          >
            Or exact age (years)
          </label>
          <input
            id="filter-exact-age"
            type="number"
            min={0}
            max={120}
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="e.g. 21"
            className="w-full min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-gender"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Gender Eligibility
          </label>
          <select
            id="filter-gender"
            value={gender}
            onChange={(e) => {
              setGender(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">Any Gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-occupation"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Occupation
          </label>
          <select
            id="filter-occupation"
            value={occupation}
            onChange={(e) => {
              setOccupation(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All Occupations</option>
            {OCCUPATION_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-education"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Education Level
          </label>
          <select
            id="filter-education"
            value={education}
            onChange={(e) => {
              setEducation(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All Education Levels</option>
            {EDUCATION_OPTIONS.map((ed) => (
              <option key={ed} value={ed}>
                {ed}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-income-bracket"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Annual Family Income
          </label>
          <select
            id="filter-income-bracket"
            value={incomeBracket}
            onChange={(e) => {
              setIncomeBracket(e.target.value as IncomeBracketFilter);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            {INCOME_BRACKET_OPTIONS.map((inc) => (
              <option key={inc.value} value={inc.value}>
                {inc.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-exact-income"
            className="block text-[11px] font-medium text-slate-600"
          >
            Or exact annual income (₹)
          </label>
          <input
            id="filter-exact-income"
            type="number"
            min={0}
            step={10000}
            value={maxIncome}
            onChange={(e) => {
              setMaxIncome(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="e.g. 200000"
            className="w-full min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-social-category"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            Social Category (when applicable)
          </label>
          <select
            id="filter-social-category"
            value={socialCategory}
            onChange={(e) => {
              setSocialCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            {SOCIAL_CATEGORY_FILTER_OPTIONS.map((sc) => (
              <option key={sc.value} value={sc.value}>
                {sc.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500 leading-snug">
            Includes universal schemes and prioritizes category-specific provisions.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Primary Search Bar with Suggestions */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <div
          ref={searchWrapperRef}
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setSuggestionsOpen(false);
              setActiveSuggestionIdx(-1);
            }
          }}
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                role="combobox"
                aria-expanded={suggestionsOpen}
                aria-autocomplete="list"
                aria-controls="scheme-search-suggestions"
                aria-label="Search schemes by name, department, benefit, audience, keyword, state, or district"
                value={q}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSuggestionsOpen(true);
                  setActiveSuggestionIdx(-1);
                  setCurrentPage(1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search by scheme name, department, benefit type, target audience, state, or district..."
                className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white pl-10 pr-10 py-2 text-sm text-[#0F2744] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              aria-controls="mobile-explorer-filters"
              className="lg:hidden min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300 cursor-pointer whitespace-nowrap"
            >
              <Filter className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                Filters
                {activeFilterChips.length > 0
                  ? ` (${activeFilterChips.length})`
                  : ""}
              </span>
            </button>
          </div>

          {/* Search Autocomplete Dropdown */}
          {suggestionsOpen && suggestions.length > 0 && (
            <div
              id="scheme-search-suggestions"
              role="listbox"
              aria-label="Search suggestions"
              className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden"
            >
              <div className="px-3.5 py-2 border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {q.trim() ? "Matching Suggestions" : "Popular Searches"}
              </div>
              <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {suggestions.map((item, idx) => (
                  <li
                    key={item.id}
                    role="option"
                    aria-selected={activeSuggestionIdx === idx}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSuggestionPick(item.queryValue);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        activeSuggestionIdx === idx
                          ? "bg-[#F5F9FF]"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F2744] truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.sublabel}
                        </p>
                      </div>
                      <span className="text-[11px] font-medium text-[#1D4ED8] shrink-0">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Active Filters Summary Strip */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-500">
              Active filters:
            </span>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                aria-label={`Remove ${chip.label}`}
                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-[#F5F9FF] px-2.5 py-1 text-xs font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-[#1D4ED8]" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline ml-1 cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Mobile / Tablet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          id="mobile-explorer-filters"
          className="lg:hidden rounded-xl border border-slate-200 bg-white p-4"
        >
          {filterFormControls}
        </div>
      )}

      {/* Comparison Tray when schemes added */}
      {compareIds.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-[#F5F9FF] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
            <GitCompareArrows className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span className="tabular-nums">
              {compareIds.length} of 4 schemes selected for side-by-side comparison
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs font-medium text-slate-600 hover:text-red-700 cursor-pointer"
            >
              Clear
            </button>
            <Link
              href="/compare"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap"
            >
              <span>Compare Schemes</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Sidebar + Main Directory Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar Filters */}
        <aside
          aria-label="Scheme directory filters"
          className="hidden lg:block w-72 shrink-0 rounded-xl border border-slate-200 bg-white p-4"
        >
          {filterFormControls}
        </aside>

        {/* Results Column */}
        <div ref={resultsTopRef} className="flex-1 min-w-0 w-full space-y-4 scroll-mt-28">
          {/* Toolbar: Count, Sort, Page Size, View Mode */}
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
                Showing{" "}
                <strong className="text-[#0F2744]">
                  {startIdx}–{endIdx}
                </strong>{" "}
                of{" "}
                <strong className="text-[#0F2744]">
                  {filteredSchemes.length}
                </strong>{" "}
                {filteredSchemes.length === 1 ? "scheme" : "schemes"}
              </p>
              {usedFuzzyFallback && (
                <p className="text-xs font-medium text-[#1D4ED8]">
                  Showing typo-tolerant matches for &ldquo;{q.trim()}&rdquo;
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-medium whitespace-nowrap">Sort by:</span>
                <select
                  aria-label="Sort schemes"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as SortOption);
                    setCurrentPage(1);
                  }}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-medium whitespace-nowrap">Per page:</span>
                <select
                  aria-label="Schemes per page"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none tabular-nums"
                >
                  <option value={6}>6</option>
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                </select>
              </label>

              <div
                role="group"
                aria-label="View mode"
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  aria-label="Grid view"
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-white text-[#1D4ED8] shadow-xs"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  aria-label="List view"
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === "list"
                      ? "bg-white text-[#1D4ED8] shadow-xs"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>List</span>
                </button>
              </div>
            </div>
          </div>

          {/* Empty State OR Results Cards */}
          {filteredSchemes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#0F2744]">
                No matching government schemes found
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                No schemes matched your combined search query and filter criteria. Try clearing one or more filters or run a personalized check with the Eligibility Checker.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all filters
                </button>
                <Link
                  href="/eligibility"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300"
                >
                  Open Eligibility Checker
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedSchemes.map((s) => (
                <SchemeCard key={s.scheme_id} scheme={s} view="grid" />
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              {paginatedSchemes.map((s) => (
                <SchemeCard key={s.scheme_id} scheme={s} view="list" />
              ))}
            </div>
          )}

          {/* Pagination */}
          {filteredSchemes.length > 0 && totalPages > 1 && (
            <nav
              aria-label="Scheme directory pagination"
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-xs text-slate-600 tabular-nums">
                Page <strong className="text-[#0F2744]">{safePage}</strong> of{" "}
                <strong className="text-[#0F2744]">{totalPages}</strong>
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => handlePageChange(safePage - 1)}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      aria-current={safePage === pageNum ? "page" : undefined}
                      className={`min-h-[38px] min-w-[38px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums cursor-pointer ${
                        safePage === pageNum
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                          : "border-slate-200 bg-white text-[#0F2744] hover:bg-slate-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => handlePageChange(safePage + 1)}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
