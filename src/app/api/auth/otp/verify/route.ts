import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth";
import {
  findUserById,
  findUserByIdentifier,
  getProfile,
  markUserContactVerified,
  recordAnalyticsEvent,
  verifyAndConsumeAuthChallenge,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseAuthIdentifier } from "@/lib/validation";

const verifyOtpSchema = z.object({
  identifier: z.string().trim().min(1),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit verification code."),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `otp_verify:${ip}`,
      limit: 20,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many OTP verification attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter a valid 6-digit code." },
        { status: 400 }
      );
    }

    const parsedId = parseAuthIdentifier(parsed.data.identifier);
    if (!parsedId.valid) {
      return NextResponse.json(
        { error: "Please enter a valid email or 10-digit mobile number." },
        { status: 400 }
      );
    }

    const result = verifyAndConsumeAuthChallenge({
      identifier: parsedId.normalized,
      purpose: "login_otp",
      code: parsed.data.code,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const user =
      (result.userId ? findUserById(result.userId) : null) ||
      findUserByIdentifier(parsedId.normalized);

    if (!user) {
      return NextResponse.json(
        { error: "Account not found. Please register again." },
        { status: 404 }
      );
    }

    const safeUser = markUserContactVerified(user.id) || findUserById(user.id)!;
    const profile = getProfile(safeUser.id);
    recordAnalyticsEvent("user_login", {
      role: safeUser.role,
      method: `otp_${parsedId.type}`,
    });

    const response = NextResponse.json({
      ok: true,
      authenticated: true,
      user: safeUser,
      profile,
    });
    await attachSessionCookie(response, safeUser.id);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to verify code right now." },
      { status: 500 }
    );
  }
}
