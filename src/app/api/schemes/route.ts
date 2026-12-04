import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { createScheme, listSchemes, recordAnalyticsEvent } from "@/lib/db";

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
  official_url: z.string().url().nullable().default(null),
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
  const q = searchParams.get("q") || undefined;
  const state = searchParams.get("state") || undefined;
  const category = searchParams.get("category") || undefined;
  const level = searchParams.get("level") || undefined;
  const gender = searchParams.get("gender") || undefined;
  const occupation = searchParams.get("occupation") || undefined;
  const education = searchParams.get("education") || undefined;
  const verification = searchParams.get("verification") || undefined;
  const status = searchParams.get("status") || undefined;

  const ageRaw = searchParams.get("age");
  const age = ageRaw && ageRaw.trim() !== "" ? Number(ageRaw) : null;

  const incomeRaw = searchParams.get("maxIncome");
  const maxIncome = incomeRaw && incomeRaw.trim() !== "" ? Number(incomeRaw) : null;

  const schemes = listSchemes({
    q,
    state,
    category,
    level,
    gender,
    occupation,
    education,
    age,
    maxIncome,
    verification,
    status,
  });

  if (q || category || state) {
    recordAnalyticsEvent("scheme_search", {
      hasQuery: Boolean(q),
      category: category || "All",
      state: state || "All",
    });
  }

  return NextResponse.json({ schemes, total: schemes.length });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(["admin", "verifier"]);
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
