import {
  type PublicFacility,
  type PublicFacilityType,
  type StateProfileMeta,
  getStateProfileByName,
} from "@/lib/constants/location-explorer";
import type { GovernmentLevel, Scheme, SchemeCategorySlug } from "@/lib/types";

export type AreaTypeFilter = "all" | "rural" | "urban";

export type TargetBeneficiaryFilter =
  | "All"
  | "students"
  | "women_girls"
  | "farmers"
  | "senior_citizens"
  | "youth_jobseekers"
  | "pwd"
  | "entrepreneurs_shg"
  | "low_income_housing";

export type EligibilityGenderFilter = "All" | "Female" | "Any";
export type EligibilityIncomeFilter = "All" | "up_to_1_5l" | "up_to_2_5l" | "no_cap";
export type EligibilityAgeFilter = "All" | "children_youth" | "adults" | "seniors";

export interface LocationExplorerFilterState {
  state: string;
  district: string;
  blockOrMunicipality: string;
  areaType: AreaTypeFilter;
  governmentLevel: "All" | GovernmentLevel;
  category: "All" | SchemeCategorySlug;
  department: string;
  targetBeneficiary: TargetBeneficiaryFilter;
  eligibilityGender: EligibilityGenderFilter;
  eligibilityIncome: EligibilityIncomeFilter;
  eligibilityAge: EligibilityAgeFilter;
}

export const DEFAULT_LOCATION_FILTERS: Omit<LocationExplorerFilterState, "state" | "district"> = {
  blockOrMunicipality: "All",
  areaType: "all",
  governmentLevel: "All",
  category: "All",
  department: "All",
  targetBeneficiary: "All",
  eligibilityGender: "All",
  eligibilityIncome: "All",
  eligibilityAge: "All",
};

export const TARGET_BENEFICIARY_OPTIONS: Array<{
  value: TargetBeneficiaryFilter;
  label: string;
}> = [
  { value: "All", label: "All Target Beneficiaries" },
  { value: "students", label: "Students & Scholars" },
  { value: "women_girls", label: "Women & Adolescent Girls" },
  { value: "farmers", label: "Farmers & Sharecroppers" },
  { value: "senior_citizens", label: "Senior Citizens (60+)" },
  { value: "youth_jobseekers", label: "Unemployed Youth & Job Seekers" },
  { value: "pwd", label: "Persons with Disabilities (PwD)" },
  { value: "entrepreneurs_shg", label: "Entrepreneurs & SHG Members" },
  { value: "low_income_housing", label: "Low-Income & Homeless Families" },
];

export function getSchemeAreaApplicability(
  scheme: Scheme
): "rural" | "urban" | "both" {
  const hay = `${scheme.name} ${scheme.description} ${scheme.district_coverage} ${scheme.income_requirement_text}`.toLowerCase();
  if (
    scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016" ||
    hay.includes("urban local bodies") ||
    hay.includes("municipal ward")
  ) {
    return "urban";
  }
  if (
    scheme.category === "farmers" ||
    hay.includes("excluding municipal non-agricultural") ||
    hay.includes("cultivable land")
  ) {
    return "rural";
  }
  return "both";
}

function matchesTargetBeneficiary(
  scheme: Scheme,
  target: TargetBeneficiaryFilter
): boolean {
  if (target === "All") return true;
  const hay = [
    scheme.name,
    scheme.description,
    scheme.occupation_requirement,
    ...scheme.target_beneficiaries,
  ]
    .join(" ")
    .toLowerCase();

  switch (target) {
    case "students":
      return scheme.category === "scholarships" || hay.includes("student");
    case "women_girls":
      return (
        scheme.gender_requirement === "Female" ||
        scheme.category === "women-child" ||
        hay.includes("women") ||
        hay.includes("girl")
      );
    case "farmers":
      return scheme.category === "farmers" || hay.includes("farmer");
    case "senior_citizens":
      return scheme.category === "senior-citizens" || hay.includes("senior") || hay.includes("old age");
    case "youth_jobseekers":
      return (
        scheme.category === "employment-skills" ||
        hay.includes("youth") ||
        hay.includes("unemployed")
      );
    case "pwd":
      return (
        scheme.category === "disability" ||
        hay.includes("disability") ||
        hay.includes("pwd") ||
        hay.includes("udid")
      );
    case "entrepreneurs_shg":
      return (
        hay.includes("entrepreneur") ||
        hay.includes("shg") ||
        hay.includes("mudra") ||
        hay.includes("self-employed")
      );
    case "low_income_housing":
      return (
        scheme.category === "housing-finance" ||
        hay.includes("homeless") ||
        hay.includes("awas") ||
        hay.includes("ews")
      );
    default:
      return true;
  }
}

