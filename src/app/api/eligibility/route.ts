import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getCurrentUser,
  requireApiUser,
  verifySameOriginMutation,
} from "@/lib/auth";
import {
  deleteEligibilityAssessment,
  listEligibilityAssessments,
  listSchemes,
  recordAnalyticsEvent,
  saveEligibilityAssessment,
  upsertProfile,
} from "@/lib/db";
import { evaluateAllSchemes } from "@/lib/eligibility";
import type { SupportedLanguage } from "@/lib/i18n";

const triStateSchema = z.enum(["", "yes", "no", "unsure"]).default("");

const eligibilitySchema = z.object({
  age: z.number().int().min(0).max(120).nullable().default(null),
  gender: z.string().default(""),
  marital_status: z.string().default(""),
  state: z.string().default(""),
  district: z.string().default(""),
  residence_type: z.string().default(""),
  occupation: z.string().default(""),
  employment_status: z.string().default(""),
  education_level: z.string().default(""),
  annual_income_range: z.string().default(""),
  annual_income_inr: z.number().int().min(0).nullable().default(null),
  income_category: z.string().default(""),
  social_category: z.string().default(""),
  has_disability: z.boolean().default(false),
  disability_percentage: z.number().int().min(0).max(100).nullable().default(null),
  is_student: z.boolean().default(false),
  is_farmer: z.boolean().default(false),
  is_entrepreneur: z.boolean().default(false),
  scheme_specific: z
    .object({
      cultivable_land_status: triStateSchema.optional(),
      pucca_house_ownership: triStateSchema.optional(),
      bpl_or_secc_listed: triStateSchema.optional(),
      urban_shg_or_vendor: triStateSchema.optional(),
    })
    .optional(),
  target_category: z.string().optional(),
  saveToProfile: z.boolean().optional(),
  saveResultSnapshot: z.boolean().optional(),
  assessmentTitle: z.string().max(120).optional(),
  language: z.enum(["en", "hi", "bn"]).optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ items: [] });
    }
    const items = listEligibilityAssessments(user.id);
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved eligibility assessments." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = eligibilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid questionnaire input" },
        { status: 400 }
      );
    }

    const {
      saveToProfile,
      saveResultSnapshot,
      assessmentTitle,
      language = "en",
      ...input
    } = parsed.data;
    const schemes = listSchemes();
    const results = evaluateAllSchemes(schemes, input, language as SupportedLanguage);

    let profileUpdated = false;
    let savedAssessment = null;

    if (saveToProfile || saveResultSnapshot) {
      if (!(await verifySameOriginMutation(request))) {
        return NextResponse.json(
          { error: "Cross-origin mutation rejected." },
          { status: 403 }
        );
      }
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json(
          { error: "Please sign in to save results or update your profile." },
          { status: 401 }
        );
      }

      if (saveToProfile) {
        upsertProfile(user.id, {
          age: input.age,
          gender:
            (input.gender as
              | "female"
              | "male"
              | "other"
              | "prefer_not_to_say"
              | "") || "",
          marital_status: input.marital_status || "",
          state: input.state,
          district: input.district,
          residence_type:
            (input.residence_type as "rural" | "urban" | "") || "",
          occupation: input.occupation,
          education_level: input.education_level,
          income_range: input.annual_income_range || "",
          annual_income_inr: input.annual_income_inr,
          income_category: input.income_category || "",
          social_category: input.social_category,
          has_disability: input.has_disability,
          disability_percentage: input.disability_percentage,
          is_student: input.is_student,
          is_farmer: input.is_farmer,
          is_entrepreneur: input.is_entrepreneur,
        });
        profileUpdated = true;
      }

      if (saveResultSnapshot) {
        const defaultTitle = [
          input.state || "All India",
          input.occupation || (input.is_student ? "Student" : "Assessment"),
        ]
          .filter(Boolean)
          .join(" · ");
        savedAssessment = saveEligibilityAssessment({
          userId: user.id,
          title: assessmentTitle || defaultTitle,
          input,
          results,
        });
      }
    }

    recordAnalyticsEvent("eligibility_check", {
      state: input.state || "unspecified",
      eligibleCount: results.filter((r) => r.status === "eligible").length,
      potentialCount: results.filter((r) => r.status === "potential").length,
    });

    return NextResponse.json({
      results,
      summary: {
        eligible: results.filter((r) => r.status === "eligible").length,
        potential: results.filter((r) => r.status === "potential").length,
        ineligible: results.filter((r) => r.status === "ineligible").length,
        undetermined: results.filter((r) => r.status === "undetermined").length,
      },
      profileUpdated,
      savedAssessment,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to evaluate eligibility." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireApiUser(undefined, request);
    if ("errorResponse" in auth) return auth.errorResponse;
    const { user } = auth;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json(
        { error: "Assessment ID is required." },
        { status: 400 }
      );
    }
    const deleted = deleteEligibilityAssessment(user.id, id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Saved assessment not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete saved assessment." },
      { status: 500 }
    );
  }
}
