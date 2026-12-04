import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { getProfile, upsertProfile } from "@/lib/db";

const profileSchema = z.object({
  age: z.number().int().min(0).max(120).nullable().optional(),
  gender: z.enum(["female", "male", "other", "prefer_not_to_say", ""]).optional(),
  state: z.string().max(80).optional(),
  district: z.string().max(80).optional(),
  residence_type: z.enum(["rural", "urban", ""]).optional(),
  occupation: z.string().max(100).optional(),
  education_level: z.string().max(100).optional(),
  annual_income_inr: z.number().int().min(0).max(100000000).nullable().optional(),
  social_category: z.string().max(80).optional(),
  has_disability: z.boolean().optional(),
  disability_percentage: z.number().int().min(0).max(100).nullable().optional(),
  is_student: z.boolean().optional(),
  is_farmer: z.boolean().optional(),
  is_entrepreneur: z.boolean().optional(),
  household_context_note: z.string().max(500).optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const profile = getProfile(auth.user.id);
  return NextResponse.json({ profile });
}

export async function PUT(request: Request) {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    // Reject Aadhaar-like numbers in household notes
    if (
      parsed.data.household_context_note &&
      /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(parsed.data.household_context_note)
    ) {
      return NextResponse.json(
        {
          error:
            "Do not store Aadhaar numbers or sensitive ID numbers in profile notes.",
        },
        { status: 400 }
      );
    }

    const profile = upsertProfile(auth.user.id, parsed.data);
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Unable to save profile." },
      { status: 500 }
    );
  }
}
