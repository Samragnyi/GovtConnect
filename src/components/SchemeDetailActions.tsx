"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellPlus,
  Bookmark,
  BookmarkCheck,
  Check,
  ClipboardCheck,
  Flag,
  GitCompareArrows,
  Send,
  Share2,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function SchemeDetailActions({
  schemeId,
  schemeName,
  schemeSlug,
}: {
  schemeId: string;
  schemeName: string;
  schemeSlug: string;
}) {
  const {
    user,
    savedIds,
    compareIds,
    toggleSave,
    toggleCompare,
    notify,
    ui,
    translate,
  } = useApp();

  const [trackingLoading, setTrackingLoading] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<
    "scheme_correction" | "broken_link"
  >("scheme_correction");
  const [reportSubject, setReportSubject] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const isSaved = savedIds.includes(schemeId);
  const isCompared = compareIds.includes(schemeId);

  async function handleShare() {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/schemes/${schemeSlug}`
        : `/schemes/${schemeSlug}`;

    const isCoarsePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;

    if (
      isCoarsePointer &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: schemeName,
          text: `${schemeName} — ${ui.common.brandName}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }

    let copiedOk = false;
    try {
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        await navigator.clipboard.writeText(shareUrl);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk && typeof document !== "undefined") {
      try {
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copiedOk = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copiedOk = false;
      }
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    notify(
      copiedOk
        ? translate("notifications.shareLinkCopiedFor", { name: schemeName })
        : translate("notifications.readyToShareUrl", { url: shareUrl }),
      "success"
    );
  }

  async function startTracking() {
    if (!user) {
      notify(ui.notifications.signInToTrack, "info");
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
          next_action: ui.notifications.trackDefaultNextAction,
        }),
      });
      if (res.ok) {
        notify(ui.notifications.addedToTracker, "success");
      } else {
        notify(ui.notifications.failedUpdateTracker, "error");
      }
    } finally {
      setTrackingLoading(false);
    }
  }

  async function addReminder() {
    if (!user) {
      notify(ui.notifications.signInToSetReminder, "info");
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
          title: translate("notifications.reminderDefaultTitleTemplate", {
            name: schemeName,
          }),
          message: ui.notifications.reminderDefaultMsg,
          due_date: due,
        }),
      });
      if (res.ok) {
        notify(ui.notifications.reminderAdded, "success");
      } else {
        notify(ui.notifications.failedAddReminder, "error");
      }
    } finally {
      setReminderLoading(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReportSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_type: reportType,
          scheme_id: schemeId,
          subject: reportSubject.trim(),
          description: reportDescription.trim(),
          contact_email: reportEmail.trim() || user?.email || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || ui.notifications.unableSubmitReport, "error");
        return;
      }
      setReportSubject("");
      setReportDescription("");
      setReportOpen(false);
      notify(ui.notifications.correctionReportQueued, "success");
    } finally {
      setReportSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void toggleSave(schemeId)}
          aria-pressed={isSaved}
          className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            isSaved
              ? "bg-[#F5F9FF] text-[#1D4ED8] border-blue-200"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isSaved ? ui.common.saved : ui.schemes.saveScheme}
          </span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <Check
              className="h-4 w-4 text-emerald-700 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {copied ? ui.schemes.linkCopiedBtn : ui.schemes.share}
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleCompare(schemeId)}
          aria-pressed={isCompared}
          className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            isCompared
              ? "bg-[#F5F9FF] text-[#1D4ED8] border-blue-200"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <GitCompareArrows className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isCompared ? ui.common.inCompare : ui.common.compare}</span>
        </button>

        {compareIds.length > 0 && (
          <Link
            href="/compare"
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#F5F9FF] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:bg-blue-100/70 transition-colors whitespace-nowrap tabular-nums"
          >
            <span>
              {translate("schemes.openComparisonProgress", {
                count: compareIds.length,
              })}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        )}

        <button
          type="button"
          disabled={trackingLoading}
          onClick={() => void startTracking()}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ClipboardCheck
            className="h-4 w-4 text-[#1D4ED8] shrink-0"
            aria-hidden="true"
          />
          <span>{ui.schemes.trackApplicationBtn}</span>
        </button>

        <button
          type="button"
          disabled={reminderLoading}
          onClick={() => void addReminder()}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BellPlus
            className="h-4 w-4 text-[#1D4ED8] shrink-0"
            aria-hidden="true"
          />
          <span>{ui.schemes.setReminderBtn}</span>
        </button>

        <Link
          href={`/documents?scheme=${encodeURIComponent(schemeId)}`}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <span>{ui.schemes.documentChecklistBtn}</span>
        </Link>

        <button
          type="button"
          onClick={() => setReportOpen((prev) => !prev)}
          aria-expanded={reportOpen}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer whitespace-nowrap ml-auto"
        >
          <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{ui.schemes.reportIssueBtn}</span>
        </button>
      </div>

      {/* Inline Report Incorrect Information Form */}
      {reportOpen && (
        <form
          onSubmit={(e) => void handleReportSubmit(e)}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[#0F2744]">
                {ui.schemes.reportFormHeading}
              </p>
              <p className="text-slate-600 mt-0.5">
                {ui.schemes.reportFormSubheading}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              aria-label={ui.schemes.closeReportFormAria}
              className="p-1.5 text-slate-500 hover:text-[#0F2744] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="report-type"
                className="block font-semibold text-[#0F2744] mb-1"
              >
                {ui.schemes.reportIssueCategory}
              </label>
              <select
                id="report-type"
                value={reportType}
                onChange={(e) =>
                  setReportType(
                    e.target.value as "scheme_correction" | "broken_link"
                  )
                }
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
              >
                <option value="scheme_correction">
                  {ui.schemes.reportTypeCorrection}
                </option>
                <option value="broken_link">
                  {ui.schemes.reportTypeBrokenLink}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="report-email"
                className="block font-semibold text-[#0F2744] mb-1"
              >
                {ui.schemes.reportEmailOptional}
              </label>
              <input
                id="report-email"
                type="email"
                value={reportEmail}
                onChange={(e) => setReportEmail(e.target.value)}
                placeholder={user?.email || "you@example.com"}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="report-subject"
              className="block font-semibold text-[#0F2744] mb-1"
            >
              {ui.schemes.reportSubjectLabel}
            </label>
            <input
              id="report-subject"
              type="text"
              required
              minLength={3}
              maxLength={180}
              value={reportSubject}
              onChange={(e) => setReportSubject(e.target.value)}
              placeholder={translate("schemes.reportSubjectPlaceholder", {
                name: schemeName,
              })}
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
            />
          </div>

          <div>
            <label
              htmlFor="report-details"
              className="block font-semibold text-[#0F2744] mb-1"
            >
              {ui.schemes.reportDetailsLabel}
            </label>
            <textarea
              id="report-details"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder={ui.schemes.reportDetailsPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/support?scheme=${encodeURIComponent(schemeId)}`}
              className="font-semibold text-[#1D4ED8] hover:underline"
            >
              {ui.schemes.openFullSupportQueue}
            </Link>
            <button
              type="submit"
              disabled={reportSubmitting}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {reportSubmitting
                  ? ui.schemes.submittingReport
                  : ui.schemes.submitReportBtn}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
