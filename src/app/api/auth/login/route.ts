import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { findUserByEmail, recordAnalyticsEvent } from "@/lib/db";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and password." },
        { status: 400 }
      );
    }

    const userRecord = findUserByEmail(parsed.data.email);
    if (!userRecord || !verifyPassword(parsed.data.password, userRecord.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const safeUser = {
      id: userRecord.id,
      email: userRecord.email,
      full_name: userRecord.full_name,
      role: userRecord.role,
      consent_accepted: userRecord.consent_accepted,
      consent_accepted_at: userRecord.consent_accepted_at,
      created_at: userRecord.created_at,
    };

    recordAnalyticsEvent("user_login", { role: safeUser.role });
    const response = NextResponse.json({ user: safeUser });
    await attachSessionCookie(response, userRecord.id);
    return response;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
