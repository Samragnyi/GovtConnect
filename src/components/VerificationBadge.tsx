"use client";

import type {
  GovernmentLevel,
  SchemeStatus,
  VerificationStatus,
} from "@/lib/types";
import { AlertTriangle, CheckCircle2, FileWarning, Info } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { localizeOption } from "@/lib/locales/helpers";

export function VerificationBadge({
  status,
  isDemo,
}: {
  status: VerificationStatus;
  isDemo?: boolean;
}) {
  const { ui } = useApp();
  if (status === "verified_official" && !isDemo) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {ui.common.verifiedReference}
      </span>
    );
  }
  if (status === "unverified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
        <AlertTriangle className="h-3.5 w-3.5" />
        {ui.common.unverifiedReference}
      </span>
    );
  }
  if (status === "needs_review") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-800 border border-orange-200">
        <FileWarning className="h-3.5 w-3.5" />
        {ui.common.needsReview}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800 border border-blue-200">
      <Info className="h-3.5 w-3.5" />
      {ui.common.demoSample}
    </span>
  );
}

export function LevelBadge({ level }: { level: GovernmentLevel }) {
  const { language, ui } = useApp();
  const styles: Record<GovernmentLevel, string> = {
    Central: "bg-slate-100 text-[#0F2744] border-slate-200",
    State: "bg-sky-50 text-sky-900 border-sky-200",
    District: "bg-indigo-50 text-indigo-900 border-indigo-200",
    Local: "bg-cyan-50 text-cyan-900 border-cyan-200",
  };
  const label =
    language === "hi"
      ? localizeOption("governmentLevel", level, "hi")
      : `${level} ${ui.common.govtSuffix}`;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border ${styles[level]}`}
    >
      {label}
    </span>
  );
}

export function SchemeStatusBadge({ status }: { status: SchemeStatus }) {
  const { language } = useApp();
  const hi = language === "hi";
  const map: Record<SchemeStatus, { label: string; cls: string }> = {
    active: {
      label: hi ? "सक्रिय" : "Active",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    upcoming: {
      label: hi ? "आगामी" : "Upcoming",
      cls: "bg-blue-50 text-blue-700 border-blue-200",
    },
    closed: {
      label: hi ? "बंद" : "Closed",
      cls: "bg-slate-100 text-slate-600 border-slate-200",
    },
    under_review: {
      label: hi ? "समीक्षाधीन" : "Under Review",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}
