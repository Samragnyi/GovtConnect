import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { deleteScheme, getSchemeBySlugOrId, updateScheme } from "@/lib/db";
import { isSafeHttpUrl } from "@/lib/validation";

const patchSchemeSchema = z
  .object({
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
    target_beneficiaries: z.array(z.string().max(160)).max(25),
    min_age: z.number().int().min(0).max(120).nullable(),
    max_age: z.number().int().min(0).max(120).nullable(),
    gender_requirement: z.enum(["Any", "Female", "Male", "Other"]),
    income_limit_inr: z.number().int().min(0).max(100000000).nullable(),
    income_requirement_text: z.string().max(400),
    education_requirement: z.string().max(200),
    occupation_requirement: z.string().max(200),
    social_category_requirement: z.string().max(200),
    disability_requirement: z.string().max(200),
    other_eligibility: z.array(z.string().max(400)).max(25),
    benefits: z.array(z.string().max(400)).max(25),
    financial_assistance: z.string().max(400),
    opening_date: z.string().max(120),
    deadline: z.string().max(160),
    required_documents: z
      .array(
        z.object({
          name: z.string().max(200),
          issuingAuthority: z.string().max(200),
          mandatory: z.boolean(),
          notes: z.string().max(400),
        })
      )
      .max(25),
    application_steps: z.array(z.string().max(400)).max(20),
    official_url: z
      .string()
      .trim()
      .refine((u) => isSafeHttpUrl(u), "Official URL must use http:// or https://")
      .nullable(),
    official_source: z.string().max(200),
    verification_status: z.enum([
      "verified_official",
      "demo_sample",
      "unverified",
      "needs_review",
    ]),
    is_demonstration_data: z.boolean(),
    last_verified_date: z.string().max(40).nullable(),
    status: z.enum(["active", "upcoming", "closed", "under_review"]),
  })
  .partial()
  .strict();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const scheme = getSchemeBySlugOrId(id);
  if (!scheme) {
    return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
  }
  return NextResponse.json({ scheme });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser(["admin", "verifier"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = patchSchemeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid scheme patch payload" },
        { status: 400 }
      );
    }

    const updated = updateScheme(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
    }
    return NextResponse.json({ scheme: updated });
  } catch {
    return NextResponse.json({ error: "Unable to update scheme" }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser(["admin"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const ok = deleteScheme(id);
  if (!ok) {
    return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
