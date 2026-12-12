import { NextResponse } from "next/server";
import { clearSessionCookie, verifySameOriginMutation } from "@/lib/auth";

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
