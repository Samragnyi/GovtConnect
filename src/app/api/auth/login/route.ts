import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { findUserByIdentifier, getProfile, recordAnalyticsEvent } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseAuthIdentifier } from "@/lib/validation";

const loginSchema = z.object({
  identifier: z.string().trim().min(1).optional(),
  email: z.string().trim().optional(),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit({
      key: `login_ip:${ip}`,
      limit: 25,
      windowMs: 5 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many sign-in attempts. Please wait a few minutes before trying again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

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

    const idLimit = checkRateLimit({
      key: `login_id:${ip}:${parsedId.normalized}`,
      limit: 8,
      windowMs: 5 * 60 * 1000,
    });
    if (!idLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many failed sign-in attempts for this account. Please wait a few minutes or reset your password.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(idLimit.retryAfterSeconds) },
        }
      );
    }

    const userRecord = findUserByIdentifier(parsedId.normalized);
    if (!userRecord || !verifyPassword(parsed.data.password, userRecord.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email/mobile number or password." },
        { status: 401 }
      );
    }

    if (userRecord.contact_verified === false) {
      return NextResponse.json(
        {
          error:
            "Your account requires 6-digit OTP verification before signing in with a password.",
          requires_verification: true,
          identifier: parsedId.normalized,
        },
        { status: 403 }
      );
    }

    const { password_hash: _removed, ...safeUser } = userRecord;
    void _removed;
    const profile = getProfile(safeUser.id);

    recordAnalyticsEvent("user_login", {
      role: safeUser.role,
      method: `password_${parsedId.type}`,
    });
    const response = NextResponse.json({
      ok: true,
      authenticated: true,
      user: safeUser,
      profile,
    });
    await attachSessionCookie(response, userRecord.id);
    return response;
  } catch {
    return NextResponse.json({ error: "Sign in failed. Please try again." }, { status: 500 });
  }
}
