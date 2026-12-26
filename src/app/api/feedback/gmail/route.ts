import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, verifySameOriginMutation } from "@/lib/auth";
import { createFeedbackTicket, getSchemeBySlugOrId } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const DEFAULT_FEEDBACK_INBOX = "bhowmicksamragnyee@gmail.com";

const emailSchema = z.string().trim().email().max(254);

const gmailFeedbackSchema = z.object({
  ticket_type: z.enum(["scheme_correction", "broken_link", "support", "feedback"]),
  scheme_id: z.string().nullable().optional(),
  subject: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(2000),
  contact_email: z
    .union([z.string().trim().email().max(254), z.literal("")])
    .nullable()
    .optional()
    .transform((val) => (val ? val : null)),
});

const TICKET_TYPE_LABELS = {
  feedback: "General Feedback",
  scheme_correction: "Scheme Rule / Data Correction",
  broken_link: "Broken Official URL",
  support: "Platform Help / Support",
} as const;

function stripHeaderCrlf(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function encodeRfc2047Utf8(value: string): string {
  const clean = stripHeaderCrlf(value);
  return `=?UTF-8?B?${Buffer.from(clean, "utf-8").toString("base64")}?=`;
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function resolveDestinationEmail(): string | null {
  const configured = (process.env.FEEDBACK_TO_EMAIL || DEFAULT_FEEDBACK_INBOX).trim();
  const parsed = emailSchema.safeParse(configured);
  return parsed.success ? stripHeaderCrlf(parsed.data) : null;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `feedback_gmail_post:${ip}`,
      limit: 12,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many feedback submissions. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const authHeader = request.headers.get("Authorization") || "";
    const match = authHeader.match(/^Bearer\s+(\S+)$/i);
    const accessToken = match?.[1];
    if (!accessToken) {
      return NextResponse.json(
        {
          error: "Please connect your Gmail account before sending via Gmail.",
          code: "GMAIL_AUTH_REQUIRED",
        },
        { status: 401 }
      );
    }

    const user = await getCurrentUser();
    if (user && !(await verifySameOriginMutation(request))) {
      return NextResponse.json(
        { error: "Cross-origin mutation rejected." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = gmailFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid feedback submission" },
        { status: 400 }
      );
    }

    const destination = resolveDestinationEmail();
    if (!destination) {
      return NextResponse.json(
        { error: "Destination feedback inbox is not properly configured." },
        { status: 500 }
      );
    }

    const { ticket_type, scheme_id, subject, description, contact_email } =
      parsed.data;
    const typeLabel = TICKET_TYPE_LABELS[ticket_type];
    const relatedScheme = scheme_id ? getSchemeBySlugOrId(scheme_id) : null;
    const schemeLine = relatedScheme?.name || scheme_id || "None / General";
    const replyToRaw = contact_email || user?.email || null;
    const replyToCheck = replyToRaw ? emailSchema.safeParse(replyToRaw) : null;
    const replyTo = replyToCheck?.success
      ? stripHeaderCrlf(replyToCheck.data)
      : null;

    const cleanSubject = `[GovtConnect ${typeLabel}] ${stripHeaderCrlf(subject).slice(0, 140)}`;
    const submittedAt = new Date().toISOString();

    const bodyLines = [
      "New feedback submission received on GovtConnect.",
      "",
      `Type: ${typeLabel}`,
      `Subject: ${subject}`,
      `Related Scheme: ${schemeLine}`,
      replyTo ? `Contact / Reply-To: ${replyTo}` : null,
      user?.full_name ? `Signed-in Portal User: ${user.full_name}` : null,
      `Submitted At: ${submittedAt}`,
      "",
      "Message:",
      "----------------------------------------",
      description,
      "----------------------------------------",
    ].filter((line): line is string => line !== null);

    const headers = [
      `To: ${destination}`,
      replyTo ? `Reply-To: ${replyTo}` : null,
      `Subject: ${encodeRfc2047Utf8(cleanSubject)}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: 8bit",
    ].filter((line): line is string => line !== null);

    const rawMime = `${headers.join("\r\n")}\r\n\r\n${bodyLines.join("\r\n")}`;

    const gmailResponse = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw: toBase64Url(rawMime) }),
      }
    );

    if (gmailResponse.status === 401 || gmailResponse.status === 403) {
      return NextResponse.json(
        {
          error:
            "Your Gmail session expired or lacks send permission. Please reconnect with Google and try again.",
          code: "GMAIL_AUTH_REQUIRED",
        },
        { status: gmailResponse.status }
      );
    }

    if (!gmailResponse.ok) {
      return NextResponse.json(
        { error: "Gmail could not deliver the message right now. Please try again." },
        { status: 502 }
      );
    }

    const gmailData = (await gmailResponse.json()) as { id?: string };

    const ticket = createFeedbackTicket({
      user_id: user?.id || null,
      ticket_type,
      scheme_id: scheme_id || null,
      subject,
      description,
      contact_email: replyTo,
    });

    return NextResponse.json(
      {
        ticket,
        emailDelivered: true,
        gmailMessageId: gmailData.id || null,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to send feedback via Gmail." },
      { status: 500 }
    );
  }
}
