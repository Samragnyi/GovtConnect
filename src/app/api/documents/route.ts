import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { getDocumentProgress, setDocumentProgress } from "@/lib/db";

const docSchema = z.object({
  scheme_id: z.string().min(1),
  document_name: z.string().min(1),
  is_ready: z.boolean(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;
  const progress = getDocumentProgress(auth.user.id);
  return NextResponse.json({ progress });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(undefined, request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = docSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    setDocumentProgress(
      auth.user.id,
      parsed.data.scheme_id,
      parsed.data.document_name,
      parsed.data.is_ready
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update document status" }, { status: 500 });
  }
}
