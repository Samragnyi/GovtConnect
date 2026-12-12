import { NextResponse } from "next/server";
import { z } from "zod";
import { hasExternalMessagingGateway } from "@/lib/crypto";
import { getEnvironmentPosture } from "@/lib/env";
import { createAuthChallenge, findUserByIdentifier } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseAuthIdentifier } from "@/lib/validation";

const requestOtpSchema = z.object({
  identifier: z.string().trim().min(1, "Please enter your email or mobile number."),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `otp_req:${ip}`,
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = requestOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter your email or mobile number." },
        { status: 400 }
      );
    }

    const parsedId = parseAuthIdentifier(parsed.data.identifier);
    if (!parsedId.valid) {
      return NextResponse.json(
        {
          error:
            "Enter a valid email address or 10-digit Indian mobile number to receive an OTP.",
        },
        { status: 400 }
      );
    }

    const user = findUserByIdentifier(parsedId.normalized);
    if (!user) {
      return NextResponse.json(
        {
          error:
            "No GovtConnect account matches that email or mobile number. Create a new account first.",
        },
        { status: 404 }
      );
    }

    const gatewayConfigured = hasExternalMessagingGateway();
    const posture = getEnvironmentPosture();

    if (!gatewayConfigured && !posture.demoOtpPreviewAllowed) {
      return NextResponse.json(
        {
          error:
            "OTP delivery gateway is not configured for production. Please sign in with your password or contact support.",
        },
        { status: 503 }
      );
    }

    const challenge = createAuthChallenge({
      userId: user.id,
      identifier: parsedId.normalized,
      channel: parsedId.type,
      purpose: "login_otp",
    });

    if (!challenge.ok) {
      return NextResponse.json({ error: challenge.error }, { status: 429 });
    }

    return NextResponse.json({
      ok: true,
      channel: parsedId.type,
      identifier: parsedId.normalized,
      expiresAt: challenge.expiresAt,
      deliveryMode: gatewayConfigured ? "dispatched" : "preview",
      message: gatewayConfigured
        ? `A 6-digit verification code has been sent to your ${parsedId.type === "email" ? "email address" : "mobile number"}.`
        : "One-time verification code generated (preview verification mode — no external SMS/email gateway configured).",
      ...(gatewayConfigured ? {} : { previewCode: challenge.code }),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate verification code right now." },
      { status: 500 }
    );
  }
}
