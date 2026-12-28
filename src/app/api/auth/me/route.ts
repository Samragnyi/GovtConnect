import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getCurrentUser,
  verifySameOriginMutation,
} from "@/lib/auth";
import { getProfile, listSavedSchemes } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeSaved = searchParams.get("includeSaved") === "1";
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({
      user: null,
      profile: null,
      authenticated: false,
      ...(includeSaved ? { savedIds: [] } : {}),
    });
  }
  const profile = getProfile(user.id);
  const savedIds = includeSaved
    ? listSavedSchemes(user.id).map((item) => item.scheme_id)
    : undefined;
  return NextResponse.json({
    user,
    profile,
    authenticated: true,
    ...(includeSaved ? { savedIds } : {}),
  });
}

export async function POST(request: Request) {
  if (!(await verifySameOriginMutation(request))) {
    return NextResponse.json(
      { error: "Cross-origin mutation rejected." },
      { status: 403 }
    );
  }
  const response = NextResponse.json({ ok: true });
  await clearSessionCookie(response);
  return response;
}
