import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import {
  createReminder,
  deleteReminder,
  listReminders,
  markReminderRead,
} from "@/lib/db";

const createReminderSchema = z.object({
  scheme_id: z.string().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(2).max(500),
  due_date: z.string().nullable().optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const reminders = listReminders(auth.user.id);
  return NextResponse.json({ reminders });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createReminderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reminder" },
        { status: 400 }
      );
    }
    const reminder = createReminder({
      user_id: auth.user.id,
      ...parsed.data,
    });
    return NextResponse.json({ reminder }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const body = (await request.json()) as { id?: string; is_read?: boolean };
  if (!body.id) {
    return NextResponse.json({ error: "Reminder id required" }, { status: 400 });
  }
  markReminderRead(auth.user.id, body.id, body.is_read ?? true);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Reminder id required" }, { status: 400 });
  }
  deleteReminder(auth.user.id, id);
  return NextResponse.json({ ok: true });
}
