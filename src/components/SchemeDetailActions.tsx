"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BellPlus,
  Bookmark,
  BookmarkCheck,
  ClipboardCheck,
  GitCompareArrows,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function SchemeDetailActions({
  schemeId,
  schemeName,
}: {
  schemeId: string;
  schemeName: string;
}) {
  const { user, savedIds, compareIds, toggleSave, toggleCompare, notify } = useApp();
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);

  const isSaved = savedIds.includes(schemeId);
  const isCompared = compareIds.includes(schemeId);

  async function startTracking() {
    if (!user) {
      notify("Please sign in to track applications in your personal dashboard.", "info");
      return;
    }
    setTrackingLoading(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme_id: schemeId,
          stage: "drafting",
          next_action: "Review required documents and eligibility conditions",
        }),
      });
      if (res.ok) {
        notify("Added to your Application Tracker.", "success");
      }
    } finally {
      setTrackingLoading(false);
    }
  }

  async function addReminder() {
    if (!user) {
      notify("Please sign in to set personal deadline reminders.", "info");
      return;
    }
    setReminderLoading(true);
    try {
      const due = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme_id: schemeId,
          title: `Check portal & deadline for ${schemeName}`,
          message:
            "Verify current application window on the official portal and review your document checklist.",
          due_date: due,
        }),
      });
      if (res.ok) {
        notify("Reminder added to Notifications & Reminders.", "success");
      }
    } finally {
      setReminderLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={() => toggleSave(schemeId)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium border cursor-pointer ${
          isSaved
            ? "bg-blue-50 text-blue-800 border-blue-200"
            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
        }`}
      >
        {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        {isSaved ? "Saved" : "Save Scheme"}
      </button>

      <button
        type="button"
        onClick={() => toggleCompare(schemeId)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium border cursor-pointer ${
          isCompared
            ? "bg-indigo-50 text-indigo-800 border-indigo-200"
            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
        }`}
      >
        <GitCompareArrows className="h-4 w-4" />
        {isCompared ? "Added to Compare" : "Compare"}
      </button>

      <button
        type="button"
        disabled={trackingLoading}
        onClick={startTracking}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
      >
        <ClipboardCheck className="h-4 w-4 text-blue-700" />
        Track Application
      </button>

      <button
        type="button"
        disabled={reminderLoading}
        onClick={addReminder}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
      >
        <BellPlus className="h-4 w-4 text-blue-700" />
        Set Reminder
      </button>

      <Link
        href={`/documents?scheme=${encodeURIComponent(schemeId)}`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100"
      >
        Document Checklist
      </Link>
    </div>
  );
}
