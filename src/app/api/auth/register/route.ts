import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createUser,
  findUserByEmail,
  findUserByMobile,
  recordAnalyticsEvent,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  containsSensitiveGovernmentId,
  isValidEmail,
  normalizeEmail,
  normalizeMobileNumber,
} from "@/lib/validation";

const registerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name or display name must be at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),
  email: z.string().trim().optional().default(""),
  mobile_number: z.string().trim().optional().default(""),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters."),
  preferred_language: z.enum(["en", "hi", "bn"]).default("en"),
  consent_accepted: z
    .boolean()
    .refine(
      (v) => v === true,
      "Please accept the Privacy Policy and Terms of Use to create an account."
    ),
  optional_data_consent: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `register_ip:${ip}`,
      limit: 12,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: "Too many account creation attempts from this connection. Please try again later.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();

    // Reject explicit attempts to submit Aadhaar or PAN fields
    if (
      typeof body === "object" &&
      body !== null &&
      ("aadhaar" in body || "aadhaar_number" in body || "pan" in body)
    ) {
      return NextResponse.json(
        {
          error:
            "GovtConnect never collects Aadhaar, PAN, or government ID numbers for account creation.",
        },
        { status: 400 }
      );
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const rawEmail = parsed.data.email.trim();
    const rawMobile = parsed.data.mobile_number.trim();

    if (!rawEmail && !rawMobile) {
      return NextResponse.json(
        {
          error:
            "Please enter either an email address or a 10-digit mobile number.",
        },
        { status: 400 }
      );
    }

    if (
      containsSensitiveGovernmentId(parsed.data.full_name) ||
      containsSensitiveGovernmentId(rawEmail) ||
      containsSensitiveGovernmentId(rawMobile)
    ) {
      return NextResponse.json(
        {
          error:
            "Do not enter Aadhaar or PAN numbers during registration.",
        },
        { status: 400 }
      );
    }

    let normalizedEmail: string | null = null;
    if (rawEmail) {
      if (!isValidEmail(rawEmail)) {
        return NextResponse.json(
          { error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      normalizedEmail = normalizeEmail(rawEmail);
      const existingByEmail = findUserByEmail(normalizedEmail);
      if (existingByEmail) {
        return NextResponse.json(
          {
            error: "An account with this email address already exists. Please sign in instead.",
            existing_account: true,
            identifier: normalizedEmail,
            requires_verification: !existingByEmail.contact_verified,
          },
          { status: 409 }
        );
      }
    }

    let normalizedMobile: string | null = null;
    if (rawMobile) {
      normalizedMobile = normalizeMobileNumber(rawMobile);
      if (!normalizedMobile) {
        return NextResponse.json(
          {
            error:
              "Please enter a valid 10-digit Indian mobile number (e.g., 9876543210).",
          },
          { status: 400 }
        );
      }
      const existingByMobile = findUserByMobile(normalizedMobile);
      if (existingByMobile) {
        return NextResponse.json(
          {
            error: "An account with this mobile number already exists. Please sign in instead.",
            existing_account: true,
            identifier: normalizedMobile,
            requires_verification: !existingByMobile.contact_verified,
          },
          { status: 409 }
        );
      }
    }

    const user = createUser({
      full_name: parsed.data.full_name,
      email: normalizedEmail,
      mobile_number: normalizedMobile,
      password: parsed.data.password,
      preferred_language: parsed.data.preferred_language,
      contact_verified: false,
      consent_accepted: parsed.data.consent_accepted,
      optional_data_consent: parsed.data.optional_data_consent,
    });

    recordAnalyticsEvent("user_registered", {
      role: user.role,
      language: user.preferred_language,
      hasEmail: Boolean(normalizedEmail),
      hasMobile: Boolean(normalizedMobile),
    });

    const verificationIdentifier = normalizedEmail || normalizedMobile || "";
    const verificationChannel = normalizedEmail ? "email" : "mobile";

    return NextResponse.json(
      {
        ok: true,
        user,
        authenticated: false,
        requires_verification: true,
        verification_identifier: verificationIdentifier,
        channel: verificationChannel,
        message:
          "Account created! Please verify your contact details with a 6-digit OTP to activate your session.",
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE constraint failed")) {
      return NextResponse.json(
        {
          error: "An account with this email or mobile number already exists. Please sign in instead.",
          existing_account: true,
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
