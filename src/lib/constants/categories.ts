import type { SchemeCategorySlug } from "@/lib/types";

export interface CategoryMeta {
  slug: SchemeCategorySlug;
  title: string;
  shortTitle: string;
  description: string;
  audience: string;
  iconName:
    | "GraduationCap"
    | "Briefcase"
    | "HeartHandshake"
    | "UserCheck"
    | "Sprout"
    | "Stethoscope"
    | "Accessibility"
    | "Home";
  accentBg: string;
  accentText: string;
}

export const SCHEME_CATEGORIES: CategoryMeta[] = [
  {
    slug: "scholarships",
    title: "Scholarship Finder & Education",
    shortTitle: "Scholarships",
    description:
      "School, college, university, merit-cum-means scholarships, student credit cards, and academic support.",
    audience: "School students, college & university learners",
    iconName: "GraduationCap",
    accentBg: "bg-blue-50",
    accentText: "text-blue-700",
  },
  {
    slug: "employment-skills",
    title: "Employment & Skill Development",
    shortTitle: "Employment & Skills",
    description:
      "Vocational training, rural wage employment guarantees, youth skilling, and entrepreneurship credit.",
    audience: "Unemployed youth, job seekers, small entrepreneurs",
    iconName: "Briefcase",
    accentBg: "bg-sky-50",
    accentText: "text-sky-700",
  },
  {
    slug: "women-child",
    title: "Women & Child Welfare",
    shortTitle: "Women & Child",
    description:
      "Girl child education incentives, monthly direct transfers, maternity assistance, and marriage support.",
    audience: "Women, adolescent girls, mothers, children",
    iconName: "HeartHandshake",
    accentBg: "bg-indigo-50",
    accentText: "text-indigo-700",
  },
  {
    slug: "senior-citizens",
    title: "Senior Citizen Benefits",
    shortTitle: "Senior Citizens",
    description:
      "Old-age social security pensions, elder healthcare coverage, and state social welfare assistance.",
    audience: "Citizens aged 60 and above",
    iconName: "UserCheck",
    accentBg: "bg-slate-100",
    accentText: "text-slate-700",
  },
  {
    slug: "farmers",
    title: "Farmer Assistance & Agriculture",
    shortTitle: "Farmers",
    description:
      "Direct income support per crop cycle, crop insurance, farmer death/disability assurance, and input subsidies.",
    audience: "Small, marginal, and landholding farmers",
    iconName: "Sprout",
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-700",
  },
  {
    slug: "healthcare",
    title: "Healthcare & Insurance",
    shortTitle: "Healthcare",
    description:
      "Cashless hospitalization cover, family health assurance cards, and state medical treatment aid.",
    audience: "Families, economically weaker households, patients",
    iconName: "Stethoscope",
    accentBg: "bg-teal-50",
    accentText: "text-teal-700",
  },
  {
    slug: "disability",
    title: "Disability Assistance",
    shortTitle: "Disability Support",
    description:
      "Unique Disability ID (UDID) services, assistive devices, monthly disability pensions, and educational aid.",
    audience: "Persons with benchmark disabilities (PwD)",
    iconName: "Accessibility",
    accentBg: "bg-cyan-50",
    accentText: "text-cyan-700",
  },
  {
    slug: "housing-finance",
    title: "Housing & Financial Support",
    shortTitle: "Housing & Finance",
    description:
      "Affordable rural and urban housing subsidies, micro-enterprise loans, and household financial inclusion.",
    audience: "Economically weaker families & micro-business owners",
    iconName: "Home",
    accentBg: "bg-blue-50",
    accentText: "text-blue-800",
  },
];

export const CATEGORY_MAP: Record<SchemeCategorySlug, CategoryMeta> =
  Object.fromEntries(SCHEME_CATEGORIES.map((c) => [c.slug, c])) as Record<
    SchemeCategorySlug,
    CategoryMeta
  >;

export const OCCUPATION_OPTIONS = [
  "Student",
  "Farmer / Agricultural Worker",
  "Unemployed / Job Seeker",
  "Self-Employed / Small Business",
  "Salaried / Working Professional",
  "Daily Wage / Informal Worker",
  "Homemaker",
  "Retired / Senior Citizen",
  "Other",
] as const;

export const EDUCATION_OPTIONS = [
  "No Formal Schooling",
  "Primary (Class 1-5)",
  "Middle / Secondary (Class 6-10)",
  "Higher Secondary (Class 11-12)",
  "ITI / Diploma",
  "Undergraduate (UG)",
  "Postgraduate (PG)",
  "Doctoral / Professional",
] as const;

export const SOCIAL_CATEGORY_OPTIONS = [
  "General",
  "SC (Scheduled Caste)",
  "ST (Scheduled Tribe)",
  "OBC (Other Backward Class)",
  "EWS (Economically Weaker Section)",
  "Minority",
  "Prefer not to specify",
] as const;

export const MARITAL_STATUS_OPTIONS = [
  { value: "", label: "Prefer not to specify / Skip" },
  { value: "unmarried", label: "Unmarried / Single" },
  { value: "married", label: "Married" },
  { value: "widowed", label: "Widowed" },
  { value: "divorced_separated", label: "Divorced / Separated" },
] as const;

export const INCOME_RANGE_OPTIONS = [
  { value: "", label: "Prefer not to specify", midpointInr: null },
  { value: "below_1l", label: "Below ₹1,00,000 / year", midpointInr: 80000 },
  { value: "1l_to_2_5l", label: "₹1,00,000 – ₹2,50,000 / year", midpointInr: 180000 },
  { value: "2_5l_to_5l", label: "₹2,50,000 – ₹5,00,000 / year", midpointInr: 375000 },
  { value: "5l_to_8l", label: "₹5,00,000 – ₹8,00,000 / year", midpointInr: 650000 },
  { value: "above_8l", label: "Above ₹8,00,000 / year", midpointInr: 1000000 },
] as const;

export const INCOME_CATEGORY_OPTIONS = [
  { value: "", label: "Not applicable / Prefer not to say" },
  { value: "AAY", label: "AAY (Antyodaya Anna Yojana)" },
  { value: "BPL", label: "BPL (Below Poverty Line)" },
  { value: "EWS", label: "EWS (Economically Weaker Section)" },
  { value: "LIG", label: "LIG (Low Income Group)" },
  { value: "APL", label: "APL / General Household" },
] as const;

export const EMPLOYMENT_STATUS_OPTIONS = [
  { value: "", label: "Select employment status" },
  { value: "student", label: "Student / In full-time education" },
  { value: "unemployed", label: "Unemployed / Seeking employment" },
  { value: "self_employed", label: "Self-Employed / Business / Farmer" },
  { value: "employed_private", label: "Salaried (Private / Non-Government)" },
  { value: "employed_govt", label: "Permanent Government / PSU Employee" },
  { value: "daily_wage", label: "Daily Wage / Informal / Gig Worker" },
  { value: "homemaker", label: "Homemaker / Unpaid Family Care" },
  { value: "retired", label: "Retired / Senior Citizen" },
] as const;