export function filterSchemesByLocationAndFacets(
  schemes: Scheme[],
  filters: LocationExplorerFilterState
): Scheme[] {
  return schemes.filter((s) => {
    const stateMatch =
      s.state_coverage === "All India" ||
      s.state_coverage.toLowerCase() === filters.state.toLowerCase();
    if (!stateMatch) return false;

    if (
      filters.district !== "All" &&
      !s.district_coverage.toLowerCase().startsWith("all")
    ) {
      if (
        !s.district_coverage
          .toLowerCase()
          .includes(filters.district.toLowerCase())
      ) {
        return false;
      }
    }

    if (filters.governmentLevel !== "All") {
      if (s.government_level !== filters.governmentLevel) return false;
    }

    if (filters.areaType !== "all") {
      const app = getSchemeAreaApplicability(s);
      if (app !== "both" && app !== filters.areaType) {
        return false;
      }
    }

    if (filters.category !== "All" && s.category !== filters.category) {
      return false;
    }

    if (filters.department !== "All" && s.department !== filters.department) {
      return false;
    }

    if (!matchesTargetBeneficiary(s, filters.targetBeneficiary)) {
      return false;
    }

    if (filters.eligibilityGender === "Female") {
      if (s.gender_requirement !== "Female" && s.gender_requirement !== "Any") {
        return false;
      }
    } else if (filters.eligibilityGender === "Any") {
      if (s.gender_requirement !== "Any") return false;
    }

    if (filters.eligibilityIncome === "up_to_1_5l") {
      if (s.income_limit_inr !== null && s.income_limit_inr < 100000) {
        return false;
      }
    } else if (filters.eligibilityIncome === "up_to_2_5l") {
      if (s.income_limit_inr !== null && s.income_limit_inr < 150000) {
        return false;
      }
    } else if (filters.eligibilityIncome === "no_cap") {
      if (s.income_limit_inr !== null) return false;
    }

    if (filters.eligibilityAge === "children_youth") {
      const min = s.min_age ?? 0;
      const max = s.max_age ?? 100;
      if (min > 25 || max < 13) return false;
    } else if (filters.eligibilityAge === "adults") {
      const min = s.min_age ?? 0;
      const max = s.max_age ?? 100;
      if (min > 59 || max < 18) return false;
    } else if (filters.eligibilityAge === "seniors") {
      const max = s.max_age ?? 120;
      if (max < 60) return false;
    }

    return true;
  });
}

