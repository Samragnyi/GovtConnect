import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, requireApiUser } from "@/lib/auth";
import {
  deleteUserAccount,
  exportUserData,
  recordAnalyticsEvent,
  updateUserSettings,
} from "@/lib/db";

const patchAccountSchema = z.object({
  full_name: z.string().trim().min(2).max(100).optional(),
  preferred_language: z.enum(["en", "hi", "bn"]).optional(),
  optional_data_consent: z.boolean().optional(),
  consent_accepted: z.boolean().optional(),
  onboarding_completed: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;

  const data = exportUserData(auth.user.id);
  if (!data) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="govtconnect-data-export.json"`,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = patchAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid account preferences." },
        { status: 400 }
      );
    }

    const updated = updateUserSettings(auth.user.id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (parsed.data.optional_data_consent !== undefined) {
      recordAnalyticsEvent("consent_updated", {
        optionalDataConsent: parsed.data.optional_data_consent,
      });
    }

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update account settings." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const deleted = deleteUserAccount(auth.user.id);
  if (!deleted) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  recordAnalyticsEvent("account_deleted", {});

  const response = NextResponse.json({
    ok: true,
    message:
      "Your account and all associated personal data have been permanently deleted.",
  });
  await clearSessionCookie(response);
  return response;
}
