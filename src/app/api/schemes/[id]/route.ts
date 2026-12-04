import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { deleteScheme, getSchemeBySlugOrId, updateScheme } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const scheme = getSchemeBySlugOrId(id);
  if (!scheme) {
    return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
  }
  return NextResponse.json({ scheme });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser(["admin", "verifier"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const patch = await request.json();
    const updated = updateScheme(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
    }
    return NextResponse.json({ scheme: updated });
  } catch {
    return NextResponse.json({ error: "Unable to update scheme" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser(["admin"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const ok = deleteScheme(id);
  if (!ok) {
    return NextResponse.json({ error: "Scheme not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
