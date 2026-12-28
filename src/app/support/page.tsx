"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  LifeBuoy,
  RotateCcw,
  Send,
} from "lucide-react";
import type { FeedbackTicket, Scheme } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { localizeApiMessage, localizeScheme } from "@/lib/locales/helpers";

const FEEDBACK_INBOX_EMAIL = "bhowmicksamragnyee@gmail.com";

interface SubmittedSummary {
  ticketType: FeedbackTicket["ticket_type"];
  subject: string;
  replyEmail: string | null;
  schemeName: string | null;
  deliveryMode: "email" | "queued";
}

export default function SupportPage() {
  const { user, language, notify } = useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [ticketType, setTicketType] =
    useState<FeedbackTicket["ticket_type"]>("scheme_correction");
  const [schemeId, setSchemeId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deliveryNotice, setDeliveryNotice] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] =
    useState<SubmittedSummary | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramScheme = params.get("scheme") || "";
    const paramType = params.get("type") || "";
    if (
      paramType === "feedback" ||
      paramType === "scheme_correction" ||
      paramType === "broken_link" ||
      paramType === "support"
    ) {
      queueMicrotask(() => setTicketType(paramType));
    }

    fetch("/api/schemes", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { schemes: Scheme[] }) => {
        setSchemes(d.schemes || []);
        if (paramScheme) setSchemeId(paramScheme);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.email) {
      queueMicrotask(() => {
        setContactEmail((prev) => prev || user.email || "");
      });
    }
  }, [user]);

  function getTicketTypeLabel(type: FeedbackTicket["ticket_type"]): string {
    if (type === "feedback") {
      return pick("General Feedback", "सामान्य प्रतिक्रिया", "সাধারণ মতামত");
    }
    if (type === "broken_link") {
      return pick("Broken Official URL", "टूटा हुआ आधिकारिक URL", "অকার্যকর সরকারি URL");
    }
    if (type === "support") {
      return pick("Platform Help / Support", "प्लेटफ़ॉर्म सहायता", "প্ল্যাটফর্ম সহায়তা");
    }
    return pick(
      "Scheme Rule / Data Correction",
      "योजना नियम / डेटा सुधार",
      "প্রকল্পের নিয়ম / তথ্য সংশোধন"
    );
  }

  function handleSendAnother() {
    setSubmittedSummary(null);
    setDeliveryNotice(null);
    setSubject("");
    setDescription("");
    setSchemeId("");
    setContactEmail(user?.email || "");
  }

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setDeliveryNotice(null);

    const cleanSubject = subject.replace(/[\r\n]+/g, " ").trim().slice(0, 180);
    const cleanDescription = description.trim().slice(0, 2000);
    const cleanEmail = contactEmail.trim();

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_type: ticketType,
          scheme_id: schemeId || null,
          subject: cleanSubject,
          description: cleanDescription,
          contact_email: cleanEmail || null,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        const fallbackMessage = data.error
          ? localizeApiMessage(data.error, language)
          : pick(
              "Unable to send feedback right now. Please try again.",
              "अभी प्रतिक्रिया भेजी नहीं जा सकी। कृपया पुनः प्रयास करें।",
              "এই মুহূর্তে মতামত পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
            );
        setDeliveryNotice(fallbackMessage);
        return;
      }

      const matchedScheme = schemeId
        ? schemes.find((s) => s.scheme_id === schemeId) || null
        : null;
      const localizedSchemeName = matchedScheme
        ? localizeScheme(matchedScheme, language).name
        : null;

      let deliveryMode: "email" | "queued" = data.emailConfigured
        ? "email"
        : "queued";

      if (!data.emailConfigured) {
        const typeLabel = getTicketTypeLabel(ticketType);
        const fsPayload: Record<string, string> = {
          _subject: `[GovtConnect ${typeLabel}] ${cleanSubject}`,
          _template: "table",
          _captcha: "false",
          Type: typeLabel,
          "Related Scheme": localizedSchemeName || "None / General",
          Subject: cleanSubject,
          Message: cleanDescription,
          "Submitted At": new Date().toISOString(),
        };
        if (cleanEmail) {
          fsPayload.email = cleanEmail;
          fsPayload._replyto = cleanEmail;
          fsPayload["Contact Email"] = cleanEmail;
        }

        const relayPromise = fetch(
          `https://formsubmit.co/ajax/${FEEDBACK_INBOX_EMAIL}`,
          {
            method: "POST",
            keepalive: true,
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(fsPayload),
          }
        )
          .then(async (fsRes) => {
            const fsText = await fsRes.text();
            let fsData: { success?: boolean | string; message?: string } = {};
            try {
              fsData = JSON.parse(fsText) as {
                success?: boolean | string;
                message?: string;
              };
            } catch {
              fsData = { message: fsText };
            }
            const msgLower = String(fsData.message || "").toLowerCase();
            if (msgLower.includes("activation") || msgLower.includes("activate")) {
              return "activation" as const;
            }
            if (fsRes.ok && String(fsData.success).toLowerCase() === "true") {
              return "sent" as const;
            }
            return "queued" as const;
          })
          .catch(() => "queued" as const);

        const raceOutcome = await Promise.race([
          relayPromise,
          new Promise<"timeout">((resolve) =>
            setTimeout(() => resolve("timeout"), 700)
          ),
        ]);

        if (raceOutcome === "activation") {
          setDeliveryNotice(
            pick(
              `One-time setup: we sent an activation email to ${FEEDBACK_INBOX_EMAIL}. Open your Gmail, click "Activate Form", and then submit again.`,
              `एक बार का सेटअप: ${FEEDBACK_INBOX_EMAIL} पर एक एक्टिवेशन ईमेल भेजा गया है। अपना Gmail खोलें, "Activate Form" पर क्लिक करें, और फिर से सबमिट करें।`,
              `একবারের সেটআপ: ${FEEDBACK_INBOX_EMAIL} এ একটি অ্যাক্টিভেশন ইমেইল পাঠানো হয়েছে। আপনার Gmail খুলে "Activate Form"-এ ক্লিক করুন এবং তারপর আবার জমা দিন।`
            )
          );
          return;
        }

        if (raceOutcome === "sent") {
          deliveryMode = "email";
        }
      }

      setSubmittedSummary({
        ticketType,
        subject: cleanSubject,
        replyEmail: cleanEmail || null,
        schemeName: localizedSchemeName,
        deliveryMode,
      });
      setSubject("");
      setDescription("");
      notify(
        pick(
          "Your feedback is successfully submitted.",
          "आपकी प्रतिक्रिया सफलतापूर्वक सबमिट हो गई है।",
          "আপনার মতামত সফলভাবে জমা দেওয়া হয়েছে।"
        ),
        "success"
      );
    } catch {
      const msg = pick(
        "Unable to send feedback right now. Please try again.",
        "अभी प्रतिक्रिया भेजी नहीं जा सकी। कृपया पुनः प्रयास करें।",
        "এই মুহূর্তে মতামত পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
      );
      setDeliveryNotice(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
          <LifeBuoy className="h-7 w-7 text-blue-700 shrink-0" />
          {pick(
            "User Support, Feedback & Scheme Correction",
            "उपयोगकर्ता सहायता, प्रतिक्रिया और योजना सुधार",
            "ব্যবহারকারী সহায়তা, মতামত ও প্রকল্প সংশোধন"
          )}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          {pick(
            "Help keep GovtConnect accurate. Report outdated benefit amounts, broken government URLs, missing district coverage, or ask for help using the platform.",
            "GovtConnect को सटीक रखने में मदद करें। पुरानी लाभ राशि, टूटे हुए सरकारी URL, छूटे हुए जिले की जानकारी की रिपोर्ट करें या प्लेटफ़ॉर्म के उपयोग में सहायता मांगें।",
            "GovtConnect নির্ভুল রাখতে সাহায্য করুন। পুরোনো সুবিধার পরিমাণ, অকার্যকর সরকারি URL, বাদ পড়া জেলার তথ্য জানান অথবা প্ল্যাটফর্ম ব্যবহারে সহায়তা চান।"
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {submittedSummary ? (
          <section
            aria-live="polite"
            className="lg:col-span-7 rounded-2xl border border-emerald-200 dark:border-emerald-500/40 bg-white dark:bg-[#0F1D33] p-8 shadow-sm text-center space-y-5"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-[#0F2744] dark:text-white">
                {pick(
                  "Your feedback is successfully submitted",
                  "आपकी प्रतिक्रिया सफलतापूर्वक सबमिट हो गई है",
                  "আপনার মতামত সফলভাবে জমা দেওয়া হয়েছে"
                )}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                {submittedSummary.deliveryMode === "email"
                  ? pick(
                      `Thank you for sharing your feedback! It has been delivered straight to ${FEEDBACK_INBOX_EMAIL}.`,
                      `अपनी प्रतिक्रिया साझा करने के लिए धन्यवाद! यह सीधे ${FEEDBACK_INBOX_EMAIL} पर भेज दी गई है।`,
                      `আপনার মতামত জানানোর জন্য ধন্যবাদ! এটি সরাসরি ${FEEDBACK_INBOX_EMAIL} এ পাঠানো হয়েছে।`
                    )
                  : pick(
                      `Thank you for sharing your feedback! Your report has been saved and queued for delivery to ${FEEDBACK_INBOX_EMAIL}.`,
                      `अपनी प्रतिक्रिया साझा करने के लिए धन्यवाद! आपकी रिपोर्ट सहेज ली गई है और ${FEEDBACK_INBOX_EMAIL} पर भेजने के लिए कतारबद्ध की गई है।`,
                      `আপনার মতামত জানানোর জন্য ধন্যবাদ! আপনার রিপোর্টটি সংরক্ষণ করা হয়েছে এবং ${FEEDBACK_INBOX_EMAIL} এ পাঠানোর জন্য পাঠানো হচ্ছে।`
                    )}
              </p>
            </div>

            <div className="mx-auto max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-4 text-left text-xs space-y-2 text-slate-700 dark:text-slate-200">
              <div className="flex items-start justify-between gap-3">
                <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                  {pick("Type", "प्रकार", "ধরন")}
                </span>
                <span className="font-medium text-right">
                  {getTicketTypeLabel(submittedSummary.ticketType)}
                </span>
              </div>
              {submittedSummary.subject && (
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                    {pick("Subject", "विषय", "বিষয়")}
                  </span>
                  <span className="font-medium text-right break-words">
                    {submittedSummary.subject}
                  </span>
                </div>
              )}
              {submittedSummary.schemeName && (
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                    {pick("Scheme", "योजना", "প্রকল্প")}
                  </span>
                  <span className="font-medium text-right">
                    {submittedSummary.schemeName}
                  </span>
                </div>
              )}
              {submittedSummary.replyEmail && (
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                    {pick("Reply Email", "उत्तर ईमेल", "উত্তরের ইমেইল")}
                  </span>
                  <span className="font-medium text-right break-all">
                    {submittedSummary.replyEmail}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleSendAnother}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                {pick(
                  "Submit Another Feedback",
                  "एक और प्रतिक्रिया भेजें",
                  "আরেকটি মতামত পাঠান"
                )}
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-600 px-5 py-2.5 text-sm font-semibold text-[#0F2744] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                {pick("Back to Home", "होम पर लौटें", "হোমে ফিরে যান")}
              </Link>
            </div>
          </section>
        ) : (
          <form
            onSubmit={submitTicket}
            className="lg:col-span-7 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0F2744]">
              {pick(
                "Submit Feedback or Correction Report",
                "प्रतिक्रिया या सुधार रिपोर्ट सबमिट करें",
                "মতামত বা সংশোধন রিপোর্ট জমা দিন"
              )}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="support-ticket-type"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  {pick("Report Type", "रिपोर्ट का प्रकार", "রিপোর্টের ধরন")}
                </label>
                <select
                  id="support-ticket-type"
                  value={ticketType}
                  onChange={(e) =>
                    setTicketType(e.target.value as FeedbackTicket["ticket_type"])
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="scheme_correction">
                    {pick(
                      "Scheme Rule / Data Correction",
                      "योजना नियम / डेटा सुधार",
                      "প্রকল্পের নিয়ম / তথ্য সংশোধন"
                    )}
                  </option>
                  <option value="broken_link">
                    {pick(
                      "Broken Official URL",
                      "टूटा हुआ आधिकारिक URL",
                      "অকার্যকর সরকারি URL"
                    )}
                  </option>
                  <option value="support">
                    {pick(
                      "Platform Help / Support",
                      "प्लेटफ़ॉर्म सहायता",
                      "প্ল্যাটফর্ম সহায়তা"
                    )}
                  </option>
                  <option value="feedback">
                    {pick("General Feedback", "सामान्य प्रतिक्रिया", "সাধারণ মতামত")}
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="support-scheme-id"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  {pick(
                    "Related Scheme (optional)",
                    "संबंधित योजना (वैकल्पिक)",
                    "সম্পর্কিত প্রকল্প (ঐচ্ছিক)"
                  )}
                </label>
                <select
                  id="support-scheme-id"
                  value={schemeId}
                  onChange={(e) => setSchemeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">
                    {pick("None / General", "कोई नहीं / सामान्य", "কোনোটিই নয় / সাধারণ")}
                  </option>
                  {schemes.map((s) => (
                    <option key={s.scheme_id} value={s.scheme_id}>
                      {localizeScheme(s, language).name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="support-subject"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                {pick("Subject", "विषय", "বিষয়")}
              </label>
              <input
                id="support-subject"
                type="text"
                required
                minLength={3}
                maxLength={180}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={pick(
                  "Brief summary of the correction or question",
                  "सुधार या प्रश्न का संक्षिप्त सारांश",
                  "সংশোধন বা প্রশ্নের সংক্ষিপ্ত সারসংক্ষেপ"
                )}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="support-description"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                {pick(
                  "Details (include official circular reference if reporting a scheme update)",
                  "विवरण (यदि योजना अपडेट की रिपोर्ट कर रहे हैं तो आधिकारिक परिपत्र संदर्भ जोड़ें)",
                  "বিস্তারিত (প্রকল্প আপডেটের তথ্য দিলে সরকারি বিজ্ঞপ্তির সূত্র উল্লেখ করুন)"
                )}
              </label>
              <textarea
                id="support-description"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={pick(
                  "Describe what needs attention...",
                  "बताएं कि किस जानकारी में सुधार या सहायता चाहिए...",
                  "কী বিষয়ে সংশোধন বা সহায়তা প্রয়োজন তা লিখুন..."
                )}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="support-email"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                {pick(
                  "Contact Email (optional)",
                  "संपर्क ईमेल (वैकल्पिक)",
                  "যোগাযোগের ইমেইল (ঐচ্ছিক)"
                )}
              </label>
              <input
                id="support-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder={pick(
                  "you@example.com",
                  "aapka@example.com",
                  "apnar@example.com"
                )}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <p className="mt-1 text-xs text-slate-500">
                {pick(
                  "Add your email if you'd like a direct reply to your feedback.",
                  "यदि आप अपनी प्रतिक्रिया का सीधा उत्तर चाहते हैं तो अपना ईमेल दर्ज करें।",
                  "আপনার মতামতের সরাসরি উত্তর চাইলে আপনার ইমেইল লিখুন।"
                )}
              </p>
            </div>

            {deliveryNotice && (
              <p className="rounded-lg border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                {deliveryNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? pick("Sending...", "भेजा जा रहा है...", "পাঠানো হচ্ছে...")
                : pick("Submit Report", "रिपोर्ट सबमिट करें", "রিপোর্ট জমা দিন")}
            </button>
          </form>
        )}

        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-blue-700 shrink-0" />
              {pick(
                "Frequently Asked Questions",
                "अक्सर पूछे जाने वाले प्रश्न",
                "সাধারণ জিজ্ঞাস্য প্রশ্নাবলী"
              )}
            </h2>
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div>
                <p className="font-semibold text-[#0F2744]">
                  {pick(
                    "Is GovtConnect an official government website?",
                    "क्या GovtConnect एक आधिकारिक सरकारी वेबसाइट है?",
                    "GovtConnect কি একটি সরকারি ওয়েবসাইট?"
                  )}
                </p>
                <p className="mt-0.5">
                  {pick(
                    "No. GovtConnect is an independent discovery & preparation service. All final applications happen on official government portals or local facilitation centres.",
                    "नहीं। GovtConnect एक स्वतंत्र खोज और तैयारी सेवा है। सभी अंतिम आवेदन आधिकारिक सरकारी पोर्टल या स्थानीय सहायता केंद्रों पर किए जाते हैं।",
                    "না। GovtConnect একটি স্বাধীন তথ্য অনুসন্ধান ও প্রস্তুতি পরিষেবা। সমস্ত চূড়ান্ত আবেদন সরকারি পোর্টাল বা স্থানীয় সহায়তা কেন্দ্রের মাধ্যমে সম্পন্ন হয়।"
                  )}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0F2744]">
                  {pick(
                    "Do I need an Aadhaar number to browse or check eligibility?",
                    "क्या योजनाएं देखने या पात्रता जांचने के लिए आधार नंबर जरूरी है?",
                    "প্রকল্প দেখতে বা যোগ্যতা যাচাই করতে কি আধার নম্বর প্রয়োজন?"
                  )}
                </p>
                <p className="mt-0.5">
                  {pick(
                    "No. You never need to enter Aadhaar, PAN, OTPs, or banking credentials on GovtConnect.",
                    "नहीं। GovtConnect पर आपको कभी भी आधार, पैन, OTP या बैंकिंग जानकारी दर्ज करने की आवश्यकता नहीं है।",
                    "না। GovtConnect-এ আপনাকে কখনোই আধার, প্যান, OTP বা ব্যাংকিং তথ্য দিতে হবে না।"
                  )}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0F2744]">
                  {pick(
                    "Why are some schemes labeled Demonstration Sample or Unverified?",
                    "कुछ योजनाओं पर डेमो सैंपल या असत्यापित लेबल क्यों लगा है?",
                    "কিছু প্রকল্পে কেন ডেমো নমুনা বা অযাচাইকৃত লেখা থাকে?"
                  )}
                </p>
                <p className="mt-0.5">
                  {pick(
                    "To protect citizen trust, GovtConnect never fabricates live government API confirmations. Every entry states its verification status and last review date transparently.",
                    "नागरिक विश्वास की रक्षा के लिए, GovtConnect कभी भी फर्जी लाइव सरकारी API पुष्टि नहीं दिखाता। हर प्रविष्टि अपनी सत्यापन स्थिति और अंतिम समीक्षा तिथि स्पष्ट रूप से बताती है।",
                    "নাগরিকদের আস্থা বজায় রাখতে GovtConnect কখনোই ভুয়া লাইভ সরকারি API নিশ্চিতকরণ দেখায় না। প্রতিটি তথ্যে তার যাচাইয়ের অবস্থা ও সর্বশেষ পর্যালোচনার তারিখ স্পষ্টভাবে উল্লেখ থাকে।"
                  )}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
