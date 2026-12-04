import { NextResponse } from "next/server";
import { clearSessionCookie, requireApiUser } from "@/lib/auth";
import { deleteUserAccount, exportUserData } from "@/lib/db";

export async function GET() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;

  const data = exportUserData(auth.user.id);
  if (!data) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="govtconnect-data-export.json"`,
    },
  });
}

export async function DELETE() {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;

  const deleted = deleteUserAccount(auth.user.id);
  if (!deleted) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const response = NextResponse.json({
    ok: true,
    message: "Your account and all associated personal data have been permanently deleted.",
  });
  await clearSessionCookie(response);
  return response;
}
