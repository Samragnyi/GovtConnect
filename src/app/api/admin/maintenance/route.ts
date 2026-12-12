import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import {
  buildSanitizedCatalogBackup,
  flagSchemeNeedsReview,
  getFullMaintenanceDashboardData,
  runCatalogMaintenanceAudit,
  runOfficialLinksCheck,
} from "@/lib/maintenance";
import { captureServerError } from "@/lib/monitoring";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("run_link_check"),
    maxTargets: z.number().int().min(1).max(30).optional(),
  }),
  z.object({
    action: z.literal("run_catalog_audit"),
  }),
  z.object({
    action: z.literal("flag_scheme_review"),
    scheme_id: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("export_catalog_backup"),
  }),
]);

export async function GET() {
  const auth = await requireApiUser(["admin", "verifier"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    return NextResponse.json(getFullMaintenanceDashboardData());
  } catch (err) {
    captureServerError("/api/admin/maintenance", err);
    return NextResponse.json(
      { error: "Unable to load maintenance diagnostics." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser(["admin", "verifier"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid maintenance action." },
        { status: 400 }
      );
    }

    const actor = `${auth.user.role}:${auth.user.full_name}`;
    const payload = parsed.data;

    if (payload.action === "run_link_check") {
      const result = await runOfficialLinksCheck(actor, payload.maxTargets ?? 12);
      return NextResponse.json({ ok: true, result });
    }

    if (payload.action === "run_catalog_audit") {
      const audit = runCatalogMaintenanceAudit(actor);
      return NextResponse.json({ ok: true, audit });
    }

    if (payload.action === "flag_scheme_review") {
      const updated = flagSchemeNeedsReview(payload.scheme_id);
      if (!updated) {
        return NextResponse.json({ error: "Scheme not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, scheme: updated });
    }

    const backup = buildSanitizedCatalogBackup(actor);
    return NextResponse.json({ ok: true, backup });
  } catch (err) {
    captureServerError("/api/admin/maintenance", err);
    return NextResponse.json(
      { error: "Maintenance action failed." },
      { status: 500 }
    );
  }
}
