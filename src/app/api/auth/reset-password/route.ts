import { NextResponse } from "next/server";
import { z } from "zod";
import {
  findUserByIdentifier,
  recordAnalyticsEvent,
  updateUserPassword,
  verifyAndConsumeAuthChallenge,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseAuthIdentifier } from "@/lib/validation";

const resetSchema = z.object({
  identifier: z.string().trim().min(1),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit reset code."),
  new_password: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `reset_pwd:${ip}`,
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many password reset attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password reset details." },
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
      purpose: "password_reset",
      code: parsed.data.code,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const user = findUserByIdentifier(parsedId.normalized);
    const targetUserId = result.userId || user?.id;
    if (!targetUserId) {
      return NextResponse.json(
        { error: "Account could not be located." },
        { status: 404 }
      );
    }

    updateUserPassword(targetUserId, parsed.data.new_password);
    recordAnalyticsEvent("password_reset", { channel: parsedId.type });

    return NextResponse.json({
      ok: true,
      message: "Your password has been updated. Please sign in with your new password.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password right now." },
      { status: 500 }
    );
  }
}
