import { NextResponse } from "next/server";
import { z } from "zod";
import { hasExternalMessagingGateway } from "@/lib/crypto";
import { createAuthChallenge, findUserByIdentifier } from "@/lib/db";
import { parseAuthIdentifier } from "@/lib/validation";

const forgotSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Please enter your registered email address or mobile number."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotSchema.safeParse(body);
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
            "Please enter a valid email address or 10-digit Indian mobile number.",
        },
        { status: 400 }
      );
    }

    const user = findUserByIdentifier(parsedId.normalized);
    if (!user) {
      return NextResponse.json(
        {
          error:
            "No GovtConnect account matches that email or mobile number.",
        },
        { status: 404 }
      );
    }

    const challenge = createAuthChallenge({
      userId: user.id,
      identifier: parsedId.normalized,
      channel: parsedId.type,
      purpose: "password_reset",
    });

    if (!challenge.ok) {
      return NextResponse.json({ error: challenge.error }, { status: 429 });
    }

    const gatewayConfigured = hasExternalMessagingGateway();

    return NextResponse.json({
      ok: true,
      channel: parsedId.type,
      identifier: parsedId.normalized,
      expiresAt: challenge.expiresAt,
      deliveryMode: gatewayConfigured ? "dispatched" : "preview",
      message: gatewayConfigured
        ? `A 6-digit password reset code has been sent to your ${parsedId.type === "email" ? "email" : "mobile number"}.`
        : "Password reset code generated (preview verification mode — no external SMS/email gateway configured).",
      ...(gatewayConfigured ? {} : { previewCode: challenge.code }),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to initiate password recovery right now." },
      { status: 500 }
    );
  }
}
