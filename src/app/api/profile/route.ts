import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { getProfile, updateUserSettings, upsertProfile } from "@/lib/db";
import { computeAgeFromDob, containsSensitiveGovernmentId } from "@/lib/validation";

const profileSchema = z.object({
  age: z.number().int().min(0).max(120).nullable().optional(),
  date_of_birth: z.string().max(20).optional(),
  gender: z.enum(["female", "male", "other", "prefer_not_to_say", ""]).optional(),
  marital_status: z.string().max(40).optional(),
  state: z.string().max(80).optional(),
  district: z.string().max(80).optional(),
  residence_type: z.enum(["rural", "urban", ""]).optional(),
  occupation: z.string().max(100).optional(),
  education_level: z.string().max(100).optional(),
  annual_income_inr: z.number().int().min(0).max(100000000).nullable().optional(),
  income_range: z.string().max(60).optional(),
  income_category: z.string().max(60).optional(),
  social_category: z.string().max(80).optional(),
  has_disability: z.boolean().optional(),
  disability_percentage: z.number().int().min(0).max(100).nullable().optional(),
  is_student: z.boolean().optional(),
  is_farmer: z.boolean().optional(),
  is_entrepreneur: z.boolean().optional(),
  household_context_note: z.string().max(500).optional(),
  onboarding_completed: z.boolean().optional(),
  preferred_language: z.enum(["en", "hi", "bn"]).optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const profile = getProfile(auth.user.id);
  return NextResponse.json({ profile, user: auth.user });
}

export async function PUT(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data." },
        { status: 400 }
      );
    }

    if (containsSensitiveGovernmentId(parsed.data.household_context_note)) {
      return NextResponse.json(
        {
          error:
            "Do not store Aadhaar numbers, PAN cards, or sensitive ID numbers in profile notes.",
        },
        { status: 400 }
      );
    }

    const { onboarding_completed, preferred_language, ...profileFields } = parsed.data;

    if (
      profileFields.date_of_birth &&
      (profileFields.age === undefined || profileFields.age === null)
    ) {
      const computed = computeAgeFromDob(profileFields.date_of_birth);
      if (computed !== null) {
        profileFields.age = computed;
      }
    }

    const profile = upsertProfile(auth.user.id, profileFields);
    let updatedUser = auth.user;

    if (onboarding_completed !== undefined || preferred_language !== undefined) {
      const resUser = updateUserSettings(auth.user.id, {
        onboarding_completed,
        preferred_language,
      });
      if (resUser) updatedUser = resUser;
    }

    return NextResponse.json({ profile, user: updatedUser });
  } catch {
    return NextResponse.json(
      { error: "Unable to save profile right now." },
      { status: 500 }
    );
  }
}
