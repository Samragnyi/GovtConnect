import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getCurrentUser,
  requireApiUser,
  verifySameOriginMutation,
} from "@/lib/auth";
import {
  createFeedbackTicket,
  getSchemeBySlugOrId,
  listFeedbackTickets,
  updateFeedbackTicketStatus,
} from "@/lib/db";
import {
  isFeedbackEmailConfigured,
  sendFeedbackEmailNotification,
} from "@/lib/feedback-mailer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const feedbackSchema = z.object({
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

const patchFeedbackSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["open", "in_review", "resolved"]),
  resolution_note: z.string().trim().max(500).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ tickets: [] });
  }
  const tickets =
    user.role === "admin" || user.role === "verifier"
      ? listFeedbackTickets()
      : listFeedbackTickets(user.id);
  return NextResponse.json({ tickets });
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `feedback_post:${ip}`,
      limit: 12,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many feedback submissions. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid feedback submission" },
        { status: 400 }
      );
    }
    const user = await getCurrentUser();
    if (user && !(await verifySameOriginMutation(request))) {
      return NextResponse.json(
        { error: "Cross-origin mutation rejected." },
        { status: 403 }
      );
    }
    const ticket = createFeedbackTicket({
      user_id: user?.id || null,
      ...parsed.data,
    });

    const relatedScheme = parsed.data.scheme_id
      ? getSchemeBySlugOrId(parsed.data.scheme_id)
      : null;

    const emailConfigured = isFeedbackEmailConfigured();
    if (emailConfigured) {
      void sendFeedbackEmailNotification({
        ticket,
        schemeName: relatedScheme?.name || null,
        submittedByName: user?.full_name || null,
        submittedByEmail: user?.email || null,
      }).catch(() => {});
    }

    return NextResponse.json(
      {
        ticket,
        emailConfigured,
        emailDelivered: emailConfigured,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser(["admin", "verifier"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = patchFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "id and status are required" },
        { status: 400 }
      );
    }
    updateFeedbackTicketStatus(
      parsed.data.id,
      parsed.data.status,
      parsed.data.resolution_note
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