export function filterFacilitiesByLocation(
  facilities: PublicFacility[],
  options: {
    state: string;
    district: string;
    blockOrMunicipality?: string;
    areaType?: AreaTypeFilter;
    facilityType?: "All" | PublicFacilityType;
    includeNationalLocators?: boolean;
  }
): {
  localFacilities: PublicFacility[];
  nationalLocators: PublicFacility[];
} {
  const localFacilities: PublicFacility[] = [];
  const nationalLocators: PublicFacility[] = [];

  for (const f of facilities) {
    if (options.facilityType && options.facilityType !== "All") {
      if (f.facilityType !== options.facilityType) continue;
    }

    if (f.isNationalLocator || f.state === "All India") {
      if (options.includeNationalLocators !== false) {
        nationalLocators.push(f);
      }
      continue;
    }

    if (f.state.toLowerCase() !== options.state.toLowerCase()) {
      continue;
    }

    if (
      options.district !== "All" &&
      f.district !== "All Districts" &&
      f.district.toLowerCase() !== options.district.toLowerCase()
    ) {
      continue;
    }

    if (
      options.blockOrMunicipality &&
      options.blockOrMunicipality !== "All" &&
      f.blockOrMunicipality &&
      f.blockOrMunicipality.toLowerCase() !==
        options.blockOrMunicipality.toLowerCase()
    ) {
      continue;
    }

    if (options.areaType && options.areaType !== "all") {
      if (f.areaType !== "both" && f.areaType !== options.areaType) {
        continue;
      }
    }

    localFacilities.push(f);
  }

  return { localFacilities, nationalLocators };
}

export interface StateEightPillarSummary {
  stateSpecificSchemes: Scheme[];
  departments: StateProfileMeta["departments"];
  publicWelfareSchemes: Scheme[];
  scholarshipSchemes: Scheme[];
  healthcareFacilities: PublicFacility[];
  healthcareSchemes: Scheme[];
  employmentSchemes: Scheme[];
  employmentFacilities: PublicFacility[];
  housingSchemes: Scheme[];
  agricultureSchemes: Scheme[];
}

export function buildStateEightPillars(
  stateProfileInput: StateProfileMeta | string,
  schemes: Scheme[],
  facilities: PublicFacility[]
): StateEightPillarSummary {
  const stateProfile =
    typeof stateProfileInput === "string"
      ? getStateProfileByName(stateProfileInput) || {
          name: stateProfileInput,
          slug: stateProfileInput.toLowerCase(),
          code: "",
          type: "State" as const,
          capital: "",
          region: "Central" as const,
          pilotStatus: "Standard Coverage" as const,
          officialPortal: null,
          officialPortalLabel: "",
          overview: "",
          departments: [],
          bounds: { latMin: 6.5, latMax: 37.2, lngMin: 68.0, lngMax: 97.5 },
        }
      : stateProfileInput;

  const applicableSchemes = schemes.filter(
    (s) =>
      s.state_coverage === "All India" ||
      s.state_coverage.toLowerCase() === stateProfile.name.toLowerCase()
  );

  const stateSpecificSchemes = applicableSchemes.filter(
    (s) => s.state_coverage.toLowerCase() === stateProfile.name.toLowerCase()
  );

  const publicWelfareSchemes = applicableSchemes.filter(
    (s) =>
      s.category === "women-child" ||
      s.category === "senior-citizens" ||
      s.category === "disability"
  );

  const scholarshipSchemes = applicableSchemes.filter(
    (s) => s.category === "scholarships"
  );

  const healthcareSchemes = applicableSchemes.filter(
    (s) => s.category === "healthcare"
  );

  const employmentSchemes = applicableSchemes.filter(
    (s) => s.category === "employment-skills"
  );

  const housingSchemes = applicableSchemes.filter(
    (s) => s.category === "housing-finance"
  );

  const agricultureSchemes = applicableSchemes.filter(
    (s) => s.category === "farmers"
  );

  const stateFacilities = facilities.filter(
    (f) =>
      !f.isNationalLocator &&
      f.state.toLowerCase() === stateProfile.name.toLowerCase()
  );

  const healthcareFacilities = stateFacilities.filter(
    (f) => f.facilityType === "hospital"
  );

  const employmentFacilities = facilities.filter(
    (f) =>
      f.facilityType === "employment_centre" &&
      (f.state === "All India" ||
        f.state.toLowerCase() === stateProfile.name.toLowerCase())
  );

  return {
    stateSpecificSchemes,
    departments: stateProfile.departments,
    publicWelfareSchemes,
    scholarshipSchemes,
    healthcareFacilities,
    healthcareSchemes,
    employmentSchemes,
    employmentFacilities,
    housingSchemes,
    agricultureSchemes,
  };
}
