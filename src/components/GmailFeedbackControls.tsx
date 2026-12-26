"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, LogOut, Mail, Send, X } from "lucide-react";
import type { FeedbackTicket } from "@/lib/types";
import {
  clearGmailAccessToken,
  disconnectGmail,
  getGmailAccessToken,
  initGmailAuth,
  signInWithGoogleForGmail,
} from "@/lib/gmail-auth";
import { localizeApiMessage } from "@/lib/locales/helpers";

export const FEEDBACK_INBOX_EMAIL = "bhowmicksamragnyee@gmail.com";

interface GmailFeedbackControlsProps {
  language: string;
  ticketType: FeedbackTicket["ticket_type"];
  schemeId: string;
  subject: string;
  description: string;
  contactEmail: string;
  disabled: boolean;
  onEmailPrefill: (email: string) => void;
  onSent: (ticket: FeedbackTicket) => void;
  onNotify: (msg: string, type: "success" | "error" | "info") => void;
}

export function GmailFeedbackControls({
  language,
  ticketType,
  schemeId,
  subject,
  description,
  contactEmail,
  disabled,
  onEmailPrefill,
  onSent,
  onNotify,
}: GmailFeedbackControlsProps) {
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (firebaseUser) => {
        setGmailEmail(firebaseUser.email || null);
        setHasToken(Boolean(getGmailAccessToken()));
      },
      () => {
        setHasToken(false);
        setGmailEmail(null);
      }
    );
    return unsubscribe;
  }, []);

  async function handleConnectGoogle() {
    setConnecting(true);
    setAuthNotice(null);
    try {
      const result = await signInWithGoogleForGmail();
      setGmailEmail(result.user.email || null);
      setHasToken(true);
      if (result.user.email && !contactEmail) {
        onEmailPrefill(result.user.email);
      }
      onNotify(
        pick(
          "Gmail connected. You can now send your feedback straight to our inbox.",
          "Gmail कनेक्ट हो गया है। अब आप अपनी प्रतिक्रिया सीधे हमारे इनबॉक्स में भेज सकते हैं।",
          "Gmail সংযুক্ত হয়েছে। এখন আপনি সরাসরি আমাদের ইনবক্সে আপনার মতামত পাঠাতে পারবেন।"
        ),
        "success"
      );
    } catch {
      setAuthNotice(
        pick(
          "Google sign-in was cancelled or blocked. Please allow pop-ups and try again.",
          "Google साइन-इन रद्द या ब्लॉक हो गया। कृपया पॉप-अप की अनुमति दें और पुनः प्रयास करें।",
          "Google সাইন-ইন বাতিল বা ব্লক করা হয়েছে। অনুগ্রহ করে পপ-আপের অনুমতি দিয়ে আবার চেষ্টা করুন।"
        )
      );
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    try {
      await disconnectGmail();
    } finally {
      setHasToken(false);
      setGmailEmail(null);
      setConfirmOpen(false);
    }
  }

  function handleOpenConfirm() {
    if (subject.trim().length < 3 || description.trim().length < 10) {
      onNotify(
        pick(
          "Please enter a subject (at least 3 characters) and details (at least 10 characters) first.",
          "कृपया पहले विषय (कम से कम 3 अक्षर) और विवरण (कम से कम 10 अक्षर) लिखें।",
          "অনুগ্রহ করে প্রথমে বিষয় (কমপক্ষে ৩টি অক্ষর) এবং বিস্তারিত (কমপক্ষে ১০টি অক্ষর) লিখুন।"
        ),
        "error"
      );
      return;
    }
    if (!getGmailAccessToken()) {
      setHasToken(false);
      setAuthNotice(
        pick(
          "Please reconnect your Google account to send via Gmail.",
          "Gmail से भेजने के लिए कृपया अपना Google खाता पुनः कनेक्ट करें।",
          "Gmail দিয়ে পাঠাতে অনুগ্রহ করে আপনার Google অ্যাকাউন্ট পুনরায় সংযুক্ত করুন।"
        )
      );
      return;
    }
    setAuthNotice(null);
    setConfirmOpen(true);
  }

  async function handleConfirmSend() {
    const token = getGmailAccessToken();
    if (!token) {
      setHasToken(false);
      setConfirmOpen(false);
      setAuthNotice(
        pick(
          "Your Gmail connection expired. Please sign in with Google again.",
          "आपका Gmail कनेक्शन समाप्त हो गया है। कृपया फिर से Google से साइन इन करें।",
          "আপনার Gmail সংযোগের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার Google দিয়ে সাইন ইন করুন।"
        )
      );
      return;
    }

    setSending(true);
    try {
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
          contact_email: (contactEmail || gmailEmail || "").trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "GMAIL_AUTH_REQUIRED" || res.status === 401 || res.status === 403) {
          clearGmailAccessToken();
          setHasToken(false);
          setAuthNotice(
            pick(
              "Your Gmail permission expired. Please sign in with Google again.",
              "आपकी Gmail अनुमति समाप्त हो गई है। कृपया फिर से Google से साइन इन करें।",
              "আপনার Gmail অনুমতি শেষ হয়েছে। অনুগ্রহ করে আবার Google দিয়ে সাইন ইন করুন।"
            )
          );
        }
        onNotify(
          data.error
            ? localizeApiMessage(data.error, language as "en" | "hi" | "bn")
            : pick(
                "Unable to send via Gmail.",
                "Gmail से भेजा नहीं जा सका।",
                "Gmail দিয়ে পাঠানো যায়নি।"
              ),
          "error"
        );
        setConfirmOpen(false);
        return;
      }

      setConfirmOpen(false);
      onSent(data.ticket as FeedbackTicket);
      onNotify(
        pick(
          `Feedback sent directly to ${FEEDBACK_INBOX_EMAIL} via Gmail.`,
          `प्रतिक्रिया Gmail के माध्यम से सीधे ${FEEDBACK_INBOX_EMAIL} पर भेजी गई।`,
          `মতামত Gmail এর মাধ্যমে সরাসরি ${FEEDBACK_INBOX_EMAIL} এ পাঠানো হয়েছে।`
        ),
        "success"
      );
    } catch {
      onNotify(
        pick(
          "Network error while sending via Gmail. Please try again.",
          "Gmail से भेजते समय नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें।",
          "Gmail দিয়ে পাঠানোর সময় নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
        ),
        "error"
      );
    } finally {
      setSending(false);
    }
  }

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

  return (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-700/70 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
          <Mail className="h-4 w-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#0F2744] dark:text-slate-100">
              {pick(
                "Or send directly via your Gmail",
                "या सीधे अपने Gmail से भेजें",
                "অথবা সরাসরি আপনার Gmail থেকে পাঠান"
              )}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {pick(
                `Delivers straight to ${FEEDBACK_INBOX_EMAIL} with your permission.`,
                `आपकी अनुमति से सीधे ${FEEDBACK_INBOX_EMAIL} पर भेजा जाता है।`,
                `আপনার অনুমতিতে সরাসরি ${FEEDBACK_INBOX_EMAIL} এ পাঠানো হয়।`
              )}
            </p>
          </div>
        </div>

        {!hasToken ? (
          <button
            type="button"
            onClick={handleConnectGoogle}
            disabled={connecting || disabled}
            className="inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60 cursor-pointer shrink-0 transition-colors"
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
              {connecting
                ? pick("Connecting...", "कनेक्ट हो रहा है...", "সংযোগ হচ্ছে...")
                : pick(
                    "Sign in with Google",
                    "Google से साइन इन करें",
                    "Google দিয়ে সাইন ইন করুন"
                  )}
            </span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenConfirm}
              disabled={sending || disabled}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {pick("Send via Gmail", "Gmail से भेजें", "Gmail দিয়ে পাঠান")}
            </button>
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-600 px-2.5 py-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              title={pick("Disconnect Gmail", "Gmail डिस्कनेक्ट करें", "Gmail সংযোগ বিচ্ছিন্ন করুন")}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {pick("Disconnect", "डिस्कनेक्ट", "বিচ্ছিন্ন")}
              </span>
            </button>
          </div>
        )}
      </div>

      {hasToken && gmailEmail && (
        <p className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>
            {pick(
              `Connected as ${gmailEmail}`,
              `${gmailEmail} के रूप में कनेक्टेड`,
              `${gmailEmail} হিসেবে সংযুক্ত`
            )}
          </span>
        </p>
      )}

      {authNotice && (
        <p className="text-xs text-amber-700 dark:text-amber-300">{authNotice}</p>
      )}

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gmail-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1D33] p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="gmail-confirm-title"
                  className="text-base font-bold text-[#0F2744] dark:text-white"
                >
                  {pick(
                    "Confirm sending via Gmail",
                    "Gmail से भेजने की पुष्टि करें",
                    "Gmail দিয়ে পাঠানোর বিষয়টি নিশ্চিত করুন"
                  )}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {pick(
                    "This will send an email from your Google account to the GovtConnect review inbox.",
                    "यह आपके Google खाते से GovtConnect समीक्षा इनबॉक्स में एक ईमेल भेजेगा।",
                    "এটি আপনার Google অ্যাকাউন্ট থেকে GovtConnect পর্যালোচনা ইনবক্সে একটি ইমেইল পাঠাবে।"
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !sending && setConfirmOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={pick("Close", "बंद करें", "বন্ধ করুন")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs space-y-1.5 text-slate-700 dark:text-slate-200">
              <p>
                <span className="font-semibold text-[#0F2744] dark:text-slate-100">
                  {pick("From:", "प्रेषक:", "প্রেরক:")}
                </span>{" "}
                {gmailEmail || pick("Your Google account", "आपका Google खाता", "আপনার Google অ্যাকাউন্ট")}
              </p>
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

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={sending}
                className="rounded-lg border border-slate-300 dark:border-slate-600 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
              >
                {pick("Cancel", "रद्द करें", "বাতিল")}
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {sending
                  ? pick("Sending...", "भेजा जा रहा है...", "পাঠানো হচ্ছে...")
                  : pick("Confirm & Send", "पुष्टि करें और भेजें", "নিশ্চিত করুন ও পাঠান")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
