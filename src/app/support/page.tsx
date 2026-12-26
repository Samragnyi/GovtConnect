"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, LifeBuoy, Send } from "lucide-react";
import type { FeedbackTicket, Scheme } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { GmailFeedbackControls } from "@/components/GmailFeedbackControls";
import { localizeApiMessage, localizeScheme } from "@/lib/locales/helpers";

const HI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

function localizeDigits(input: string | number, language: string): string {
  const s = String(input);
  if (language === "hi") return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)]);
  if (language === "bn") return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  return s;
}

export default function SupportPage() {
  const { user, language, notify } = useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [tickets, setTickets] = useState<FeedbackTicket[]>([]);
  const [ticketType, setTicketType] =
    useState<FeedbackTicket["ticket_type"]>("scheme_correction");
  const [schemeId, setSchemeId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

    if (user) {
      fetch("/api/feedback", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { tickets: FeedbackTicket[] }) => {
          setTickets(d.tickets || []);
          setContactEmail(user.email || "");
        })
        .catch(() => {});
    }
  }, [user]);

  function localizeTicketStatus(status: string): string {
    const key = status.toLowerCase();
    if (key === "open") return pick("Open", "खुला", "খোলা");
    if (key === "in_review" || key === "reviewing") {
      return pick("In Review", "समीक्षाधीन", "পর্যালোচনাধীন");
    }
    if (key === "resolved") return pick("Resolved", "समाधान हुआ", "সমাধান হয়েছে");
    if (key === "closed") return pick("Closed", "बंद", "বন্ধ");
    return status;
  }

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_type: ticketType,
          scheme_id: schemeId || null,
          subject,
          description,
          contact_email: contactEmail || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(
          data.error
            ? localizeApiMessage(data.error, language)
            : pick(
                "Unable to submit report.",
                "रिपोर्ट सबमिट नहीं हो सकी।",
                "রিপোর্ট জমা দেওয়া যায়নি।"
              ),
          "error"
        );
        return;
      }
      setSubject("");
      setDescription("");
      notify(
        data.emailDelivered
          ? pick(
              "Feedback submitted and sent directly to our review inbox.",
              "प्रतिक्रिया सबमिट हो गई है और सीधे हमारे समीक्षा इनबॉक्स में भेज दी गई है।",
              "মতামত জমা দেওয়া হয়েছে এবং সরাসরি আমাদের পর্যালোচনা ইনবক্সে পাঠানো হয়েছে।"
            )
          : pick(
              "Report submitted to the GovtConnect verification queue.",
              "रिपोर्ट GovtConnect सत्यापन कतार में सबमिट हो गई है।",
              "রিপোর্টটি GovtConnect যাচাইকরণ তালিকায় জমা দেওয়া হয়েছে।"
            ),
        "success"
      );
      if (user) {
        const tRes = await fetch("/api/feedback", { cache: "no-store" });
        if (tRes.ok) {
          const tData = (await tRes.json()) as { tickets: FeedbackTicket[] };
          setTickets(tData.tickets || []);
        }
      }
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? pick("Submitting...", "सबमिट हो रहा है...", "জমা দেওয়া হচ্ছে...")
              : pick("Submit Report", "रिपोर्ट सबमिट करें", "রিপোর্ট জমা দিন")}
          </button>

          <GmailFeedbackControls
            language={language}
            ticketType={ticketType}
            schemeId={schemeId}
            subject={subject}
            description={description}
            contactEmail={contactEmail}
            disabled={submitting}
            onEmailPrefill={(email) => setContactEmail(email)}
            onSent={(ticket) => {
              setSubject("");
              setDescription("");
              if (user) {
                setTickets((prev) => [ticket, ...prev]);
              }
            }}
            onNotify={notify}
          />
        </form>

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

          {user && tickets.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-[#0F2744]">
                {pick(
                  `Your Submitted Tickets (${tickets.length})`,
                  `आपके सबमिट किए गए टिकट (${localizeDigits(tickets.length, language)})`,
                  `আপনার জমা দেওয়া টিকিট (${localizeDigits(tickets.length, language)})`
                )}
              </h3>
              <div className="space-y-2">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F2744]">
                        {t.subject}
                      </span>
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-800 whitespace-nowrap">
                        {localizeTicketStatus(t.status)}
                      </span>
                    </div>
                    {t.resolution_note && (
                      <p className="mt-1 text-emerald-800">
                        {pick("Resolution:", "समाधान:", "সমাধান:")}{" "}
                        {t.resolution_note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
