import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { deleteApplication, listApplications, upsertApplication } from "@/lib/db";

const appSchema = z.object({
  scheme_id: z.string().min(1),
  stage: z.enum([
    "drafting",
    "documents_ready",
    "submitted",
    "under_verification",
    "approved",
    "rejected",
  ]),
  reference_note: z.string().max(400).optional(),
  applied_date: z.string().nullable().optional(),
  next_action: z.string().max(400).optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const applications = listApplications(auth.user.id);
  return NextResponse.json({ applications });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = appSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid application payload" },
        { status: 400 }
      );
    }
    const application = upsertApplication({
      user_id: auth.user.id,
      ...parsed.data,
    });
    return NextResponse.json({ application });
  } catch {
    return NextResponse.json({ error: "Failed to save application" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { searchParams } = new URL(request.url);
  const schemeId = searchParams.get("scheme_id");
  if (!schemeId) {
    return NextResponse.json({ error: "scheme_id required" }, { status: 400 });
  }
  const ok = deleteApplication(auth.user.id, schemeId);
  return NextResponse.json({ ok });
}
