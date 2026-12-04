import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, requireApiUser } from "@/lib/auth";
import {
  createFeedbackTicket,
  listFeedbackTickets,
  updateFeedbackTicketStatus,
} from "@/lib/db";

const feedbackSchema = z.object({
  ticket_type: z.enum(["scheme_correction", "broken_link", "support", "feedback"]),
  scheme_id: z.string().nullable().optional(),
  subject: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(2000),
  contact_email: z.string().email().nullable().optional(),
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
    const body = await request.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid feedback submission" },
        { status: 400 }
      );
    }
    const user = await getCurrentUser();
    const ticket = createFeedbackTicket({
      user_id: user?.id || null,
      ...parsed.data,
    });
    return NextResponse.json({ ticket }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser(["admin", "verifier"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const body = (await request.json()) as {
    id?: string;
    status?: "open" | "in_review" | "resolved";
    resolution_note?: string;
  };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "id and status are required" }, { status: 400 });
  }
  updateFeedbackTicketStatus(body.id, body.status, body.resolution_note);
  return NextResponse.json({ ok: true });
}
