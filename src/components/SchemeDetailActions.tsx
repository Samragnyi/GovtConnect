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
  const { user, savedIds, compareIds, toggleSave, toggleCompare, notify, language, ui } =
    useApp();
  const hi = language === "hi";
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
          text: hi
            ? `${schemeName} — GovtConnect पर आधिकारिक पात्रता, दस्तावेज एवं पोर्टल गाइड`
            : `${schemeName} — Official eligibility, documents & portal guide on GovtConnect`,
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
        ? hi
          ? `${schemeName} का लिंक कॉपी हो गया।`
          : `Share link copied for ${schemeName}.`
        : hi
        ? `साझा करने के लिए तैयार: ${shareUrl}`
        : `Ready to share: ${shareUrl}`,
      "success"
    );
  }

  async function startTracking() {
    if (!user) {
      notify(
        hi
          ? "अपने व्यक्तिगत डैशबोर्ड में आवेदन ट्रैक करने के लिए कृपया साइन इन करें।"
          : "Please sign in to track applications in your personal dashboard.",
        "info"
      );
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
          next_action: hi
            ? "आवश्यक दस्तावेज और पात्रता शर्तों की समीक्षा करें"
            : "Review required documents and eligibility conditions",
        }),
      });
      if (res.ok) {
        notify(
          hi ? "आपके आवेदन ट्रैकर में जोड़ा गया।" : "Added to your Application Tracker.",
          "success"
        );
      } else {
        notify(
          hi ? "आवेदन ट्रैकर अपडेट नहीं किया जा सका।" : "Unable to update Application Tracker.",
          "error"
        );
      }
    } finally {
      setTrackingLoading(false);
    }
  }

  async function addReminder() {
    if (!user) {
      notify(
        hi
          ? "व्यक्तिगत समय-सीमा अनुस्मारक सेट करने के लिए कृपया साइन इन करें।"
          : "Please sign in to set personal deadline reminders.",
        "info"
      );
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
          title: hi
            ? `${schemeName} के पोर्टल और अंतिम तिथि की जांच करें`
            : `Check portal & deadline for ${schemeName}`,
          message: hi
            ? "आधिकारिक पोर्टल पर वर्तमान आवेदन अवधि की जांच करें और अपनी दस्तावेज सूची सत्यापित करें।"
            : "Verify current application window on the official portal and review your document checklist.",
          due_date: due,
        }),
      });
      if (res.ok) {
        notify(
          hi
            ? "सूचनाएं एवं अनुस्मारक में रिमाइंडर जोड़ा गया।"
            : "Reminder added to Notifications & Reminders.",
          "success"
        );
      } else {
        notify(hi ? "रिमाइंडर जोड़ा नहीं जा सका।" : "Unable to add reminder.", "error");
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
        notify(
          data.error ||
            (hi ? "सुधार रिपोर्ट सबमिट नहीं हो सकी।" : "Unable to submit correction report."),
          "error"
        );
        return;
      }
      setReportSubject("");
      setReportDescription("");
      setReportOpen(false);
      notify(
        hi
          ? "धन्यवाद। आपकी सुधार रिपोर्ट सत्यापन समीक्षा के लिए भेज दी गई है।"
          : "Thank you. Your correction report was queued for review.",
        "success"
      );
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
            {isSaved ? ui.common.saved : hi ? "योजना सहेजें" : "Save Scheme"}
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
            {copied ? (hi ? "लिंक कॉपी हुआ" : "Link Copied") : hi ? "साझा करें" : "Share"}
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
              {hi
                ? `तुलना खोलें (${compareIds.length}/4)`
                : `Open Comparison (${compareIds.length}/4)`}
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
          <span>{hi ? "आवेदन ट्रैक करें" : "Track Application"}</span>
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
          <span>{hi ? "रिमाइंडर सेट करें" : "Set Reminder"}</span>
        </button>

        <Link
          href={`/documents?scheme=${encodeURIComponent(schemeId)}`}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <span>{hi ? "दस्तावेज चेकलिस्ट" : "Document Checklist"}</span>
        </Link>

        <button
          type="button"
          onClick={() => setReportOpen((prev) => !prev)}
          aria-expanded={reportOpen}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer whitespace-nowrap ml-auto"
        >
          <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{ui.schemeDetail.reportIssueBtn}</span>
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
                {hi
                  ? "पुरानी या गलत योजना जानकारी की रिपोर्ट करें"
                  : "Report Outdated or Incorrect Scheme Information"}
              </p>
              <p className="text-slate-600 mt-0.5">
                {hi
                  ? "टूटे हुए आधिकारिक लिंक, अद्यतन लाभ राशि या गलत तिथियों की सत्यापन समीक्षा के लिए रिपोर्ट करें।"
                  : "Flag broken official URLs, updated benefit amounts, or incorrect dates for verification review."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              aria-label={hi ? "रिपोर्ट फॉर्म बंद करें" : "Close report form"}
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
                {hi ? "समस्या श्रेणी" : "Issue Category"}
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
                  {hi
                    ? "पुरानी पात्रता, राशि या तिथि"
                    : "Outdated Eligibility, Amount, or Date"}
                </option>
                <option value="broken_link">
                  {hi ? "आधिकारिक पोर्टल लिंक काम नहीं कर रहा" : "Broken Official Portal Link"}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="report-email"
                className="block font-semibold text-[#0F2744] mb-1"
              >
                {hi ? "संपर्क ईमेल (वैकल्पिक)" : "Contact Email (optional)"}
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
              {hi ? "संक्षिप्त सारांश" : "Short Summary"}
            </label>
            <input
              id="report-subject"
              type="text"
              required
              minLength={3}
              maxLength={180}
              value={reportSubject}
              onChange={(e) => setReportSubject(e.target.value)}
              placeholder={
                hi
                  ? `उदा. ${schemeName} के लिए अद्यतन परिपत्र`
                  : `e.g., Updated circular for ${schemeName}`
              }
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
            />
          </div>

          <div>
            <label
              htmlFor="report-details"
              className="block font-semibold text-[#0F2744] mb-1"
            >
              {hi
                ? "विवरण एवं आधिकारिक परिपत्र संदर्भ"
                : "Details & Official Circular Reference"}
            </label>
            <textarea
              id="report-details"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder={
                hi
                  ? "बताएं कि क्या सुधार आवश्यक है और यदि उपलब्ध हो तो आधिकारिक .gov.in संदर्भ साझा करें..."
                  : "Describe what needs correction and share an official .gov.in circular reference if available..."
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/support?scheme=${encodeURIComponent(schemeId)}`}
              className="font-semibold text-[#1D4ED8] hover:underline"
            >
              {hi
                ? "पूर्ण सहायता और सुधार कतार खोलें →"
                : "Open Full Support & Correction Queue →"}
            </Link>
            <button
              type="submit"
              disabled={reportSubmitting}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {reportSubmitting
                  ? hi
                    ? "भेजा जा रहा है..."
                    : "Submitting..."
                  : hi
                  ? "रिपोर्ट सबमिट करें"
                  : "Submit Report"}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
