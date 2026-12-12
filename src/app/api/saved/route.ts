import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { listSavedSchemes, toggleSavedScheme } from "@/lib/db";

const toggleSchema = z.object({
  scheme_id: z.string().min(1),
  notes: z.string().max(500).optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const items = listSavedSchemes(auth.user.id);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const result = toggleSavedScheme(
      auth.user.id,
      parsed.data.scheme_id,
      parsed.data.notes
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to update saved schemes" }, { status: 500 });
  }
}
