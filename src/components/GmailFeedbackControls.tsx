"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  Send,
  X,
} from "lucide-react";
import type { FeedbackTicket } from "@/lib/types";
import {
  clearGmailAccessToken,
  disconnectGmail,
  getAuthErrorCode,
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
  const [showOpenTabHint, setShowOpenTabHint] = useState(false);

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
      description.trim() || "Write your feedback here...",
    ].filter((line): line is string => line !== null);
    params.set("body", bodyLines.join("\n"));
    return `https://mail.google.com/mail/?${params.toString()}`;
  }, [contactEmail, description, schemeId, subject, ticketTypeLabel]);

  async function handleConnectGoogle() {
    setConnecting(true);
    setAuthNotice(null);
    setShowOpenTabHint(false);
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
    } catch (err) {
      const code = getAuthErrorCode(err);
      console.warn("[gmail-auth] Sign-in failed:", code);

      if (code === "auth/popup-blocked") {
        setShowOpenTabHint(true);
        setAuthNotice(
          pick(
            "Your browser blocked the Google sign-in window inside this preview. Open this page in a new tab or use Open in Gmail below.",
            "आपके ब्राउज़र ने इस प्रीव्यू में Google साइन-इन विंडो को ब्लॉक कर दिया है। इस पेज को नए टैब में खोलें या नीचे Gmail में खोलें का उपयोग करें।",
            "আপনার ব্রাউজার এই প্রিভিউতে Google সাইন-ইন উইন্ডো ব্লক করেছে। পৃষ্ঠাটি নতুন ট্যাবে খুলুন অথবা নিচের Gmail-এ খুলুন ব্যবহার করুন।"
          )
        );
      } else if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/user-cancelled"
      ) {
        setShowOpenTabHint(true);
        setAuthNotice(
          pick(
            "The Google sign-in window was closed before finishing. Try again, open this page in a new tab, or use Open in Gmail below.",
            "Google साइन-इन विंडो पूरा होने से पहले बंद हो गई। फिर से कोशिश करें, पेज को नए टैब में खोलें, या नीचे Gmail में खोलें का उपयोग करें।",
            "সম্পূর্ণ হওয়ার আগেই Google সাইন-ইন উইন্ডো বন্ধ হয়ে গেছে। আবার চেষ্টা করুন, পৃষ্ঠাটি নতুন ট্যাবে খুলুন, অথবা নিচের Gmail-এ খুলুন ব্যবহার করুন।"
          )
        );
      } else if (code === "auth/cancelled-popup-request") {
        setAuthNotice(
          pick(
            "Another sign-in window was already open. Please try clicking Sign in with Google again.",
            "एक और साइन-इन विंडो पहले से खुली थी। कृपया फिर से Google से साइन इन पर क्लिक करें।",
            "আরেকটি সাইন-ইন উইন্ডো আগে থেকেই খোলা ছিল। অনুগ্রহ করে আবার Google দিয়ে সাইন ইন ক্লিক করুন।"
          )
        );
      } else if (
        code === "auth/web-storage-unsupported" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        setShowOpenTabHint(true);
        setAuthNotice(
          pick(
            "This embedded view restricts Google sign-in. Open this page in a new tab or use Open in Gmail below.",
            "यह एम्बेडेड व्यू Google साइन-इन को प्रतिबंधित करता है। इस पेज को नए टैब में खोलें या नीचे Gmail में खोलें का उपयोग करें।",
            "এই এমবেডেড ভিউতে Google সাইন-ইন সীমাবদ্ধ। পৃষ্ঠাটি নতুন ট্যাবে খুলুন অথবা নিচের Gmail-এ খুলুন ব্যবহার করুন।"
          )
        );
      } else if (code === "auth/unauthorized-domain") {
        setShowOpenTabHint(true);
        setAuthNotice(
          pick(
            "This web address is not enabled for Google sign-in yet. You can still send right now using Open in Gmail below.",
            "यह वेब पता अभी Google साइन-इन के लिए सक्षम नहीं है। आप अभी भी नीचे Gmail में खोलें का उपयोग करके तुरंत भेज सकते हैं।",
            "এই ওয়েব ঠিকানাটি এখনো Google সাইন-ইনের জন্য সক্রিয় নয়। আপনি নিচের Gmail-এ খুলুন ব্যবহার করে এখনই পাঠাতে পারেন।"
          )
        );
      } else if (code === "auth/network-request-failed") {
        setAuthNotice(
          pick(
            "Network error while contacting Google. Please check your connection and try again.",
            "Google से संपर्क करते समय नेटवर्क त्रुटि हुई। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।",
            "Google এর সাথে সংযোগ করার সময় নেটওয়ার্ক ত্রুটি হয়েছে। আপনার সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।"
          )
        );
      } else if (code === "gmail/missing-access-token") {
        setAuthNotice(
          pick(
            "Google sign-in finished, but Gmail sending permission was not granted. Please try again and allow Gmail send access.",
            "Google साइन-इन पूरा हुआ, लेकिन Gmail भेजने की अनुमति नहीं मिली। कृपया फिर से प्रयास करें और अनुमति दें।",
            "Google সাইন-ইন সম্পন্ন হয়েছে, কিন্তু Gmail পাঠানোর অনুমতি পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করে অনুমতি দিন।"
          )
        );
      } else {
        setShowOpenTabHint(true);
        setAuthNotice(
          pick(
            `Google sign-in could not complete (${code}). Open this page in a new tab or use Open in Gmail below.`,
            `Google साइन-इन पूरा नहीं हो सका (${code})। इस पेज को नए टैब में खोलें या नीचे Gmail में खोलें का उपयोग करें।`,
            `Google সাইন-ইন সম্পূর্ণ করা যায়নি (${code})। পৃষ্ঠাটি নতুন ট্যাবে খুলুন অথবা নিচের Gmail-এ খুলুন ব্যবহার করুন।`
          )
        );
      }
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
        if (
          data.code === "GMAIL_AUTH_REQUIRED" ||
          res.status === 401 ||
          res.status === 403
        ) {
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
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={connecting || disabled}
              className="inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#DADCE0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1F1F1F] shadow-sm hover:bg-[#F8FAFC] disabled:opacity-60 cursor-pointer shrink-0 transition-colors"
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
          </div>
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
              title={pick(
                "Disconnect Gmail",
                "Gmail डिस्कनेक्ट करें",
                "Gmail সংযোগ বিচ্ছিন্ন করুন"
              )}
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
        <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
          {authNotice}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <a
          href={gmailComposeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-[11px] font-medium text-blue-700 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-slate-800/80 transition-colors"
        >
          <ExternalLink className="h-3 w-3 shrink-0" />
          {pick(
            "Open pre-filled email in Gmail",
            "Gmail में पहले से भरा ईमेल खोलें",
            "Gmail-এ আগে থেকে পূরণ করা ইমেইল খুলুন"
          )}
        </a>

        {showOpenTabHint && (
          <a
            href="/support?type=feedback"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/70 dark:border-amber-500/50 bg-transparent px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
          >
            <ExternalLink className="h-3 w-3 shrink-0" />
            {pick(
              "Open Support in new tab",
              "सहायता पेज नए टैब में खोलें",
              "নতুন ট্যাবে সাপোর্ট পেজ খুলুন"
            )}
          </a>
        )}
      </div>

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
                {gmailEmail ||
                  pick(
                    "Your Google account",
                    "आपका Google खाता",
                    "আপনার Google অ্যাকাউন্ট"
                  )}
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
