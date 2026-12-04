import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { listSchemes, recordAnalyticsEvent, upsertProfile } from "@/lib/db";
import { evaluateAllSchemes } from "@/lib/eligibility";

const eligibilitySchema = z.object({
  age: z.number().int().min(0).max(120).nullable().default(null),
  gender: z.string().default(""),
  state: z.string().default(""),
  district: z.string().default(""),
  residence_type: z.string().default(""),
  occupation: z.string().default(""),
  education_level: z.string().default(""),
  annual_income_inr: z.number().int().min(0).nullable().default(null),
  social_category: z.string().default(""),
  has_disability: z.boolean().default(false),
  disability_percentage: z.number().int().min(0).max(100).nullable().default(null),
  is_student: z.boolean().default(false),
  is_farmer: z.boolean().default(false),
  is_entrepreneur: z.boolean().default(false),
  target_category: z.string().optional(),
  saveToProfile: z.boolean().optional(),
});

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

    const { saveToProfile, ...input } = parsed.data;
    const schemes = listSchemes();
    const results = evaluateAllSchemes(schemes, input);

    if (saveToProfile) {
      const user = await getCurrentUser();
      if (user) {
        upsertProfile(user.id, {
          age: input.age,
          gender: (input.gender as "female" | "male" | "other" | "prefer_not_to_say" | "") || "",
          state: input.state,
          district: input.district,
          residence_type: (input.residence_type as "rural" | "urban" | "") || "",
          occupation: input.occupation,
          education_level: input.education_level,
          annual_income_inr: input.annual_income_inr,
          social_category: input.social_category,
          has_disability: input.has_disability,
          disability_percentage: input.disability_percentage,
          is_student: input.is_student,
          is_farmer: input.is_farmer,
          is_entrepreneur: input.is_entrepreneur,
        });
      }
    }

    recordAnalyticsEvent("eligibility_check", {
      state: input.state || "unspecified",
      eligibleCount: results.filter((r) => r.status === "eligible").length,
    });

    return NextResponse.json({
      results,
      summary: {
        eligible: results.filter((r) => r.status === "eligible").length,
        potential: results.filter((r) => r.status === "potential").length,
        ineligible: results.filter((r) => r.status === "ineligible").length,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to evaluate eligibility." },
      { status: 500 }
    );
  }
}
