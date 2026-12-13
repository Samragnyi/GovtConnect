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
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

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
          text: pick(
            `${schemeName} — Official eligibility, documents & portal guide on GovtConnect`,
            `${schemeName} — GovtConnect पर आधिकारिक पात्रता, दस्तावेज एवं पोर्टल गाइड`,
            `${schemeName} — GovtConnect-এ সরকারি যোগ্যতা, নথি ও পোর্টাল নির্দেশিকা`
          ),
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
        ? pick(
            `Share link copied for ${schemeName}.`,
            `${schemeName} का लिंक कॉपी हो गया।`,
            `${schemeName}-এর লিংক কপি হয়েছে।`
          )
        : pick(
            `Ready to share: ${shareUrl}`,
            `साझा करने के लिए तैयार: ${shareUrl}`,
            `শেয়ার করার জন্য প্রস্তুত: ${shareUrl}`
          ),
      "success"
    );
  }

  async function startTracking() {
    if (!user) {
      notify(
        pick(
          "Please sign in to track applications in your personal dashboard.",
          "अपने व्यक्तिगत डैशबोर्ड में आवेदन ट्रैक करने के लिए कृपया साइन इन करें।",
          "আপনার ব্যক্তিগত ড্যাশবোর্ডে আবেদন ট্র্যাক করতে অনুগ্রহ করে সাইন ইন করুন।"
        ),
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
          next_action: pick(
            "Review required documents and eligibility conditions",
            "आवश्यक दस्तावेज और पात्रता शर्तों की समीक्षा करें",
            "প্রয়োজনীয় নথি এবং যোগ্যতার শর্তাবলি পর্যালোচনা করুন"
          ),
        }),
      });
      if (res.ok) {
        notify(
          pick(
            "Added to your Application Tracker.",
            "आपके आवेदन ट्रैकर में जोड़ा गया।",
            "আপনার আবেদন ট্র্যাকারে যোগ করা হয়েছে।"
          ),
          "success"
        );
      } else {
        notify(
          pick(
            "Unable to update Application Tracker.",
            "आवेदन ट्रैकर अपडेट नहीं किया जा सका।",
            "আবেদন ট্র্যাকার আপডেট করা যায়নি।"
          ),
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
        pick(
          "Please sign in to set personal deadline reminders.",
          "व्यक्तिगत समय-सीमा अनुस्मारक सेट करने के लिए कृपया साइन इन करें।",
          "ব্যক্তিগত সময়সীমা রিমাইন্ডার সেট করতে অনুগ্রহ করে সাইন ইন করুন।"
        ),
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
          title: pick(
            `Check portal & deadline for ${schemeName}`,
            `${schemeName} के पोर्टल और अंतिम तिथि की जांच करें`,
            `${schemeName}-এর পোর্টাল ও শেষ তারিখ যাচাই করুন`
          ),
          message: pick(
            "Verify current application window on the official portal and review your document checklist.",
            "आधिकारिक पोर्टल पर वर्तमान आवेदन अवधि की जांच करें और अपनी दस्तावेज सूची सत्यापित करें।",
            "সরকারি পোর্টালে বর্তমান আবেদনের সময়সীমা যাচাই করুন এবং আপনার নথির তালিকা দেখুন।"
          ),
          due_date: due,
        }),
      });
      if (res.ok) {
        notify(
          pick(
            "Reminder added to Notifications & Reminders.",
            "सूचनाएं एवं अनुस्मारक में रिमाइंडर जोड़ा गया।",
            "বিজ্ঞপ্তি ও রিমাইন্ডারে রিমাইন্ডার যোগ করা হয়েছে।"
          ),
          "success"
        );
      } else {
        notify(
          pick(
            "Unable to add reminder.",
            "रिमाइंडर जोड़ा नहीं जा सका।",
            "রিমাইন্ডার যোগ করা যায়নি।"
          ),
          "error"
        );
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
            pick(
              "Unable to submit correction report.",
              "सुधार रिपोर्ट सबमिट नहीं हो सकी।",
              "সংশোধন প্রতিবেদন জমা দেওয়া যায়নি।"
            ),
          "error"
        );
        return;
      }
      setReportSubject("");
      setReportDescription("");
      setReportOpen(false);
      notify(
        pick(
          "Thank you. Your correction report was queued for review.",
          "धन्यवाद। आपकी सुधार रिपोर्ट सत्यापन समीक्षा के लिए भेज दी गई है।",
          "ধন্যবাদ। আপনার সংশোধন প্রতিবেদন পর্যালোচনার জন্য পাঠানো হয়েছে।"
        ),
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
            {isSaved
              ? ui.common.saved
              : pick("Save Scheme", "योजना सहेजें", "প্রকল্প সংরক্ষণ করুন")}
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
            {copied
              ? pick("Link Copied", "लिंक कॉपी हुआ", "লিংক কপি হয়েছে")
              : pick("Share", "साझा करें", "শেয়ার করুন")}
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
              {pick(
                `Open Comparison (${compareIds.length}/4)`,
                `तुलना खोलें (${compareIds.length}/4)`,
                `তুলনা দেখুন (${compareIds.length}/4)`
              )}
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
          <span>
            {pick("Track Application", "आवेदन ट्रैक करें", "আবেদন ট্র্যাক করুন")}
          </span>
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
          <span>
            {pick("Set Reminder", "रिमाइंडर सेट करें", "রিমাইন্ডার সেট করুন")}
          </span>
        </button>

        <Link
          href={`/documents?scheme=${encodeURIComponent(schemeId)}`}
          className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <span>
            {pick("Document Checklist", "दस्तावेज चेकलिस्ट", "নথির চেকলিস্ট")}
          </span>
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
                {pick(
                  "Report Outdated or Incorrect Scheme Information",
                  "पुरानी या गलत योजना जानकारी की रिपोर्ट करें",
                  "পুরনো বা ভুল প্রকল্প তথ্যের অভিযোগ জানান"
                )}
              </p>
              <p className="text-slate-600 mt-0.5">
                {pick(
                  "Flag broken official URLs, updated benefit amounts, or incorrect dates for verification review.",
                  "टूटे हुए आधिकारिक लिंक, अद्यतन लाभ राशि या गलत तिथियों की सत्यापन समीक्षा के लिए रिपोर्ट करें।",
                  "অকার্যকর সরকারি লিংক, পরিবর্তিত সুবিধার পরিমাণ বা ভুল তারিখ যাচাইয়ের জন্য জানান।"
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              aria-label={pick(
                "Close report form",
                "रिपोर्ट फॉर्म बंद करें",
                "অভিযোগ ফর্ম বন্ধ করুন"
              )}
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
                {pick("Issue Category", "समस्या श्रेणी", "সমস্যার ধরন")}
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
                  {pick(
                    "Outdated Eligibility, Amount, or Date",
                    "पुरानी पात्रता, राशि या तिथि",
                    "পুরনো যোগ্যতা, পরিমাণ বা তারিখ"
                  )}
                </option>
                <option value="broken_link">
                  {pick(
                    "Broken Official Portal Link",
                    "आधिकारिक पोर्टल लिंक काम नहीं कर रहा",
                    "সরকারি পোর্টাল লিংক কাজ করছে না"
                  )}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="report-email"
                className="block font-semibold text-[#0F2744] mb-1"
              >
                {pick(
                  "Contact Email (optional)",
                  "संपर्क ईमेल (वैकल्पिक)",
                  "যোগাযোগের ইমেল (ঐচ্ছিক)"
                )}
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
              {pick("Short Summary", "संक्षिप्त सारांश", "সংক্ষিপ্ত সারসংক্ষেপ")}
            </label>
            <input
              id="report-subject"
              type="text"
              required
              minLength={3}
              maxLength={180}
              value={reportSubject}
              onChange={(e) => setReportSubject(e.target.value)}
              placeholder={pick(
                `e.g., Updated circular for ${schemeName}`,
                `उदा. ${schemeName} के लिए अद्यतन परिपत्र`,
                `যেমন: ${schemeName}-এর জন্য নতুন বিজ্ঞপ্তি`
              )}
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
            />
          </div>

          <div>
            <label
              htmlFor="report-details"
              className="block font-semibold text-[#0F2744] mb-1"
            >
              {pick(
                "Details & Official Circular Reference",
                "विवरण एवं आधिकारिक परिपत्र संदर्भ",
                "বিস্তারিত ও সরকারি বিজ্ঞপ্তির সূত্র"
              )}
            </label>
            <textarea
              id="report-details"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder={pick(
                "Describe what needs correction and share an official .gov.in circular reference if available...",
                "बताएं कि क्या सुधार आवश्यक है और यदि उपलब्ध हो तो आधिकारिक .gov.in संदर्भ साझा करें...",
                "কী সংশোধন প্রয়োজন তা বর্ণনা করুন এবং সম্ভব হলে সরকারি .gov.in সূত্র শেয়ার করুন..."
              )}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2744]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/support?scheme=${encodeURIComponent(schemeId)}`}
              className="font-semibold text-[#1D4ED8] hover:underline"
            >
              {pick(
                "Open Full Support & Correction Queue →",
                "पूर्ण सहायता और सुधार कतार खोलें →",
                "সম্পূর্ণ সহায়তা ও সংশোধন তালিকা দেখুন →"
              )}
            </Link>
            <button
              type="submit"
              disabled={reportSubmitting}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {reportSubmitting
                  ? pick("Submitting...", "भेजा जा रहा है...", "জমা দেওয়া হচ্ছে...")
                  : pick("Submit Report", "रिपोर्ट सबमिट करें", "রিপোর্ট জমা দিন")}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
