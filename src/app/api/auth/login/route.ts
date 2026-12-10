import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { findUserByIdentifier, recordAnalyticsEvent } from "@/lib/db";
import { parseAuthIdentifier } from "@/lib/validation";

const loginSchema = z.object({
  identifier: z.string().trim().min(1).optional(),
  email: z.string().trim().optional(),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter your email or mobile number and password." },
        { status: 400 }
      );
    }

    const rawIdentifier = (parsed.data.identifier || parsed.data.email || "").trim();
    const parsedId = parseAuthIdentifier(rawIdentifier);
    if (!parsedId.valid) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid email address or 10-digit Indian mobile number.",
        },
        { status: 400 }
      );
    }

    const userRecord = findUserByIdentifier(parsedId.normalized);
    if (!userRecord || !verifyPassword(parsed.data.password, userRecord.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email/mobile number or password." },
        { status: 401 }
      );
    }

    const { password_hash: _removed, ...safeUser } = userRecord;
    void _removed;

    recordAnalyticsEvent("user_login", {
      role: safeUser.role,
      method: `password_${parsedId.type}`,
    });
    const response = NextResponse.json({ user: safeUser });
    await attachSessionCookie(response, userRecord.id);
    return response;
  } catch {
    return NextResponse.json({ error: "Sign in failed. Please try again." }, { status: 500 });
  }
}
