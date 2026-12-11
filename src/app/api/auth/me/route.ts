import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, profile: null, authenticated: false });
  }
  const profile = getProfile(user.id);
  return NextResponse.json({ user, profile, authenticated: true });
}

export async function POST() {
  const response = NextResponse.json({ ok: true });
  await clearSessionCookie(response);
  return response;
}
