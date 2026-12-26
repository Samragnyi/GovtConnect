import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, verifySameOriginMutation } from "@/lib/auth";
import { getSchemeBySlugOrId } from "@/lib/db";
import { sendFeedbackEmailNotification } from "@/lib/feedback-mailer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const emailFeedbackSchema = z.object({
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

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `feedback_email_post:${ip}`,
      limit: 12,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many feedback submissions. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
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
    const parsed = emailFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid feedback submission" },
        { status: 400 }
      );
    }

    const relatedScheme = parsed.data.scheme_id
      ? getSchemeBySlugOrId(parsed.data.scheme_id)
      : null;

    const result = await sendFeedbackEmailNotification({
      ticket: {
        ticket_type: parsed.data.ticket_type,
        scheme_id: parsed.data.scheme_id || null,
        subject: parsed.data.subject,
        description: parsed.data.description,
        contact_email: parsed.data.contact_email,
        created_at: new Date().toISOString(),
      },
      schemeName: relatedScheme?.name || null,
      submittedByName: user?.full_name || null,
      submittedByEmail: user?.email || null,
    });

    if (result.status === "sent") {
      return NextResponse.json({ emailDelivered: true }, { status: 200 });
    }

    if (result.status === "skipped") {
      return NextResponse.json(
        {
          error:
            "Direct email delivery is not active yet. Please try again later.",
          emailDelivered: false,
          code: "EMAIL_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: "Unable to deliver feedback email right now. Please try again.",
        emailDelivered: false,
        code: "EMAIL_SEND_FAILED",
      },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to send feedback email." },
      { status: 500 }
    );
  }
}
