import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { createScheme, listSchemes, recordAnalyticsEvent } from "@/lib/db";
import { maybeTriggerBackgroundSchemeDiscovery } from "@/lib/scheme-auto-updater";
import {
  type AgeGroupFilter,
  type BenefitTypeFilter,
  type IncomeBracketFilter,
  type SortOption,
  filterAndSortSchemes,
} from "@/lib/scheme-search";
import { isSafeHttpUrl } from "@/lib/validation";

const createSchemeSchema = z.object({
  scheme_id: z.string().trim().min(3).max(60),
  slug: z.string().trim().min(3).max(120),
  name: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(2000),
  department: z.string().trim().min(2).max(200),
  government_level: z.enum(["Central", "State", "District", "Local"]),
  state_coverage: z.string().trim().min(2).max(80),
  district_coverage: z.string().trim().min(2).max(200),
  category: z.enum([
    "scholarships",
    "employment-skills",
    "women-child",
    "senior-citizens",
    "farmers",
    "healthcare",
    "disability",
    "housing-finance",
  ]),
  target_beneficiaries: z.array(z.string()).default([]),
  min_age: z.number().int().nullable().default(null),
  max_age: z.number().int().nullable().default(null),
  gender_requirement: z.enum(["Any", "Female", "Male", "Other"]).default("Any"),
  income_limit_inr: z.number().int().nullable().default(null),
  income_requirement_text: z.string().default("Unavailable / Check official portal"),
  education_requirement: z.string().default("Any"),
  occupation_requirement: z.string().default("Any"),
  social_category_requirement: z.string().default("All"),
  disability_requirement: z.string().default("None"),
  other_eligibility: z.array(z.string()).default([]),
  benefits: z.array(z.string()).default([]),
  financial_assistance: z.string().default("Unavailable / Check official portal"),
  opening_date: z.string().default("Unavailable / Check official portal"),
  deadline: z.string().default("Unavailable / Check official portal"),
  required_documents: z
    .array(
      z.object({
        name: z.string(),
        issuingAuthority: z.string(),
        mandatory: z.boolean(),
        notes: z.string(),
      })
    )
    .default([]),
  application_steps: z.array(z.string()).default([]),
  official_url: z
    .string()
    .trim()
    .refine((u) => isSafeHttpUrl(u), "Official URL must use http:// or https://")
    .nullable()
    .default(null),
  official_source: z.string().default("Unverified source"),
  verification_status: z
    .enum(["verified_official", "demo_sample", "unverified", "needs_review"])
    .default("unverified"),
  is_demonstration_data: z.boolean().default(true),
  last_verified_date: z.string().nullable().default(null),
  status: z.enum(["active", "upcoming", "closed", "under_review"]).default("under_review"),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const state = searchParams.get("state") || "All";
  const district = searchParams.get("district") || "All";
  const category = searchParams.get("category") || "All";
  const level = searchParams.get("level") || "All";
  const gender = searchParams.get("gender") || "All";
  const occupation = searchParams.get("occupation") || "All";
  const education = searchParams.get("education") || "All";
  const verification = searchParams.get("verification") || "All";
  const status = searchParams.get("status") || "All";
  const ageGroup = (searchParams.get("ageGroup") || "All") as AgeGroupFilter;
  const age = searchParams.get("age") || "";
  const incomeBracket = (searchParams.get("incomeBracket") || "All") as IncomeBracketFilter;
  const maxIncome = searchParams.get("maxIncome") || "";
  const socialCategory = searchParams.get("socialCategory") || "All";
  const benefitType = (searchParams.get("benefitType") || "All") as BenefitTypeFilter;
  const sort = (searchParams.get("sort") || "most_relevant") as SortOption;

  maybeTriggerBackgroundSchemeDiscovery();
  const allSchemes = listSchemes();
  const { schemes, usedFuzzyFallback } = filterAndSortSchemes(allSchemes, {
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
  });

  if (q || category !== "All" || state !== "All") {
    recordAnalyticsEvent("scheme_search", {
      hasQuery: Boolean(q),
      category,
      state,
    });
  }

  return NextResponse.json({
    schemes,
    total: schemes.length,
    usedFuzzyFallback,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(["admin", "verifier"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createSchemeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid scheme payload" },
        { status: 400 }
      );
    }

    const scheme = createScheme(parsed.data);
    return NextResponse.json({ scheme }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create scheme";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
