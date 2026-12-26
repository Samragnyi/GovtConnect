"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, Send, X } from "lucide-react";
import type { FeedbackTicket } from "@/lib/types";
import {
  clearGmailAccessToken,
  getAuthErrorCode,
  getGmailAccessToken,
  signInWithGoogleForGmail,
} from "@/lib/gmail-auth";
import { localizeApiMessage } from "@/lib/locales/helpers";

export const FEEDBACK_INBOX_EMAIL = "bhowmicksamragnyee@gmail.com";

interface FeedbackGmailModalProps {
  open: boolean;
  language: string;
  ticketType: FeedbackTicket["ticket_type"];
  schemeId: string;
  subject: string;
  description: string;
  contactEmail: string;
  onClose: () => void;
  onSent: (method: "sent" | "compose") => void;
  onNotify: (msg: string, type: "success" | "error" | "info") => void;
}

export function FeedbackGmailModal({
  open,
  language,
  ticketType,
  schemeId,
  subject,
  description,
  contactEmail,
  onClose,
  onSent,
  onNotify,
}: FeedbackGmailModalProps) {
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showFallbackLink, setShowFallbackLink] = useState(false);

  const ticketTypeLabel =
    ticketType === "feedback"
      ? pick("General Feedback", "सामान्य प्रतिक्रिया", "সাধারণ মতামত")
      : ticketType === "broken_link"
        ? pick("Broken Official URL", "टूटा हुआ आधिकारिक URL", "অকার্যকর সরকারি URL")
        : ticketType === "support"
          ? pick("Platform Help / Support", "प्लेटफ़ॉर्म सहायता", "প্ল্যাটফর্ম সহায়তা")
          : pick(
              "Scheme Rule / Data Correction",
              "योजना नियम / डेटा सुधार",
              "প্রকল্পের নিয়ম / তথ্য সংশোধন"
            );

  const gmailComposeUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("view", "cm");
    params.set("fs", "1");
    params.set("to", FEEDBACK_INBOX_EMAIL);
    const subjectLine = subject.trim()
      ? `[GovtConnect Feedback] ${subject.trim()}`
      : "[GovtConnect Feedback]";
    params.set("su", subjectLine);
    const bodyLines = [
      `Type: ${ticketTypeLabel}`,
      schemeId ? `Related Scheme ID: ${schemeId}` : null,
      contactEmail.trim() ? `Reply Email: ${contactEmail.trim()}` : null,
      "",
      description.trim(),
    ].filter((line): line is string => line !== null);
    params.set("body", bodyLines.join("\n"));
    return `https://mail.google.com/mail/?${params.toString()}`;
  }, [contactEmail, description, schemeId, subject, ticketTypeLabel]);

  if (!open) return null;

  const hasToken = Boolean(getGmailAccessToken());

  async function sendWithToken(token: string, fallbackEmail?: string | null) {
    const res = await fetch("/api/feedback/gmail", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ticket_type: ticketType,
        scheme_id: schemeId || null,
        subject: subject.trim(),
        description: description.trim(),
        contact_email: (contactEmail || fallbackEmail || "").trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (
        data.code === "GMAIL_AUTH_REQUIRED" ||
        res.status === 401 ||
        res.status === 403
      ) {
        clearGmailAccessToken();
        setShowFallbackLink(true);
        setNotice(
          pick(
            "Your Gmail permission expired. Please sign in with Google again.",
            "आपकी Gmail अनुमति समाप्त हो गई है। कृपया फिर से Google से साइन इन करें।",
            "আপনার Gmail অনুমতি শেষ হয়েছে। অনুগ্রহ করে আবার Google দিয়ে সাইন ইন করুন।"
          )
        );
        return false;
      }
      setNotice(
        data.error
          ? localizeApiMessage(data.error, language as "en" | "hi" | "bn")
          : pick(
              "Unable to send via Gmail right now.",
              "अभी Gmail से भेजा नहीं जा सका।",
              "এই মুহূর্তে Gmail দিয়ে পাঠানো যায়নি।"
            )
      );
      setShowFallbackLink(true);
      return false;
    }

    setNotice(null);
    setShowFallbackLink(false);
    onSent("sent");
    onNotify(
      pick(
        `Your feedback was sent directly to ${FEEDBACK_INBOX_EMAIL}.`,
        `आपकी प्रतिक्रिया सीधे ${FEEDBACK_INBOX_EMAIL} पर भेजी गई है।`,
        `আপনার মতামত সরাসরি ${FEEDBACK_INBOX_EMAIL} এ পাঠানো হয়েছে।`
      ),
      "success"
    );
    return true;
  }

  async function handleConfirmSend() {
    setBusy(true);
    setNotice(null);
    try {
      let token = getGmailAccessToken();
      let signedInEmail: string | null = null;
      if (!token) {
        const result = await signInWithGoogleForGmail();
        token = result.accessToken;
        signedInEmail = result.user.email || null;
      }
      await sendWithToken(token, signedInEmail);
    } catch (err) {
      const code = getAuthErrorCode(err);
      console.warn("[feedback-gmail-modal] Sign-in failed:", code);
      setShowFallbackLink(true);
      if (code === "auth/popup-blocked") {
        setNotice(
          pick(
            "Your browser blocked the Google sign-in window inside this preview. Use Open in Gmail below to send right away, or open this page in a new tab.",
            "आपके ब्राउज़र ने इस प्रीव्यू में Google साइन-इन विंडो को ब्लॉक कर दिया है। तुरंत भेजने के लिए नीचे Gmail में खोलें का उपयोग करें, या पेज को नए टैब में खोलें।",
            "আপনার ব্রাউজার এই প্রিভিউতে Google সাইন-ইন উইন্ডো ব্লক করেছে। এখনই পাঠাতে নিচের Gmail-এ খুলুন ব্যবহার করুন, অথবা পৃষ্ঠাটি নতুন ট্যাবে খুলুন।"
          )
        );
      } else if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/user-cancelled"
      ) {
        setNotice(
          pick(
            "The Google sign-in window was closed before sending. Try again or use Open in Gmail below.",
            "भेजने से पहले Google साइन-इन विंडो बंद हो गई। फिर से कोशिश करें या नीचे Gmail में खोलें का उपयोग करें।",
            "পাঠানোর আগেই Google সাইন-ইন উইন্ডো বন্ধ হয়ে গেছে। আবার চেষ্টা করুন অথবা নিচের Gmail-এ খুলুন ব্যবহার করুন।"
          )
        );
      } else {
        setNotice(
          pick(
            `Google sign-in could not complete (${code}). Use Open in Gmail below to send directly.`,
            `Google साइन-इन पूरा नहीं हो सका (${code})। सीधे भेजने के लिए नीचे Gmail में खोलें का उपयोग करें।`,
            `Google সাইন-ইন সম্পূর্ণ করা যায়নি (${code})। সরাসরি পাঠাতে নিচের Gmail-এ খুলুন ব্যবহার করুন।`
          )
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-gmail-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1D33] p-5 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="feedback-gmail-modal-title"
              className="text-base font-bold text-[#0F2744] dark:text-white"
            >
              {pick(
                "Send Feedback to Gmail",
                "Gmail पर प्रतिक्रिया भेजें",
                "Gmail-এ মতামত পাঠান"
              )}
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {pick(
                `This report will be sent directly to ${FEEDBACK_INBOX_EMAIL} and nowhere else.`,
                `यह रिपोर्ट सीधे ${FEEDBACK_INBOX_EMAIL} पर भेजी जाएगी और कहीं और सेव नहीं होगी।`,
                `এই রিপোর্টটি সরাসরি ${FEEDBACK_INBOX_EMAIL} এ পাঠানো হবে এবং অন্য কোথাও সংরক্ষণ করা হবে না।`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => !busy && onClose()}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={pick("Close", "बंद करें", "বন্ধ করুন")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs space-y-1.5 text-slate-700 dark:text-slate-200">
          <p>
            <span className="font-semibold text-[#0F2744] dark:text-slate-100">
              {pick("To:", "प्राप्तकर्ता:", "প্রাপক:")}
            </span>{" "}
            {FEEDBACK_INBOX_EMAIL}
          </p>
          <p>
            <span className="font-semibold text-[#0F2744] dark:text-slate-100">
              {pick("Type:", "प्रकार:", "ধরন:")}
            </span>{" "}
            {ticketTypeLabel}
          </p>
          <p>
            <span className="font-semibold text-[#0F2744] dark:text-slate-100">
              {pick("Subject:", "विषय:", "বিষয়:")}
            </span>{" "}
            {subject.trim()}
          </p>
          <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 max-h-28 overflow-y-auto whitespace-pre-wrap text-slate-600 dark:text-slate-300">
            {description.trim()}
          </div>
        </div>

        {notice && (
          <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
            {notice}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-slate-300 dark:border-slate-600 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
          >
            {pick("Cancel", "रद्द करें", "বাতিল")}
          </button>

          {hasToken ? (
            <button
              type="button"
              onClick={handleConfirmSend}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {busy
                ? pick("Sending...", "भेजा जा रहा है...", "পাঠানো হচ্ছে...")
                : pick("Confirm & Send", "पुष्टि करें और भेजें", "নিশ্চিত করুন ও পাঠান")}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmSend}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DADCE0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1F1F1F] shadow-sm hover:bg-[#F8FAFC] disabled:opacity-60 cursor-pointer transition-colors"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>
                {busy
                  ? pick("Sending...", "भेजा जा रहा है...", "পাঠানো হচ্ছে...")
                  : pick(
                      "Sign in with Google & Send",
                      "Google से साइन इन करें और भेजें",
                      "Google দিয়ে সাইন ইন করে পাঠান"
                    )}
              </span>
            </button>
          )}
        </div>

        {showFallbackLink && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onSent("compose");
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              {pick("Open in Gmail", "Gmail में खोलें", "Gmail-এ খুলুন")}
            </a>
            <a
              href="/support?type=feedback"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              {pick("Open in new tab", "नए टैब में खोलें", "নতুন ট্যাবে খুলুন")}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
