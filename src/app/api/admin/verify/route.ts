import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { verifySchemeContent } from "@/lib/db";

const verifySchema = z.object({
  scheme_id: z.string().min(1),
  new_status: z.enum(["verified_official", "demo_sample", "unverified", "needs_review"]),
  scheme_status: z.enum(["active", "upcoming", "closed", "under_review"]).optional(),
  notes: z.string().trim().min(3).max(600),
  is_demonstration_data: z.boolean().optional(),
});

export async function POST(request: Request) {
  const auth = await requireApiUser(["admin", "verifier"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid verification payload" },
        { status: 400 }
      );
    }

    const updated = verifySchemeContent({
      ...parsed.data,
      verifier_id: auth.user.id,
    });
    if (!updated) {
      return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
    }
    return NextResponse.json({ scheme: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to record verification" },
      { status: 500 }
    );
  }
}
