"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  GitCompareArrows,
  HelpCircle,
  History,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import type {
  EligibilityInput,
  EligibilityResult,
  EligibilityStatus,
  SavedEligibilityAssessment,
  TriStateAnswer,
  User,
  UserProfile,
} from "@/lib/types";
import {
  CATEGORY_MAP,
  EDUCATION_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  INCOME_CATEGORY_OPTIONS,
  INCOME_RANGE_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  OCCUPATION_OPTIONS,
  SCHEME_CATEGORIES,
  SOCIAL_CATEGORY_OPTIONS,
} from "@/lib/constants/categories";
import {
  INDIAN_STATES_AND_UTS,
  getDistrictsForState,
} from "@/lib/constants/geography";
import { useApp } from "@/components/AppProvider";
import { localizeOption, localizeStateName } from "@/lib/locales/helpers";
import type { SupportedLanguage } from "@/lib/i18n";

type StepNumber = 1 | 2 | 3 | 4 | 5;
type ResultFilterTab = "all" | EligibilityStatus;

interface GeminiPlainExplanation {
  plainLanguageSummary: string;
  whyThisStatus: string;
  nextStepsToVerify: string[];
  documentTips: string[];
  disclaimer: string;
}

interface AiExplainState {
  loading: boolean;
  data?: GeminiPlainExplanation;
  error?: string;
}

interface EligibilitySummaryCounts {
  eligible: number;
  potential: number;
  ineligible: number;
  undetermined: number;
}

interface EligibilityUiSnapshot {
  step: StepNumber;
  maxVisitedStep: StepNumber;
  age: string;
  gender: string;
  maritalStatus: string;
  state: string;
  district: string;
  residenceType: string;
  educationLevel: string;
  isStudent: boolean;
  employmentStatus: string;
  occupation: string;
  annualIncomeRange: string;
  annualIncome: string;
  incomeCategory: string;
  socialCategory: string;
  hasDisability: boolean;
  disabilityPct: string;
  isFarmer: boolean;
  isEntrepreneur: boolean;
  cultivableLandStatus: TriStateAnswer;
  puccaHouseOwnership: TriStateAnswer;
  bplOrSeccListed: TriStateAnswer;
  urbanShgOrVendor: TriStateAnswer;
  targetCategory: string;
  results: EligibilityResult[] | null;
  summary: EligibilitySummaryCounts | null;
  viewTab: ResultFilterTab;
}

const STEP_META: Array<{ step: StepNumber; shortTitle: string; fullTitle: string }> = [
  { step: 1, shortTitle: "Personal Info", fullTitle: "Step 1: Personal Information" },
  { step: 2, shortTitle: "Education & Work", fullTitle: "Step 2: Education & Occupation" },
  { step: 3, shortTitle: "Financial Info", fullTitle: "Step 3: Financial Information" },
  { step: 4, shortTitle: "Additional Details", fullTitle: "Step 4: Additional Eligibility Details" },
  { step: 5, shortTitle: "Results", fullTitle: "Step 5: Eligibility Results" },
];

const STATUS_PRESENTATION: Record<
  EligibilityStatus,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
  }
> = {
  eligible: {
    label: "Potentially eligible",
    shortLabel: "Potentially Eligible",
    textClass: "text-emerald-800",
    bgClass: "bg-emerald-50",
    borderClass: "border-emerald-200",
  },
  potential: {
    label: "Possibly eligible — additional information required",
    shortLabel: "Possibly Eligible — More Info",
    textClass: "text-amber-800",
    bgClass: "bg-amber-50",
    borderClass: "border-amber-200",
  },
  ineligible: {
    label: "Not eligible based on a confirmed condition",
    shortLabel: "Not Eligible",
    textClass: "text-red-800",
    bgClass: "bg-red-50",
    borderClass: "border-red-200",
  },
  undetermined: {
    label: "Eligibility cannot currently be determined",
    shortLabel: "Cannot Be Determined",
    textClass: "text-slate-700",
    bgClass: "bg-slate-100",
    borderClass: "border-slate-300",
  },
};

function StatusIcon({ status }: { status: EligibilityStatus }) {
  if (status === "eligible") {
    return <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />;
  }
  if (status === "potential") {
    return <HelpCircle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />;
  }
  if (status === "ineligible") {
    return <XCircle className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />;
  }
  return <AlertCircle className="h-4 w-4 text-slate-600 shrink-0" aria-hidden="true" />;
}

function TriStateSelector({
  label,
  helper,
  value,
  onChange,
  yesLabel = "Yes",
  noLabel = "No",
}: {
  label: string;
  helper?: string;
  value: TriStateAnswer;
  onChange: (val: TriStateAnswer) => void;
  yesLabel?: string;
  noLabel?: string;
}) {
  const options: Array<{ value: TriStateAnswer; label: string }> = [
    { value: "yes", label: yesLabel },
    { value: "no", label: noLabel },
    { value: "unsure", label: "Not sure" },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2">
      <div>
        <p className="text-xs font-semibold text-[#0F2744]">{label}</p>
        {helper && <p className="text-[11px] text-slate-600 mt-0.5">{helper}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(active ? "" : opt.value)}
              aria-pressed={active}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? "border-[#0F2744] bg-[#0F2744] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EligibilityCheckerClient({
  initialCategory = "All",
}: {
  initialCategory?: string;
}) {
  const {
    user,
    profile,
    savedIds,
    compareIds,
    refreshAuth,
    toggleSave,
    toggleCompare,
    notify,
    language,
    isClientHydrated,
    currentNavId,
    getEntryPageState,
    setEntryPageState,
  } = useApp();

  return (
    <EligibilityCheckerWizard
      key={profile?.updated_at || user?.id || "guest"}
      initialCategory={initialCategory}
      user={user}
      profile={profile}
      savedIds={savedIds}
      compareIds={compareIds}
      refreshAuth={refreshAuth}
      toggleSave={toggleSave}
      toggleCompare={toggleCompare}
      notify={notify}
      language={language}
      isClientHydrated={isClientHydrated}
      currentNavId={currentNavId}
      getEntryPageState={getEntryPageState}
      setEntryPageState={setEntryPageState}
    />
  );
}

