"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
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
  detectQueryGenderIntent,
  filterAndSortSchemes,
  profileGenderToFilter,
  type AgeGroupFilter,
  type BenefitTypeFilter,
  type IncomeBracketFilter,
  type SortOption,
} from "@/lib/scheme-search";
import { useApp } from "@/components/AppProvider";
import { SchemeCard } from "@/components/SchemeCard";
import {
  localizeDistrictName,
  localizeOption,
  localizeStateName,
} from "@/lib/locales/helpers";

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
    user,
    profile,
    authLoading,
    language,
    ui,
    translate,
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
  const pageSize = 6;
  const [currentPage, setCurrentPage] = useState<number>(() =>
    isClientHydrated ? initialResolved.page : parseDefaults(initialFilters).page
  );

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState<number>(-1);
  const [canScrollDesktopUp, setCanScrollDesktopUp] = useState(false);
  const [canScrollDesktopDown, setCanScrollDesktopDown] = useState(false);
  const [canScrollMobileUp, setCanScrollMobileUp] = useState(false);
  const [canScrollMobileDown, setCanScrollMobileDown] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);
  const desktopFiltersScrollRef = useRef<HTMLDivElement | null>(null);
  const mobileFiltersScrollRef = useRef<HTMLDivElement | null>(null);
  const searchSyncedRef = useRef(isClientHydrated);
  const [genderManuallySet, setGenderManuallySet] = useState<boolean>(() =>
    isClientHydrated && typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).has("gender")
      : false
  );
  const lastUserIdRef = useRef<string | null | undefined>(user?.id);

  const syncFilterScrollButtons = useCallback(
    (
      el: HTMLDivElement | null,
      setCanUp: React.Dispatch<React.SetStateAction<boolean>>,
      setCanDown: React.Dispatch<React.SetStateAction<boolean>>
    ) => {
      if (!el) return;
      setCanUp(el.scrollTop > 4);
      setCanDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    },
    []
  );

  useEffect(() => {
    const updateAllScrollStates = () => {
      syncFilterScrollButtons(
        desktopFiltersScrollRef.current,
        setCanScrollDesktopUp,
        setCanScrollDesktopDown
      );
      syncFilterScrollButtons(
        mobileFiltersScrollRef.current,
        setCanScrollMobileUp,
        setCanScrollMobileDown
      );
    };

    const rafId = window.requestAnimationFrame(updateAllScrollStates);
    window.addEventListener("resize", updateAllScrollStates);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateAllScrollStates);
    };
  }, [mobileFiltersOpen, hideCategoryFilter, state, syncFilterScrollButtons]);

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
      const hasUrlGender = new URLSearchParams(window.location.search).has("gender");
      searchSyncedRef.current = true;
      queueMicrotask(() => {
        setQ(next.q);
        setState(next.state);
        setDistrict(next.district);
        setCategory(next.category);
        setLevel(next.level);
        setAgeGroup(next.ageGroup);
        setGender(next.gender);
        if (hasUrlGender) {
          setGenderManuallySet(true);
        }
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

  // Apply signed-in user's profile gender on /schemes when no explicit URL gender filter was set
  useEffect(() => {
    let cancelled = false;
    const prevUserId = lastUserIdRef.current;
    const userChanged = user?.id !== prevUserId;
    if (userChanged) {
      lastUserIdRef.current = user?.id;
    }

    const hasUrlGender =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("gender");
    const nextManuallySet = userChanged && !hasUrlGender ? false : genderManuallySet;

    if (userChanged && !hasUrlGender && genderManuallySet) {
      queueMicrotask(() => {
        if (!cancelled) setGenderManuallySet(false);
      });
    }

    if (authLoading || hideCategoryFilter || hasUrlGender || nextManuallySet) {
      return () => {
        cancelled = true;
      };
    }

    const profileGenderFilter = profileGenderToFilter(profile?.gender);
    if (
      profileGenderFilter !== "All" &&
      category !== "women-child" &&
      !(profileGenderFilter === "Male" && detectQueryGenderIntent(q).explicitFemale) &&
      gender !== profileGenderFilter
    ) {
      queueMicrotask(() => {
        if (!cancelled) setGender(profileGenderFilter);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    authLoading,
    hideCategoryFilter,
    genderManuallySet,
    profile?.gender,
    category,
    q,
    gender,
  ]);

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
    const profileGenderFilter = profileGenderToFilter(profile?.gender);
    if (gender !== "All") {
      sp.set("gender", gender);
    } else if (
      genderManuallySet &&
      !hideCategoryFilter &&
      profileGenderFilter !== "All"
    ) {
      sp.set("gender", "All");
    }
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
    if (viewMode === "grid" && currentPage > 1) sp.set("page", String(currentPage));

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
    genderManuallySet,
    hideCategoryFilter,
    profile?.gender,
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

  // If gender was auto-applied from profile (not locked manually) and the user
  // explicitly searches for women-specific schemes or picks women-child category,
  // allow those results instead of showing an empty screen.
  const effectiveGender = useMemo(() => {
    if (
      !hideCategoryFilter &&
      !genderManuallySet &&
      gender === "Male" &&
      (category === "women-child" || detectQueryGenderIntent(q).explicitFemale)
    ) {
      return "All";
    }
    return gender;
  }, [hideCategoryFilter, genderManuallySet, gender, category, q]);

  const suggestionProfileGender = useMemo(() => {
    if (hideCategoryFilter) return undefined;
    if (effectiveGender !== "All") return effectiveGender;
    return genderManuallySet ? undefined : profile?.gender;
  }, [hideCategoryFilter, effectiveGender, genderManuallySet, profile?.gender]);

  const suggestions = useMemo(
    () =>
      buildSearchSuggestions(
        initialSchemes,
        q,
        7,
        language,
        suggestionProfileGender
      ),
    [initialSchemes, q, language, suggestionProfileGender]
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
        gender: effectiveGender,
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
      effectiveGender,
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

  const effectivePageSize =
    viewMode === "list" ? Math.max(filteredSchemes.length, 1) : pageSize;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredSchemes.length / effectivePageSize)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSchemes = useMemo(() => {
    const start = (safePage - 1) * effectivePageSize;
    return filteredSchemes.slice(start, start + effectivePageSize);
  }, [filteredSchemes, safePage, effectivePageSize]);

  const defaultCat = initialFilters.category || "All";

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (q.trim()) {
      chips.push({
        key: "q",
        label: `${ui.schemes.chipSearch} "${q.trim()}"`,
        clear: () => {
          setQ("");
          setCurrentPage(1);
        },
      });
    }
    if (level !== "All") {
      chips.push({
        key: "level",
        label: `${ui.schemes.chipLevel} ${localizeOption("governmentLevel", level, language)}`,
        clear: () => {
          setLevel("All");
          setCurrentPage(1);
        },
      });
    }
    if (state !== "All") {
      chips.push({
        key: "state",
        label: `${ui.schemes.chipState} ${localizeStateName(state, language)}`,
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
        label: `${ui.schemes.chipDistrict} ${localizeDistrictName(district, language)}`,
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
        label: `${ui.schemes.chipCategory} ${localizeOption("categoryShort", catObj?.slug || category, language)}`,
        clear: () => {
          setCategory(defaultCat);
          setCurrentPage(1);
        },
      });
    }
    if (benefitType !== "All") {
      chips.push({
        key: "benefitType",
        label: `${ui.schemes.chipBenefit} ${localizeOption("benefitType", benefitType, language)}`,
        clear: () => {
          setBenefitType("All");
          setCurrentPage(1);
        },
      });
    }
    if (status !== "All") {
      const sLabel =
        status === "verified_open"
          ? ui.schemes.statusOptVerifiedOpen
          : status === "active"
          ? ui.schemes.statusOptActive
          : status === "upcoming"
          ? ui.schemes.statusOptUpcoming
          : status === "closed"
          ? ui.schemes.statusOptClosed
          : ui.schemes.statusOptUnderReview;
      chips.push({
        key: "status",
        label: `${ui.schemes.chipStatus} ${sLabel}`,
        clear: () => {
          setStatus("All");
          setCurrentPage(1);
        },
      });
    }
    if (verification !== "All") {
      chips.push({
        key: "verification",
        label: `${ui.schemes.chipVerification} ${localizeOption("verificationStatus", verification, language)}`,
        clear: () => {
          setVerification("All");
          setCurrentPage(1);
        },
      });
    }
    if (ageGroup !== "All") {
      const aLabel =
        ageGroup === "children_teens"
          ? ui.schemes.ageOptChildren
          : ageGroup === "young_adults"
          ? ui.schemes.ageOptYouth
          : ageGroup === "adults"
          ? ui.schemes.ageOptAdults
          : ui.schemes.ageOptSeniors;
      chips.push({
        key: "ageGroup",
        label: `${ui.schemes.chipAge} ${aLabel}`,
        clear: () => {
          setAgeGroup("All");
          setCurrentPage(1);
        },
      });
    }
    if (age.trim()) {
      chips.push({
        key: "age",
        label: `${ui.schemes.chipAge} ${age} ${ui.common.yrsShort}`,
        clear: () => {
          setAge("");
          setCurrentPage(1);
        },
      });
    }
    if (effectiveGender !== "All") {
      chips.push({
        key: "gender",
        label: `${ui.schemes.chipGender} ${localizeOption("gender", effectiveGender, language)}`,
        clear: () => {
          setGenderManuallySet(true);
          setGender("All");
          setCurrentPage(1);
        },
      });
    }
    if (occupation !== "All") {
      chips.push({
        key: "occupation",
        label: `${ui.schemes.chipOccupation} ${localizeOption("occupation", occupation, language)}`,
        clear: () => {
          setOccupation("All");
          setCurrentPage(1);
        },
      });
    }
    if (education !== "All") {
      chips.push({
        key: "education",
        label: `${ui.schemes.chipEducation} ${localizeOption("education", education, language)}`,
        clear: () => {
          setEducation("All");
          setCurrentPage(1);
        },
      });
    }
    if (incomeBracket !== "All") {
      const iLabel =
        incomeBracket === "up_to_1l"
          ? ui.schemes.incomeOpt1L
          : incomeBracket === "up_to_2_5l"
          ? ui.schemes.incomeOpt2_5L
          : incomeBracket === "up_to_5l"
          ? ui.schemes.incomeOpt5L
          : incomeBracket === "up_to_8l"
          ? ui.schemes.incomeOpt8L
          : ui.schemes.incomeOptAbove8L;
      chips.push({
        key: "incomeBracket",
        label: `${ui.schemes.chipIncome} ${iLabel}`,
        clear: () => {
          setIncomeBracket("All");
          setCurrentPage(1);
        },
      });
    }
    if (maxIncome.trim()) {
      chips.push({
        key: "maxIncome",
        label: `${ui.schemes.chipIncome} ≤ ₹${Number(maxIncome).toLocaleString("en-IN")}`,
        clear: () => {
          setMaxIncome("");
          setCurrentPage(1);
        },
      });
    }
    if (socialCategory !== "All") {
      chips.push({
        key: "socialCategory",
        label: `${ui.schemes.chipSocialCategory} ${localizeOption("socialCategory", socialCategory, language)}`,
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
    effectiveGender,
    occupation,
    education,
    incomeBracket,
    maxIncome,
    socialCategory,
    language,
    ui,
  ]);

  function clearAllFilters() {
    setQ("");
    setState("All");
    setDistrict("All");
    setCategory(defaultCat);
    setLevel("All");
    setAgeGroup("All");
    setGenderManuallySet(true);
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

  function scrollFilterPanelBy(el: HTMLDivElement | null, delta: number) {
    if (!el) return;
    el.scrollBy({ top: delta, behavior: "smooth" });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuggestionsOpen(false);
    setActiveSuggestionIdx(-1);
    setCurrentPage(1);
    if (!q.trim()) {
      searchInputRef.current?.focus();
      return;
    }
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  const filterPanelHeader = (
    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 shrink-0">
      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0F2744]">
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
        {ui.schemes.filtersHeading}
      </span>
      <button
        type="button"
        onClick={clearAllFilters}
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
        {ui.common.clearAllFilters}
      </button>
    </div>
  );

  const filterFormControls = (
    <div className="space-y-4">

      {/* Government Level */}
      <div className="space-y-1.5">
        <label
          htmlFor="filter-level"
          className="block text-xs font-semibold text-[#0F2744]"
        >
          {ui.schemes.levelFilter}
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
          <option value="All">{ui.schemes.allLevels}</option>
          <option value="Central">{localizeOption("governmentLevel", "Central", language)}</option>
          <option value="State">{localizeOption("governmentLevel", "State", language)}</option>
          <option value="District">{localizeOption("governmentLevel", "District", language)}</option>
        </select>
      </div>

      {/* State & District */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="space-y-1.5">
          <label
            htmlFor="filter-state"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.stateFilter}
          </label>
          <select
            id="filter-state"
            value={state}
            onChange={(e) => handleStateChange(e.target.value)}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">{ui.schemes.allStatesInclCentral}</option>
            {INDIAN_STATES_AND_UTS.map((st) => (
              <option key={st.code} value={st.name}>
                {localizeStateName(st.name, language)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-district"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.districtFilter}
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
            <option value="All">{ui.common.allDistricts}</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>
                {localizeDistrictName(d, language)}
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
              {ui.schemes.categoryFilter}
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
              <option value="All">{ui.schemes.allCategories}</option>
              {SCHEME_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {localizeOption("categoryShort", c.slug, language)}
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
            {ui.schemes.benefitTypeFilter}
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
                {localizeOption("benefitType", b.value, language)}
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
            {ui.schemes.statusFilter}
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
                {st.value === "All"
                  ? ui.schemes.statusOptAll
                  : st.value === "verified_open"
                  ? ui.schemes.statusOptVerifiedOpen
                  : st.value === "active"
                  ? ui.schemes.statusOptActive
                  : st.value === "upcoming"
                  ? ui.schemes.statusOptUpcoming
                  : st.value === "closed"
                  ? ui.schemes.statusOptClosed
                  : ui.schemes.statusOptUnderReview}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-verification"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.verificationFilter}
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
            <option value="All">{ui.schemes.allVerification}</option>
            <option value="verified_official">{localizeOption("verificationStatus", "verified_official", language)}</option>
            <option value="demo_sample">{localizeOption("verificationStatus", "demo_sample", language)}</option>
            <option value="unverified">{localizeOption("verificationStatus", "unverified", language)}</option>
            <option value="needs_review">{localizeOption("verificationStatus", "needs_review", language)}</option>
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
            {ui.schemes.ageGroupLabel}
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
                {ag.value === "All"
                  ? ui.schemes.ageOptAll
                  : ag.value === "children_teens"
                  ? ui.schemes.ageOptChildren
                  : ag.value === "young_adults"
                  ? ui.schemes.ageOptYouth
                  : ag.value === "adults"
                  ? ui.schemes.ageOptAdults
                  : ui.schemes.ageOptSeniors}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-exact-age"
            className="block text-[11px] font-medium text-slate-600"
          >
            {ui.schemes.exactAgeLabel}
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
            placeholder={ui.schemes.exactAgePlaceholder}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-gender"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.genderFilter}
          </label>
          <select
            id="filter-gender"
            value={effectiveGender}
            onChange={(e) => {
              setGenderManuallySet(true);
              setGender(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">{localizeOption("gender", "All", language)}</option>
            <option value="Female">{localizeOption("gender", "Female", language)}</option>
            <option value="Male">{localizeOption("gender", "Male", language)}</option>
            <option value="Other">{localizeOption("gender", "Other", language)}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-occupation"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.occupationFilterLabel}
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
            <option value="All">{ui.schemes.allOccupations}</option>
            {OCCUPATION_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {localizeOption("occupation", o, language)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-education"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.educationFilterLabel}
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
            <option value="All">{ui.schemes.allEducationLevels}</option>
            {EDUCATION_OPTIONS.map((ed) => (
              <option key={ed} value={ed}>
                {localizeOption("education", ed, language)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-income-bracket"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.incomeRangeFilter}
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
                {inc.value === "All"
                  ? ui.schemes.incomeOptAll
                  : inc.value === "up_to_1l"
                  ? ui.schemes.incomeOpt1L
                  : inc.value === "up_to_2_5l"
                  ? ui.schemes.incomeOpt2_5L
                  : inc.value === "up_to_5l"
                  ? ui.schemes.incomeOpt5L
                  : inc.value === "up_to_8l"
                  ? ui.schemes.incomeOpt8L
                  : ui.schemes.incomeOptAbove8L}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-exact-income"
            className="block text-[11px] font-medium text-slate-600"
          >
            {ui.schemes.exactIncomeLabel}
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
            placeholder={ui.schemes.exactIncomePlaceholder}
            className="w-full min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filter-social-category"
            className="block text-xs font-semibold text-[#0F2744]"
          >
            {ui.schemes.socialCatReqLabel}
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
                {localizeOption("socialCategory", sc.value, language)}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500 leading-snug">
            {ui.schemes.socialCatNote}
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
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                role="combobox"
                aria-expanded={suggestionsOpen}
                aria-autocomplete="list"
                aria-controls="scheme-search-suggestions"
                aria-label={ui.schemes.searchLabel}
                value={q}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSuggestionsOpen(true);
                  setActiveSuggestionIdx(-1);
                  setCurrentPage(1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={ui.schemes.searchPlaceholder}
                className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white pl-10 pr-10 py-2 text-sm text-[#0F2744] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setCurrentPage(1);
                  }}
                  aria-label={ui.schemes.clearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{ui.common.search}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              aria-controls="mobile-explorer-filters"
              className="lg:hidden min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300 cursor-pointer whitespace-nowrap"
            >
              <Filter className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {ui.schemes.openFilterDrawer}
                {activeFilterChips.length > 0
                  ? ` (${activeFilterChips.length})`
                  : ""}
              </span>
            </button>
          </form>

          {/* Search Autocomplete Dropdown */}
          {suggestionsOpen && suggestions.length > 0 && (
            <div
              id="scheme-search-suggestions"
              role="listbox"
              aria-label={ui.schemes.searchSuggestionsAria}
              className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden"
            >
              <div className="px-3.5 py-2 border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {q.trim()
                  ? ui.schemes.matchingSuggestions
                  : ui.schemes.popularSearches}
              </div>
              <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {suggestions.map((item, idx) => {
                  const localizedKind =
                    item.kind === "Scheme"
                      ? ui.schemes.suggestionKindScheme
                      : item.kind === "Department"
                      ? ui.schemes.suggestionKindDepartment
                      : item.kind === "Benefit"
                      ? ui.schemes.suggestionKindBenefit
                      : item.kind === "Audience"
                      ? ui.schemes.suggestionKindAudience
                      : ui.schemes.suggestionKindLocation;
                  return (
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
                          {localizedKind}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Active Filters Summary Strip */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-500">
              {ui.schemes.activeFiltersLabel}
            </span>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                aria-label={translate("common.removeFilterAria", {
                  label: chip.label,
                })}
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
              {ui.common.clearAllFilters}
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Mobile / Tablet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          id="mobile-explorer-filters"
          className="lg:hidden rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[72vh] scroll-mt-24"
        >
          <div className="px-4 pt-4">{filterPanelHeader}</div>
          <div
            ref={mobileFiltersScrollRef}
            onScroll={(e) =>
              syncFilterScrollButtons(
                e.currentTarget,
                setCanScrollMobileUp,
                setCanScrollMobileDown
              )
            }
            className="flex-1 overflow-y-auto px-4 py-3.5 scroll-smooth"
          >
            {filterFormControls}
          </div>
          <div className="px-3 py-2.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!canScrollMobileUp}
              aria-label={ui.schemes.scrollFiltersUpAria}
              onClick={() => scrollFilterPanelBy(mobileFiltersScrollRef.current, -260)}
              className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronUp className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>{ui.schemes.scrollFiltersUp}</span>
            </button>
            <button
              type="button"
              disabled={!canScrollMobileDown}
              aria-label={ui.schemes.scrollFiltersDownAria}
              onClick={() => scrollFilterPanelBy(mobileFiltersScrollRef.current, 260)}
              className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>{ui.schemes.scrollFiltersDown}</span>
            </button>
          </div>
        </div>
      )}

      {/* Comparison Tray when schemes added */}
      {compareIds.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-[#F5F9FF] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
            <GitCompareArrows className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span className="tabular-nums">
              {translate("schemes.compareTrayCount", {
                count: compareIds.length,
              })}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs font-medium text-slate-600 hover:text-red-700 cursor-pointer"
            >
              {ui.common.clear}
            </button>
            <Link
              href="/compare"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] whitespace-nowrap"
            >
              <span>{ui.common.compare}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Sidebar + Main Directory Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar Filters */}
        <aside
          id="desktop-explorer-filters"
          aria-label={ui.schemes.filtersHeading}
          className="hidden lg:flex lg:flex-col w-72 shrink-0 rounded-xl border border-slate-200 bg-white lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] scroll-mt-24 overflow-hidden"
        >
          <div className="px-4 pt-4">{filterPanelHeader}</div>
          <div
            ref={desktopFiltersScrollRef}
            onScroll={(e) =>
              syncFilterScrollButtons(
                e.currentTarget,
                setCanScrollDesktopUp,
                setCanScrollDesktopDown
              )
            }
            className="flex-1 overflow-y-auto px-4 py-3.5 scroll-smooth"
          >
            {filterFormControls}
          </div>
          <div className="px-3 py-2.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!canScrollDesktopUp}
              aria-label={ui.schemes.scrollFiltersUpAria}
              onClick={() => scrollFilterPanelBy(desktopFiltersScrollRef.current, -260)}
              className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronUp className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>{ui.schemes.scrollFiltersUp}</span>
            </button>
            <button
              type="button"
              disabled={!canScrollDesktopDown}
              aria-label={ui.schemes.scrollFiltersDownAria}
              onClick={() => scrollFilterPanelBy(desktopFiltersScrollRef.current, 260)}
              className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2744] hover:border-blue-300 hover:bg-[#F5F9FF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>{ui.schemes.scrollFiltersDown}</span>
            </button>
          </div>
        </aside>

        {/* Results Column */}
        <div ref={resultsTopRef} className="flex-1 min-w-0 w-full space-y-4 scroll-mt-28">
          {/* Toolbar: Count, Sort, Page Size, View Mode */}
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
                {ui.schemes.totalPrefix}{" "}
                <strong className="text-[#0F2744]">{filteredSchemes.length}</strong>{" "}
                {filteredSchemes.length === 1
                  ? ui.schemes.schemeSingular
                  : ui.schemes.schemePlural}
              </p>
              {usedFuzzyFallback && (
                <p className="text-xs font-medium text-[#1D4ED8]">
                  {translate("schemes.typoTolerantTemplate", {
                    query: q.trim(),
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-medium whitespace-nowrap">{ui.schemes.sortLabel}:</span>
                <select
                  aria-label={ui.schemes.sortLabel}
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as SortOption);
                    setCurrentPage(1);
                  }}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value === "most_relevant"
                        ? ui.schemes.sortMostRelevant
                        : opt.value === "recently_verified"
                        ? ui.schemes.sortRecentlyVerified
                        : opt.value === "alphabetical"
                        ? ui.schemes.sortAlphabetical
                        : opt.value === "deadline"
                        ? ui.schemes.sortDeadline
                        : ui.schemes.sortNewlyAdded}
                    </option>
                  ))}
                </select>
              </label>

              <div
                role="group"
                aria-label={ui.schemes.viewModeAria}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("grid");
                    setCurrentPage(1);
                  }}
                  aria-pressed={viewMode === "grid"}
                  aria-label={ui.schemes.gridView}
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === "grid"
                      ? "bg-white text-[#1D4ED8] shadow-xs"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.schemes.gridView}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("list");
                    setCurrentPage(1);
                  }}
                  aria-pressed={viewMode === "list"}
                  aria-label={ui.schemes.listView}
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === "list"
                      ? "bg-white text-[#1D4ED8] shadow-xs"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.schemes.listView}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Empty State OR Results Cards */}
          {filteredSchemes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#0F2744]">
                {ui.schemes.emptyTitle}
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {ui.schemes.emptySubtitle}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {ui.common.resetFilters}
                </button>
                <Link
                  href="/eligibility"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:border-blue-300"
                >
                  {ui.navigation.eligibilityChecker}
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
            <div
              role="list"
              className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100"
            >
              {paginatedSchemes.map((s, idx) => (
                <SchemeCard
                  key={s.scheme_id}
                  scheme={s}
                  view="list"
                  index={idx + 1}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {filteredSchemes.length > 0 && totalPages > 1 && (
            <nav
              aria-label={ui.schemes.paginationAria}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-xs text-slate-600 tabular-nums">
                {ui.common.pageOf}{" "}
                <strong className="text-[#0F2744]">{safePage}</strong>{" "}
                {ui.common.of}{" "}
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
                  {ui.common.paginationPrev}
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
                          ? "border-[#0F2744] bg-[#0F2744] text-white"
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
                  {ui.common.paginationNext}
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