function EligibilityCheckerWizard({
  initialCategory,
  user,
  profile,
  savedIds,
  compareIds,
  refreshAuth,
  toggleSave,
  toggleCompare,
  notify,
  language,
  isClientHydrated,
  currentNavId,
  getEntryPageState,
  setEntryPageState,
}: {
  initialCategory: string;
  user: User | null;
  profile: UserProfile | null;
  savedIds: string[];
  compareIds: string[];
  refreshAuth: () => Promise<unknown>;
  toggleSave: (schemeId: string) => Promise<void>;
  toggleCompare: (schemeId: string) => void;
  notify: (text: string, tone?: "info" | "success" | "error") => void;
  language: SupportedLanguage;
  isClientHydrated: boolean;
  currentNavId: string | null;
  getEntryPageState: <T>(namespace: string) => T | null;
  setEntryPageState: <T>(namespace: string, value: T) => void;
}) {
  const initialSaved = isClientHydrated
    ? getEntryPageState<EligibilityUiSnapshot>("eligibility")
    : null;

  const [step, setStep] = useState<StepNumber>(() => initialSaved?.step ?? 1);
  const [maxVisitedStep, setMaxVisitedStep] = useState<StepNumber>(
    () => initialSaved?.maxVisitedStep ?? 1
  );

  // Step 1: Personal Info
  const [age, setAge] = useState<string>(
    () =>
      initialSaved?.age ??
      (profile?.age !== null && profile?.age !== undefined
        ? String(profile.age)
        : "")
  );
  const [gender, setGender] = useState<string>(
    () => initialSaved?.gender ?? (profile?.gender || "")
  );
  const [maritalStatus, setMaritalStatus] = useState<string>(
    () => initialSaved?.maritalStatus ?? (profile?.marital_status || "")
  );
  const [state, setState] = useState<string>(
    () => initialSaved?.state ?? (profile?.state || "")
  );
  const [district, setDistrict] = useState<string>(
    () => initialSaved?.district ?? (profile?.district || "")
  );
  const [residenceType, setResidenceType] = useState<string>(
    () => initialSaved?.residenceType ?? (profile?.residence_type || "")
  );

  // Step 2: Education & Occupation
  const [educationLevel, setEducationLevel] = useState<string>(
    () => initialSaved?.educationLevel ?? (profile?.education_level || "")
  );
  const [isStudent, setIsStudent] = useState<boolean>(
    () => initialSaved?.isStudent ?? Boolean(profile?.is_student)
  );
  const [employmentStatus, setEmploymentStatus] = useState<string>(
    () => initialSaved?.employmentStatus ?? ""
  );
  const [occupation, setOccupation] = useState<string>(
    () => initialSaved?.occupation ?? (profile?.occupation || "")
  );

  // Step 3: Financial Info
  const [annualIncomeRange, setAnnualIncomeRange] = useState<string>(
    () => initialSaved?.annualIncomeRange ?? (profile?.income_range || "")
  );
  const [annualIncome, setAnnualIncome] = useState<string>(
    () =>
      initialSaved?.annualIncome ??
      (profile?.annual_income_inr !== null &&
      profile?.annual_income_inr !== undefined
        ? String(profile.annual_income_inr)
        : "")
  );
  const [incomeCategory, setIncomeCategory] = useState<string>(
    () => initialSaved?.incomeCategory ?? (profile?.income_category || "")
  );

  // Step 4: Additional Details
  const [socialCategory, setSocialCategory] = useState<string>(
    () => initialSaved?.socialCategory ?? (profile?.social_category || "")
  );
  const [hasDisability, setHasDisability] = useState<boolean>(
    () => initialSaved?.hasDisability ?? Boolean(profile?.has_disability)
  );
  const [disabilityPct, setDisabilityPct] = useState<string>(
    () =>
      initialSaved?.disabilityPct ??
      (profile?.disability_percentage !== null &&
      profile?.disability_percentage !== undefined
        ? String(profile.disability_percentage)
        : "")
  );
  const [isFarmer, setIsFarmer] = useState<boolean>(
    () => initialSaved?.isFarmer ?? Boolean(profile?.is_farmer)
  );
  const [isEntrepreneur, setIsEntrepreneur] = useState<boolean>(
    () => initialSaved?.isEntrepreneur ?? Boolean(profile?.is_entrepreneur)
  );
  const [cultivableLandStatus, setCultivableLandStatus] =
    useState<TriStateAnswer>(() => initialSaved?.cultivableLandStatus ?? "");
  const [puccaHouseOwnership, setPuccaHouseOwnership] =
    useState<TriStateAnswer>(() => initialSaved?.puccaHouseOwnership ?? "");
  const [bplOrSeccListed, setBplOrSeccListed] = useState<TriStateAnswer>(
    () => initialSaved?.bplOrSeccListed ?? ""
  );
  const [urbanShgOrVendor, setUrbanShgOrVendor] = useState<TriStateAnswer>(
    () => initialSaved?.urbanShgOrVendor ?? ""
  );
  const [targetCategory, setTargetCategory] = useState<string>(
    () => initialSaved?.targetCategory ?? initialCategory
  );

  // Step 5: Evaluation & Persistence
  const [loading, setLoading] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [results, setResults] = useState<EligibilityResult[] | null>(
    () => initialSaved?.results ?? null
  );
  const [summary, setSummary] = useState<EligibilitySummaryCounts | null>(
    () => initialSaved?.summary ?? null
  );
  const [viewTab, setViewTab] = useState<ResultFilterTab>(
    () => initialSaved?.viewTab ?? "all"
  );
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [aiExplanations, setAiExplanations] = useState<
    Record<string, AiExplainState>
  >({});

  // Saved Assessments History for signed-in users
  const [savedAssessments, setSavedAssessments] = useState<
    SavedEligibilityAssessment[]
  >([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const loadSavedAssessments = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/eligibility", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items: SavedEligibilityAssessment[];
        };
        setSavedAssessments(data.items || []);
      }
    } catch {
      // Non-blocking history read
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function syncHistory() {
      await Promise.resolve();
      if (active) {
        await loadSavedAssessments();
      }
    }
    void syncHistory();
    return () => {
      active = false;
    };
  }, [user, loadSavedAssessments]);

  useLayoutEffect(() => {
    const saved = getEntryPageState<EligibilityUiSnapshot>("eligibility");
    if (!saved) return;
    queueMicrotask(() => {
      setStep(saved.step);
      setMaxVisitedStep(saved.maxVisitedStep);
      setAge(saved.age);
      setGender(saved.gender);
      setMaritalStatus(saved.maritalStatus);
      setState(saved.state);
      setDistrict(saved.district);
      setResidenceType(saved.residenceType);
      setEducationLevel(saved.educationLevel);
      setIsStudent(saved.isStudent);
      setEmploymentStatus(saved.employmentStatus);
      setOccupation(saved.occupation);
      setAnnualIncomeRange(saved.annualIncomeRange);
      setAnnualIncome(saved.annualIncome);
      setIncomeCategory(saved.incomeCategory);
      setSocialCategory(saved.socialCategory);
      setHasDisability(saved.hasDisability);
      setDisabilityPct(saved.disabilityPct);
      setIsFarmer(saved.isFarmer);
      setIsEntrepreneur(saved.isEntrepreneur);
      setCultivableLandStatus(saved.cultivableLandStatus);
      setPuccaHouseOwnership(saved.puccaHouseOwnership);
      setBplOrSeccListed(saved.bplOrSeccListed);
      setUrbanShgOrVendor(saved.urbanShgOrVendor);
      setTargetCategory(saved.targetCategory);
      setResults(saved.results);
      setSummary(saved.summary);
      setViewTab(saved.viewTab);
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<EligibilityUiSnapshot>("eligibility", {
      step,
      maxVisitedStep,
      age,
      gender,
      maritalStatus,
      state,
      district,
      residenceType,
      educationLevel,
      isStudent,
      employmentStatus,
      occupation,
      annualIncomeRange,
      annualIncome,
      incomeCategory,
      socialCategory,
      hasDisability,
      disabilityPct,
      isFarmer,
      isEntrepreneur,
      cultivableLandStatus,
      puccaHouseOwnership,
      bplOrSeccListed,
      urbanShgOrVendor,
      targetCategory,
      results,
      summary,
      viewTab,
    });
  }, [
    isClientHydrated,
    step,
    maxVisitedStep,
    age,
    gender,
    maritalStatus,
    state,
    district,
    residenceType,
    educationLevel,
    isStudent,
    employmentStatus,
    occupation,
    annualIncomeRange,
    annualIncome,
    incomeCategory,
    socialCategory,
    hasDisability,
    disabilityPct,
    isFarmer,
    isEntrepreneur,
    cultivableLandStatus,
    puccaHouseOwnership,
    bplOrSeccListed,
    urbanShgOrVendor,
    targetCategory,
    results,
    summary,
    viewTab,
    setEntryPageState,
  ]);

  const districts = getDistrictsForState(state);

  function buildPayload(): EligibilityInput {
    return {
      age: age.trim() !== "" ? Number(age) : null,
      gender,
      marital_status: maritalStatus,
      state,
      district,
      residence_type: residenceType,
      occupation,
      employment_status: employmentStatus,
      education_level: educationLevel,
      annual_income_range: annualIncomeRange,
      annual_income_inr:
        annualIncome.trim() !== "" ? Number(annualIncome) : null,
      income_category: incomeCategory,
      social_category: socialCategory,
      has_disability: hasDisability,
      disability_percentage:
        hasDisability && disabilityPct.trim() !== ""
          ? Number(disabilityPct)
          : null,
      is_student:
        isStudent ||
        occupation === "Student" ||
        employmentStatus === "student",
      is_farmer:
        isFarmer || occupation === "Farmer / Agricultural Worker",
      is_entrepreneur:
        isEntrepreneur || occupation === "Self-Employed / Small Business",
      scheme_specific: {
        cultivable_land_status: cultivableLandStatus,
        pucca_house_ownership: puccaHouseOwnership,
        bpl_or_secc_listed: bplOrSeccListed,
        urban_shg_or_vendor: urbanShgOrVendor,
      },
      target_category: targetCategory,
    };
  }

  function goToStep(nextStep: StepNumber) {
    setStep(nextStep);
    setMaxVisitedStep((prev) => (nextStep > prev ? nextStep : prev));
  }

  function handlePrefillFromProfile() {
    if (!profile) return;
    setAge(
      profile.age !== null && profile.age !== undefined
        ? String(profile.age)
        : ""
    );
    setGender(profile.gender || "");
    setMaritalStatus(profile.marital_status || "");
    setState(profile.state || "");
    setDistrict(profile.district || "");
    setResidenceType(profile.residence_type || "");
    setEducationLevel(profile.education_level || "");
    setIsStudent(Boolean(profile.is_student));
    setOccupation(profile.occupation || "");
    setAnnualIncomeRange(profile.income_range || "");
    setAnnualIncome(
      profile.annual_income_inr !== null &&
        profile.annual_income_inr !== undefined
        ? String(profile.annual_income_inr)
        : ""
    );
    setIncomeCategory(profile.income_category || "");
    setSocialCategory(profile.social_category || "");
    setHasDisability(Boolean(profile.has_disability));
    setDisabilityPct(
      profile.disability_percentage !== null &&
        profile.disability_percentage !== undefined
        ? String(profile.disability_percentage)
        : ""
    );
    setIsFarmer(Boolean(profile.is_farmer));
    setIsEntrepreneur(Boolean(profile.is_entrepreneur));
    notify("Answers pre-filled from your saved GovtConnect profile.", "success");
  }

  function handleClearForm() {
    setStep(1);
    setMaxVisitedStep(1);
    setAge("");
    setGender("");
    setMaritalStatus("");
    setState("");
    setDistrict("");
    setResidenceType("");
    setEducationLevel("");
    setIsStudent(false);
    setEmploymentStatus("");
    setOccupation("");
    setAnnualIncomeRange("");
    setAnnualIncome("");
    setIncomeCategory("");
    setSocialCategory("");
    setHasDisability(false);
    setDisabilityPct("");
    setIsFarmer(false);
    setIsEntrepreneur(false);
    setCultivableLandStatus("");
    setPuccaHouseOwnership("");
    setBplOrSeccListed("");
    setUrbanShgOrVendor("");
    setTargetCategory(initialCategory);
    setResults(null);
    setSummary(null);
    setAiExplanations({});
    setViewTab("all");
  }

  async function runEvaluation(options?: {
    saveResultSnapshot?: boolean;
    saveToProfile?: boolean;
    customPayload?: EligibilityInput;
  }) {
    const payload = options?.customPayload || buildPayload();
    if (options?.saveResultSnapshot) {
      setSavingResult(true);
    } else if (options?.saveToProfile) {
      setUpdatingProfile(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          ...payload,
          saveResultSnapshot: Boolean(options?.saveResultSnapshot),
          saveToProfile: Boolean(options?.saveToProfile),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to evaluate eligibility.", "error");
        return;
      }

      setResults(data.results);
      setSummary(data.summary);
      if (!options?.saveResultSnapshot && !options?.saveToProfile) {
        setAiExplanations({});
        setViewTab("all");
        goToStep(5);
      }
      if (data.savedAssessment) {
        notify("Eligibility results saved to your account.", "success");
        void loadSavedAssessments();
      }
      if (data.profileUpdated) {
        await refreshAuth();
        notify("Your GovtConnect profile has been updated.", "success");
      }
    } catch {
      notify("Network error while evaluating eligibility rules.", "error");
    } finally {
      setLoading(false);
      setSavingResult(false);
      setUpdatingProfile(false);
    }
  }

  async function handleExplainWithGemini(resItem: EligibilityResult) {
    const schemeId = resItem.scheme.scheme_id;
    setAiExplanations((prev) => ({
      ...prev,
      [schemeId]: { loading: true },
    }));

    try {
      const res = await fetch("/api/eligibility/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: buildPayload(),
          result: {
            scheme_id: resItem.scheme.scheme_id,
            scheme_name: resItem.scheme.name,
            department: resItem.scheme.department,
            financial_assistance: resItem.scheme.financial_assistance,
            status: resItem.status,
            matchSummary: resItem.matchSummary,
            matchedRules: resItem.matchedRules,
            verifyConditions: resItem.verifyConditions,
            unmetRules: resItem.unmetRules,
            requiredDocuments: resItem.requiredDocuments,
            verificationSource: resItem.verificationSource,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiExplanations((prev) => ({
          ...prev,
          [schemeId]: {
            loading: false,
            error:
              data.error ||
              "Plain-language explanation is temporarily unavailable.",
          },
        }));
        return;
      }

      setAiExplanations((prev) => ({
        ...prev,
        [schemeId]: {
          loading: false,
          data: data.explanation as GeminiPlainExplanation,
        },
      }));
    } catch {
      setAiExplanations((prev) => ({
        ...prev,
        [schemeId]: {
          loading: false,
          error: "Unable to connect to the plain-language explanation service.",
        },
      }));
    }
  }

  async function handleLoadSavedAssessment(item: SavedEligibilityAssessment) {
    const inp = item.input;
    setAge(
      inp.age !== null && inp.age !== undefined ? String(inp.age) : ""
    );
    setGender(inp.gender || "");
    setMaritalStatus(inp.marital_status || "");
    setState(inp.state || "");
    setDistrict(inp.district || "");
    setResidenceType(inp.residence_type || "");
    setEducationLevel(inp.education_level || "");
    setIsStudent(Boolean(inp.is_student));
    setEmploymentStatus(inp.employment_status || "");
    setOccupation(inp.occupation || "");
    setAnnualIncomeRange(inp.annual_income_range || "");
    setAnnualIncome(
      inp.annual_income_inr !== null && inp.annual_income_inr !== undefined
        ? String(inp.annual_income_inr)
        : ""
    );
    setIncomeCategory(inp.income_category || "");
    setSocialCategory(inp.social_category || "");
    setHasDisability(Boolean(inp.has_disability));
    setDisabilityPct(
      inp.disability_percentage !== null &&
        inp.disability_percentage !== undefined
        ? String(inp.disability_percentage)
        : ""
    );
    setIsFarmer(Boolean(inp.is_farmer));
    setIsEntrepreneur(Boolean(inp.is_entrepreneur));
    setCultivableLandStatus(inp.scheme_specific?.cultivable_land_status || "");
    setPuccaHouseOwnership(inp.scheme_specific?.pucca_house_ownership || "");
    setBplOrSeccListed(inp.scheme_specific?.bpl_or_secc_listed || "");
    setUrbanShgOrVendor(inp.scheme_specific?.urban_shg_or_vendor || "");
    setTargetCategory(inp.target_category || "All");
    setHistoryOpen(false);
    await runEvaluation({ customPayload: inp });
  }

  async function handleDeleteSavedAssessment(id: string) {
    const res = await fetch(`/api/eligibility?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (res.ok) {
      setSavedAssessments((prev) => prev.filter((x) => x.id !== id));
      notify("Saved assessment removed.", "info");
    } else {
      notify("Unable to remove saved assessment.", "error");
    }
  }

  const displayedResults =
    results?.filter((r) => (viewTab === "all" ? true : r.status === viewTab)) ||
    [];

  return (
    <div className="space-y-6">
      {/* Top Utility Bar: Step Progress + Profile Pre-fill / Saved Assessments */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
              {STEP_META[step - 1]?.fullTitle}
            </p>
            <p className="text-xs text-slate-600">
              No Aadhaar, PAN, bank account number, or OTP required. Skip any field that does not apply.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <>
                {profile && (
                  <button
                    type="button"
                    onClick={handlePrefillFromProfile}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Pre-fill Profile</span>
                  </button>
                )}
                {savedAssessments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistoryOpen((prev) => !prev)}
                    aria-expanded={historyOpen}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">
                      Saved Checks ({savedAssessments.length})
                    </span>
                  </button>
                )}
              </>
            ) : (
              <Link
                href="/auth/login"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
              >
                <span>Sign in to Pre-fill & Save</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleClearForm}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* 5-Step Clickable Stepper */}
        <nav aria-label="Eligibility assessment steps" className="pt-2 border-t border-slate-100">
          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {STEP_META.map((item) => {
              const isCurrent = step === item.step;
              const isCompleted =
                item.step < step || (item.step === 5 && results !== null && step !== 5);
              const isClickable =
                item.step <= maxVisitedStep ||
                (item.step === 5 && results !== null);

              return (
                <li key={item.step}>
                  <button
                    type="button"
                    disabled={!isClickable}
                    onClick={() => isClickable && setStep(item.step)}
                    className={`w-full min-h-[44px] flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isCurrent
                        ? "border-[#1D4ED8] bg-[#F5F9FF] text-[#0F2744] font-semibold"
                        : isCompleted
                        ? "border-emerald-200 bg-emerald-50/60 text-emerald-900 font-medium hover:bg-emerald-50 cursor-pointer"
                        : isClickable
                        ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                        : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums ${
                        isCurrent
                          ? "bg-[#1D4ED8] text-white"
                          : isCompleted
                          ? "bg-emerald-700 text-white"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {isCompleted && !isCurrent ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        item.step
                      )}
                    </span>
                    <span className="truncate">{item.shortTitle}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Saved Assessment History Drawer */}
        {historyOpen && user && savedAssessments.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-[#0F2744]">
              Saved Eligibility Checks
            </p>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/40">
              {savedAssessments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-[#0F2744] truncate">
                      {item.title}
                    </p>
                    <p className="text-slate-600 tabular-nums">
                      {item.summary.eligible} potentially eligible ·{" "}
                      {item.summary.potential} possibly eligible · Saved{" "}
                      {item.created_at.slice(0, 10)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleLoadSavedAssessment(item)}
                      className="min-h-[34px] rounded-lg border border-[#0F2744] bg-white px-3 py-1 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Re-open Results
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSavedAssessment(item.id)}
                      aria-label={`Delete saved check ${item.title}`}
                      className="min-h-[34px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Multi-Step Form Panel (Steps 1 - 4) */}
      {step !== 5 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
          {/* STEP 1: PERSONAL INFORMATION */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#0F2744]">
                  Personal Information
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Age, state/district domicile, and gender help match Central and State eligibility cutoffs.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="elig-age"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Age (Years)
                  </label>
                  <input
                    id="elig-age"
                    type="number"
                    min={0}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g., 21"
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="elig-gender"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Gender (when relevant)
                  </label>
                  <select
                    id="elig-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Select or skip</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-state"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    State / Union Territory
                  </label>
                  <select
                    id="elig-state"
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      setDistrict("");
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Select state / UT</option>
                    {INDIAN_STATES_AND_UTS.map((s) => (
                      <option key={s.code} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-district"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    District
                  </label>
                  <select
                    id="elig-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Any / Not specified</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-residence"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Area Type (Rural / Urban)
                  </label>
                  <select
                    id="elig-residence"
                    value={residenceType}
                    onChange={(e) => setResidenceType(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Not specified</option>
                    <option value="rural">Rural (Gram Panchayat / Block)</option>
                    <option value="urban">Urban (Municipality / Corporation)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: EDUCATION AND OCCUPATION */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#0F2744]">
                  Education and Occupation
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Tell us your current schooling level, student status, employment status, and occupation.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="elig-education"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Education Level
                  </label>
                  <select
                    id="elig-education"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Select education level</option>
                    {EDUCATION_OPTIONS.map((ed) => (
                      <option key={ed} value={ed}>
                        {ed}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="block text-xs font-semibold text-[#0F2744] mb-1.5">
                    Student Status
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsStudent(true);
                        if (!occupation) setOccupation("Student");
                        if (!employmentStatus) setEmploymentStatus("student");
                      }}
                      aria-pressed={isStudent}
                      className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        isStudent
                          ? "border-[#0F2744] bg-[#0F2744] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Currently a Student
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsStudent(false);
                        if (occupation === "Student") setOccupation("");
                        if (employmentStatus === "student") setEmploymentStatus("");
                      }}
                      aria-pressed={!isStudent}
                      className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        !isStudent
                          ? "border-[#0F2744] bg-slate-100 text-[#0F2744]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Non-Student
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="elig-emp-status"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Employment Status
                  </label>
                  <select
                    id="elig-emp-status"
                    value={employmentStatus}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmploymentStatus(val);
                      if (val === "student") setIsStudent(true);
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {EMPLOYMENT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-occupation"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Primary Occupation
                  </label>
                  <select
                    id="elig-occupation"
                    value={occupation}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOccupation(val);
                      if (val === "Student") setIsStudent(true);
                      if (val === "Farmer / Agricultural Worker") setIsFarmer(true);
                      if (val === "Self-Employed / Small Business") {
                        setIsEntrepreneur(true);
                      }
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Select occupation</option>
                    {OCCUPATION_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FINANCIAL INFORMATION */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#0F2744]">
                  Financial Information
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Income range and household economic category determine scholarship, pension, and housing ceilings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="elig-income-range"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Annual Family Income Range
                  </label>
                  <select
                    id="elig-income-range"
                    value={annualIncomeRange}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAnnualIncomeRange(val);
                      const opt = INCOME_RANGE_OPTIONS.find((x) => x.value === val);
                      if (opt && opt.midpointInr !== null && !annualIncome.trim()) {
                        setAnnualIncome(String(opt.midpointInr));
                      }
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {INCOME_RANGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-income-exact"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Exact Annual Family Income (₹ INR, optional)
                  </label>
                  <input
                    id="elig-income-exact"
                    type="number"
                    min={0}
                    step={5000}
                    value={annualIncome}
                    onChange={(e) => setAnnualIncome(e.target.value)}
                    placeholder="e.g., 150000"
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F2744] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="elig-econ-cat"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Relevant Economic / Ration Category
                  </label>
                  <select
                    id="elig-econ-cat"
                    value={incomeCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setIncomeCategory(val);
                      if (val === "BPL" || val === "AAY") {
                        setBplOrSeccListed("yes");
                      }
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {INCOME_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: ADDITIONAL ELIGIBILITY DETAILS */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#0F2744]">
                  Additional Eligibility Details
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Optional details used only when specific schemes require them (social category, PwD status, farmer/marital/housing checks).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="elig-social-cat"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Social Category (where applicable)
                  </label>
                  <select
                    id="elig-social-cat"
                    value={socialCategory}
                    onChange={(e) => setSocialCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">Select category (optional)</option>
                    {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-marital"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Marital / Family Status (where relevant)
                  </label>
                  <select
                    id="elig-marital"
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {MARITAL_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-target-cat"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Focus Benefit Category (optional)
                  </label>
                  <select
                    id="elig-target-cat"
                    value={targetCategory}
                    onChange={(e) => setTargetCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="All">Evaluate All Categories</option>
                    {SCHEME_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Disability, Farmer, Entrepreneur Flags */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <p className="text-xs font-semibold text-[#0F2744]">
                  Special Statuses (where applicable)
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-[#0F2744] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDisability}
                      onChange={(e) => setHasDisability(e.target.checked)}
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    Person with Disability (PwD)
                  </label>

                  <label className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-[#0F2744] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFarmer}
                      onChange={(e) => setIsFarmer(e.target.checked)}
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    Cultivating Farmer / Bargadar
                  </label>

                  <label className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-[#0F2744] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isEntrepreneur}
                      onChange={(e) => setIsEntrepreneur(e.target.checked)}
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    Small Business / Micro-Entrepreneur
                  </label>
                </div>

                {hasDisability && (
                  <div className="max-w-xs">
                    <label
                      htmlFor="elig-disability-pct"
                      className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                    >
                      Certified Disability Percentage (%)
                    </label>
                    <input
                      id="elig-disability-pct"
                      type="number"
                      min={0}
                      max={100}
                      value={disabilityPct}
                      onChange={(e) => setDisabilityPct(e.target.value)}
                      placeholder="e.g., 40"
                      className="w-full min-h-[44px] rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Scheme-Specific Conditions */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[#0F2744]">
                    Other Scheme-Specific Conditions (optional)
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Helps confirm agricultural, housing, BPL/SECC, and urban livelihood schemes accurately.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TriStateSelector
                    label="Do you own cultivable land or hold Bargadar / Patta records?"
                    helper="Used for PM-KISAN and Krishak Bandhu."
                    value={cultivableLandStatus}
                    onChange={setCultivableLandStatus}
                  />
                  <TriStateSelector
                    label="Does your family already own a pucca house anywhere in India?"
                    helper="Used for PMAY-Gramin housing rules."
                    value={puccaHouseOwnership}
                    onChange={setPuccaHouseOwnership}
                    yesLabel="Yes, owns pucca house"
                    noLabel="No pucca house"
                  />
                  <TriStateSelector
                    label="Is your household included in BPL / SECC-2011 records?"
                    helper="Used for NSAP Old-Age Pension & SECC healthcare."
                    value={bplOrSeccListed}
                    onChange={setBplOrSeccListed}
                  />
                  <TriStateSelector
                    label="Active member of an urban SHG or registered street vendor?"
                    helper="Used for municipal livelihood skill schemes."
                    value={urbanShgOrVendor}
                    onChange={setUrbanShgOrVendor}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((prev) => (prev - 1) as StepNumber)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 ml-auto">
              {step < 4 ? (
                <>
                  <button
                    type="button"
                    onClick={() => void runEvaluation()}
                    disabled={loading}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Skip to Results</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep((step + 1) as StepNumber)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void runEvaluation()}
                  disabled={loading}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#0F2744] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>{loading ? "Evaluating Rules..." : "Check Eligibility Results"}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* STEP 5: RESULTS */}
      {step === 5 && results && summary && (
        <section className="space-y-5">
          {/* Official Advisory Disclaimer & Action Controls */}
          <div className="rounded-xl border border-blue-200 bg-[#F8FBFF] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-[#0F2744] text-sm">
                  Advisory Rule Assessment Only
                </p>
                <p className="text-slate-700 leading-relaxed">
                  These classifications evaluate your entered details against structured GovtConnect scheme rules.{" "}
                  <strong className="text-[#0F2744]">
                    Final eligibility, benefit amounts, and cutoffs are determined solely by the responsible government department.
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Answers</span>
              </button>

              {user ? (
                <>
                  <button
                    type="button"
                    disabled={savingResult}
                    onClick={() => void runEvaluation({ saveResultSnapshot: true })}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#0F2744] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savingResult ? "Saving..." : "Save Results"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={updatingProfile}
                    onClick={() => void runEvaluation({ saveToProfile: true })}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{updatingProfile ? "Updating..." : "Update Profile"}</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/auth/login"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16365D] whitespace-nowrap"
                >
                  <span>Sign in to Save Results</span>
                </Link>
              )}
            </div>
          </div>

          {/* 4-Way Classification Summary Tabs */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewTab("all")}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  viewTab === "all"
                    ? "border-[#0F2744] bg-[#0F2744] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>All Schemes ({results.length})</span>
              </button>

              {(
                ["eligible", "potential", "ineligible", "undetermined"] as EligibilityStatus[]
              ).map((statusKey) => {
                const meta = STATUS_PRESENTATION[statusKey];
                const count = summary[statusKey];
                const active = viewTab === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setViewTab(statusKey)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? "border-[#0F2744] bg-[#0F2744] text-white"
                        : `${meta.borderClass} ${meta.bgClass} ${meta.textClass} hover:opacity-90`
                    }`}
                  >
                    {!active && <StatusIcon status={statusKey} />}
                    <span>
                      {meta.shortLabel} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Empty Filter State */}
          {displayedResults.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0F2744]">
                No schemes fall under “{viewTab === "all" ? "All" : STATUS_PRESENTATION[viewTab].shortLabel}” for your current answers.
              </p>
              <button
                type="button"
                onClick={() => setViewTab("all")}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-slate-50 cursor-pointer"
              >
                Show All Evaluated Schemes
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedResults.map((res) => {
                const statusMeta = STATUS_PRESENTATION[res.status];
                const cat = CATEGORY_MAP[res.scheme.category];
                const isSaved = savedIds.includes(res.scheme.scheme_id);
                const isCompared = compareIds.includes(res.scheme.scheme_id);
                const docsExpanded = Boolean(expandedDocs[res.scheme.scheme_id]);
                const aiState = aiExplanations[res.scheme.scheme_id];
                const visibleDocs = docsExpanded
                  ? res.requiredDocuments
                  : res.requiredDocuments.slice(0, 3);

                return (
                  <article
                    key={res.scheme.scheme_id}
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
                  >
                    {/* Header: Quiet metadata + Title + Status indicator + Quick Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                          <span className="font-semibold text-[#0F2744]">
                            {localizeOption(
                              "governmentLevel",
                              res.verificationSource.governmentLevel,
                              language
                            )}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span>
                            {localizeOption(
                              "categoryShort",
                              cat?.slug || res.scheme.category,
                              language
                            )}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span>
                            {localizeStateName(
                              res.scheme.state_coverage,
                              language
                            )}
                          </span>
                          {res.verificationSource.lastVerifiedDate && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                                Reviewed {res.verificationSource.lastVerifiedDate}
                              </span>
                            </>
                          )}
                        </div>

                        <div>
                          <Link
                            href={`/schemes/${res.scheme.slug}`}
                            className="font-display text-lg sm:text-xl font-bold text-[#0F2744] hover:text-[#1D4ED8] leading-snug"
                          >
                            {res.scheme.name}
                          </Link>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                            <Building2
                              className="h-3.5 w-3.5 text-slate-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{res.scheme.department}</span>
                          </p>
                        </div>

                        <p className="text-xs sm:text-sm font-semibold text-[#0F2744]">
                          Key Benefit: {res.scheme.financial_assistance}
                        </p>
                      </div>

                      <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
                        <div
                          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${statusMeta.borderClass} ${statusMeta.bgClass} ${statusMeta.textClass}`}
                        >
                          <StatusIcon status={res.status} />
                          <span>{statusMeta.label}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleSave(res.scheme.scheme_id)}
                            aria-pressed={isSaved}
                            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                              isSaved
                                ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>{isSaved ? "Saved" : "Save"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleCompare(res.scheme.scheme_id)}
                            aria-pressed={isCompared}
                            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                              isCompared
                                ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <GitCompareArrows className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{isCompared ? "In Compare" : "Compare"}</span>
                          </button>

                          <Link
                            href={`/schemes/${res.scheme.slug}`}
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] whitespace-nowrap"
                          >
                            <span>View Details</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Match Summary */}
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Why This Result Appears
                      </p>
                      <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                        {res.matchSummary}
                      </p>
                    </div>

                    {/* Rule Breakdown Grid (Clean Hairline Columns, No Nested Bordered Cards) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-3 border-t border-slate-100 text-xs">
                      <div className="space-y-1.5">
                        <p className="font-semibold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Conditions Satisfied ({res.matchedRules.length})</span>
                        </p>
                        {res.matchedRules.length > 0 ? (
                          <ul className="list-disc pl-4 space-y-1 text-slate-700">
                            {res.matchedRules.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-slate-500">
                            No primary profile conditions verified yet.
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-semibold text-amber-800 flex items-center gap-1.5">
                          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Remaining Unverified ({res.verifyConditions.length})</span>
                        </p>
                        {res.verifyConditions.length > 0 ? (
                          <ul className="list-disc pl-4 space-y-1 text-slate-700">
                            {res.verifyConditions.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-slate-500">
                            All profile rules were checked; confirm documentary proof on official portal.
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-semibold text-red-800 flex items-center gap-1.5">
                          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Conditions Not Satisfied ({res.unmetRules.length})</span>
                        </p>
                        {res.unmetRules.length > 0 ? (
                          <ul className="list-disc pl-4 space-y-1 text-red-900">
                            {res.unmetRules.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-slate-500">
                            No disqualifying rules detected from your answers.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Documents + Verification Source + Gemini Plain-Language Explanation */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 border-t border-slate-100 text-xs">
                      {/* Required Documents */}
                      <div className="lg:col-span-6 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                            <span>
                              Documents That May Be Required ({res.requiredDocuments.length})
                            </span>
                          </p>
                          {res.requiredDocuments.length > 3 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedDocs((prev) => ({
                                  ...prev,
                                  [res.scheme.scheme_id]: !docsExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              <span>{docsExpanded ? "Show fewer" : "Show all"}</span>
                              {docsExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </div>
                        <ul className="space-y-1.5 text-slate-700">
                          {visibleDocs.map((doc, idx) => (
                            <li key={idx} className="leading-snug">
                              <span className="font-medium text-[#0F2744]">
                                {doc.name}
                              </span>{" "}
                              <span className="text-slate-500">
                                ({doc.mandatory ? "Mandatory" : "If applicable"} ·{" "}
                                {doc.issuingAuthority})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Where to Verify Final Eligibility */}
                      <div className="lg:col-span-6 space-y-2">
                        <p className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                          <span>Where to Verify Final Eligibility</span>
                        </p>
                        <p className="text-slate-700 leading-relaxed">
                          <strong className="text-[#0F2744]">
                            {res.verificationSource.sourceName}
                          </strong>{" "}
                          ({res.verificationSource.governmentLevel} authority ·{" "}
                          {res.verificationSource.verificationStatus === "verified_official"
                            ? "Official Reference"
                            : res.verificationSource.verificationStatus === "unverified"
                            ? "Unverified — Confirm locally"
                            : "Demonstration Reference"}
                          )
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {res.verificationSource.officialUrl ? (
                            <a
                              href={res.verificationSource.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
                            >
                              <span>Open Official Portal</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            <Link
                              href="/services"
                              className="min-h-[36px] inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
                            >
                              <span>Find Nearest Facilitation Centre</span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </Link>
                          )}

                          <button
                            type="button"
                            disabled={aiState?.loading}
                            onClick={() => void handleExplainWithGemini(res)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-[#0F2744] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {aiState?.loading
                                ? "Generating Explanation..."
                                : aiState?.data
                                ? "Refresh Simple Explanation"
                                : "Explain in Simple Language (AI)"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Gemini AI Plain-Language Explanation Panel */}
                    {aiState && !aiState.loading && (
                      <div className="pt-4 border-t border-slate-100">
                        {aiState.error ? (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                            <p className="font-semibold">
                              Plain-Language AI Explanation Unavailable
                            </p>
                            <p className="mt-1">{aiState.error}</p>
                          </div>
                        ) : aiState.data ? (
                          <div className="rounded-lg border border-blue-100 bg-[#F8FBFF] p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                                <span>Simple-Language Explanation (AI Guide)</span>
                              </p>
                              <span className="text-[11px] text-slate-500">
                                Explains verified rule outcomes only
                              </span>
                            </div>

                            <p className="text-sm text-[#0F2744] leading-relaxed">
                              {aiState.data.plainLanguageSummary}
                            </p>

                            <p className="text-slate-700 leading-relaxed">
                              <strong className="text-[#0F2744]">Why this status: </strong>
                              {aiState.data.whyThisStatus}
                            </p>

                            {aiState.data.nextStepsToVerify.length > 0 && (
                              <div>
                                <p className="font-semibold text-[#0F2744] mb-1">
                                  Recommended Next Steps
                                </p>
                                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                                  {aiState.data.nextStepsToVerify.map((stepTxt, i) => (
                                    <li key={i}>{stepTxt}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {aiState.data.documentTips.length > 0 && (
                              <div>
                                <p className="font-semibold text-[#0F2744] mb-1">
                                  Document Preparation Tips
                                </p>
                                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                                  {aiState.data.documentTips.map((tipTxt, i) => (
                                    <li key={i}>{tipTxt}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            <p className="text-[11px] text-slate-600 pt-1 border-t border-blue-100">
                              {aiState.data.disclaimer}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
