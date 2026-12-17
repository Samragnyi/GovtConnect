"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";
import type { Scheme } from "@/lib/types";
import type { SchemeSupplementalDetails } from "@/lib/scheme-details";
import { useApp } from "@/components/AppProvider";
import { localizeOption } from "@/lib/locales/helpers";

interface SchemeQaItem {
  id: string;
  question: string;
  answer: string;
}

interface SchemeQaSectionProps {
  scheme: Scheme;
  details: SchemeSupplementalDetails;
  stateLabel: string;
}

export function SchemeQaSection({
  scheme,
  details,
  stateLabel,
}: SchemeQaSectionProps) {
  const { language } = useApp();
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const qaItems = useMemo<SchemeQaItem[]>(() => {
    const t = (en: string, hi: string, bn: string) =>
      language === "hi" ? hi : language === "bn" ? bn : en;

    const curated: SchemeQaItem[] = details.faqs
      .filter((f) => f.question.trim() && f.answer.trim())
      .map((f, idx) => ({
        id: `curated-${idx}`,
        question: f.question.trim(),
        answer: f.answer.trim(),
      }));

    const curatedText = curated.map((c) => c.question.toLowerCase()).join(" | ");
    const hasTopic = (pattern: RegExp) => pattern.test(curatedText);

    const generated: SchemeQaItem[] = [];

    // 1. Eligibility summary
    if (
      !hasTopic(
        /who is eligible|eligibility|age limit|minimum qualification|कौन पात्र|पात्रता|आयु सीमा|কারা যোগ্য|যোগ্যতা|বয়সসীমা/i
      )
    ) {
      const parts: string[] = [];
      parts.push(
        t(
          `Coverage: ${stateLabel}.`,
          `कवरेज: ${stateLabel}।`,
          `আওতা: ${stateLabel}।`
        )
      );
      if (scheme.min_age !== null || scheme.max_age !== null) {
        const ageText =
          scheme.min_age !== null && scheme.max_age !== null
            ? `${scheme.min_age}–${scheme.max_age}`
            : scheme.min_age !== null
            ? `${scheme.min_age}+`
            : t(
                `up to ${scheme.max_age}`,
                `${scheme.max_age} तक`,
                `${scheme.max_age} পর্যন্ত`
              );
        parts.push(
          t(
            `Age: ${ageText} years.`,
            `आयु: ${ageText} वर्ष।`,
            `বয়স: ${ageText} বছর।`
          )
        );
      }
      if (scheme.gender_requirement && scheme.gender_requirement !== "Any") {
        const gLabel = localizeOption("gender", scheme.gender_requirement, language);
        parts.push(
          t(
            `Gender: ${gLabel}.`,
            `लिंग: ${gLabel}।`,
            `লিঙ্গ: ${gLabel}।`
          )
        );
      }
      if (scheme.occupation_requirement) {
        parts.push(
          t(
            `Occupation: ${scheme.occupation_requirement}.`,
            `व्यवसाय / वर्ग: ${scheme.occupation_requirement}।`,
            `পেশা / শ্রেণি: ${scheme.occupation_requirement}।`
          )
        );
      }
      if (scheme.education_requirement) {
        parts.push(
          t(
            `Education: ${scheme.education_requirement}.`,
            `शिक्षा: ${scheme.education_requirement}।`,
            `শিক্ষাগত যোগ্যতা: ${scheme.education_requirement}।`
          )
        );
      }
      if (scheme.income_requirement_text) {
        parts.push(
          t(
            `Income: ${scheme.income_requirement_text}.`,
            `आय मानदंड: ${scheme.income_requirement_text}।`,
            `আয়ের শর্ত: ${scheme.income_requirement_text}।`
          )
        );
      }
      generated.push({
        id: "eligibility",
        question: t(
          `Who is eligible for ${scheme.name}?`,
          `${scheme.name} के लिए कौन पात्र है?`,
          `${scheme.name}-এর জন্য কারা যোগ্য?`
        ),
        answer: parts.join(" "),
      });
    }

    const endPunct = language === "en" ? "." : "।";
    const ensurePunct = (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return "";
      return /[.।!?]$/.test(trimmed) ? trimmed : `${trimmed}${endPunct}`;
    };

    // 2. Benefits / financial assistance
    if (
      !hasTopic(
        /how much|financial assistance|what benefit|कितनी|क्या लाभ|কত টাকা|কী সুবিধা|আর্থিক সহায়তা/i
      )
    ) {
      const benefitParts: string[] = [];
      if (scheme.financial_assistance) {
        benefitParts.push(ensurePunct(scheme.financial_assistance));
      }
      if (
        details.benefitFrequency?.summary &&
        !scheme.financial_assistance
          .toLowerCase()
          .includes(details.benefitFrequency.summary.slice(0, 24).toLowerCase())
      ) {
        benefitParts.push(ensurePunct(details.benefitFrequency.summary));
      }
      const extraBenefits = scheme.benefits.slice(0, 2).join("; ");
      if (extraBenefits) {
        benefitParts.push(
          t(
            `Key benefits: ${extraBenefits}.`,
            `प्रमुख लाभ: ${extraBenefits}।`,
            `মূল সুবিধাসমূহ: ${extraBenefits}।`
          )
        );
      }
      if (benefitParts.length > 0) {
        generated.push({
          id: "benefits",
          question: t(
            `What financial assistance or benefits does ${scheme.name} offer?`,
            `${scheme.name} के तहत क्या लाभ या वित्तीय सहायता मिलती है?`,
            `${scheme.name}-এ কী কী সুবিধা বা আর্থিক সহায়তা পাওয়া যায়?`
          ),
          answer: benefitParts.join(" "),
        });
      }
    }

    // 3. Required documents
    if (
      scheme.required_documents.length > 0 &&
      !hasTopic(/document|paperwork|दस्तावेज|दस्तावेज़|कागज़|নথি|কাগজপত্র|দস্তাবেজ/i)
    ) {
      const mandatoryDocs = scheme.required_documents
        .filter((d) => d.mandatory)
        .map((d) => d.name);
      const optionalDocs = scheme.required_documents
        .filter((d) => !d.mandatory)
        .map((d) => d.name);
      const docParts: string[] = [];
      if (mandatoryDocs.length > 0) {
        docParts.push(
          t(
            `Mandatory documents include: ${mandatoryDocs.join(", ")}.`,
            `आवश्यक दस्तावेजों में शामिल हैं: ${mandatoryDocs.join(", ")}।`,
            `আবশ্যিক নথির মধ্যে রয়েছে: ${mandatoryDocs.join(", ")}।`
          )
        );
      }
      if (optionalDocs.length > 0) {
        docParts.push(
          t(
            `Optional / conditional: ${optionalDocs.join(", ")}.`,
            `वैकल्पिक / शर्तानुसार: ${optionalDocs.join(", ")}।`,
            `ঐচ্ছিক / প্রযোজ্য ক্ষেত্রে: ${optionalDocs.join(", ")}।`
          )
        );
      }
      docParts.push(
        t(
          "Always verify the latest document checklist on the official portal before submitting.",
          "जमा करने से पहले आधिकारिक पोर्टल पर नवीनतम दस्तावेज़ सूची अवश्य जांच लें।",
          "আবেদন জমা দেওয়ার আগে সরকারি পোর্টালে সর্বশেষ নথির তালিকা যাচাই করে নিন।"
        )
      );
      generated.push({
        id: "documents",
        question: t(
          `What documents are required to apply for ${scheme.name}?`,
          `${scheme.name} के लिए आवेदन करने हेतु कौन से दस्तावेज़ चाहिए?`,
          `${scheme.name}-এ আবেদন করার জন্য কী কী নথি প্রয়োজন?`
        ),
        answer: docParts.join(" "),
      });
    }

    // 4. How & where to apply
    if (
      !hasTopic(
        /how (do i|to|can i) apply|where (do i|to|can i|should i) (apply|check)|कैसे आवेदन|कहां जांच|কীভাবে আবেদন|কোথায় আবেদন|কোথায় যাচাই/i
      )
    ) {
      const stepsText = scheme.application_steps
        .map((step, i) => `${i + 1}) ${step.trim().replace(/[.।]+$/, "")}${endPunct}`)
        .join(" ");
      const sourceNote = scheme.official_url
        ? t(
            `Always apply only through the official source (${scheme.official_source}) linked on this page or an authorized local facilitation centre.`,
            `हमेशा केवल इस पृष्ठ पर जुड़े आधिकारिक स्रोत (${scheme.official_source}) या अधिकृत स्थानीय सहायता केंद्र के माध्यम से ही आवेदन करें।`,
            `সর্বদা এই পৃষ্ঠায় যুক্ত সরকারি উৎস (${scheme.official_source}) অথবা অনুমোদিত স্থানীয় সহায়তা কেন্দ্রের মাধ্যমেই আবেদন করুন।`
          )
        : t(
            `Confirm the active application channel directly with ${scheme.official_source} or your nearest BDO, Municipality, CSC, or BSK desk.`,
            `सक्रिय आवेदन माध्यम की पुष्टि सीधे ${scheme.official_source} या अपने नजदीकी BDO, नगर पालिका, CSC या BSK केंद्र से करें।`,
            `সক্রিয় আবেদন মাধ্যম সরাসরি ${scheme.official_source} অথবা আপনার নিকটবর্তী বিডিও, পৌরসভা, CSC বা BSK কেন্দ্র থেকে নিশ্চিত করুন।`
          );
      generated.push({
        id: "how-to-apply",
        question: t(
          `How and where can I apply for ${scheme.name}?`,
          `मैं ${scheme.name} के लिए कैसे और कहां आवेदन कर सकता/सकती हूँ?`,
          `${scheme.name}-এর জন্য কীভাবে এবং কোথায় আবেদন করব?`
        ),
        answer: stepsText ? `${stepsText} ${sourceNote}` : sourceNote,
      });
    }

    // 5. Deadlines & renewal
    if (
      !hasTopic(
        /deadline|last date|renewal|renew|when to apply|अंतिम तिथि|नवीनीकरण|কবে আবেদন|শেষ তারিখ|নবীকরণ/i
      )
    ) {
      const dateParts: string[] = [];
      if (scheme.opening_date) {
        dateParts.push(
          t(
            `Application window: ${scheme.opening_date}.`,
            `आवेदन अवधि: ${scheme.opening_date}।`,
            `আবেদনের সময়কাল: ${scheme.opening_date}।`
          )
        );
      }
      if (scheme.deadline) {
        dateParts.push(
          t(
            `Deadline: ${scheme.deadline}.`,
            `अंतिम तिथि: ${scheme.deadline}।`,
            `শেষ তারিখ: ${scheme.deadline}।`
          )
        );
      }
      if (details.renewalDeadline) {
        dateParts.push(ensurePunct(details.renewalDeadline));
      }
      if (dateParts.length > 0) {
        generated.push({
          id: "deadlines",
          question: t(
            `What is the application deadline or renewal schedule?`,
            `आवेदन की अंतिम तिथि या नवीनीकरण नियम क्या हैं?`,
            `আবেদনের শেষ তারিখ বা নবীকরণের নিয়ম কী?`
          ),
          answer: dateParts.join(" "),
        });
      }
    }

    // 6. Common rejection reasons
    if (
      details.commonRejectionReasons.length > 0 &&
      !hasTopic(/reject|delay|अस्वीकार|खारिज|বাতিল/i)
    ) {
      generated.push({
        id: "rejections",
        question: t(
          `What are the most common reasons applications get rejected or delayed?`,
          `आवेदन अस्वीकार होने या देरी होने के मुख्य कारण क्या हैं?`,
          `আবেদন বাতিল বা বিলম্বিত হওয়ার সাধারণ কারণগুলি কী কী?`
        ),
        answer: details.commonRejectionReasons.map(ensurePunct).join(" "),
      });
    }

    const combined = [...curated, ...generated];
    return combined.slice(0, Math.max(curated.length, 6));
  }, [scheme, details, stateLabel, language]);

  if (qaItems.length === 0) return null;

  const allExpanded = openIndices.length === qaItems.length;

  function toggleItem(index: number) {
    setOpenIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  }

  function toggleAll() {
    setOpenIndices(allExpanded ? [] : qaItems.map((_, idx) => idx));
  }

  return (
    <section
      id="scheme-qa"
      aria-labelledby="scheme-qa-heading"
      className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left summary column */}
        <div className="lg:col-span-4 space-y-3.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {pick(
                "Frequently Asked Questions",
                "अक्सर पूछे जाने वाले प्रश्न",
                "প্রায়শই জিজ্ঞাসিত প্রশ্নাবলি"
              )}
            </span>
          </div>

          <h2
            id="scheme-qa-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F2744] leading-snug text-balance"
          >
            {pick(
              `Q & A about ${scheme.name}`,
              `${scheme.name} से जुड़े प्रश्न एवं उत्तर`,
              `${scheme.name} সম্পর্কে প্রশ্ন ও উত্তর`
            )}
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {pick(
              "Quick answers covering eligibility, benefits, required documents, application steps, and common pitfalls for this scheme. Confirm final circulars on the official department portal before applying.",
              "इस योजना की पात्रता, लाभ, आवश्यक दस्तावेज़, आवेदन प्रक्रिया और सामान्य सावधानियों से जुड़े त्वरित उत्तर। आवेदन से पहले आधिकारिक विभागीय पोर्टल पर अंतिम परिपत्र अवश्य सत्यापित करें।",
              "এই প্রকল্পের যোগ্যতা, সুবিধা, প্রয়োজনীয় নথি, আবেদন পদ্ধতি এবং সাধারণ সতর্কতা নিয়ে সংক্ষিপ্ত প্রশ্নোত্তর। আবেদনের আগে সংশ্লিষ্ট সরকারি দপ্তরের পোর্টালে সর্বশেষ বিজ্ঞপ্তি যাচাই করে নিন।"
            )}
          </p>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              href={`/eligibility?category=${encodeURIComponent(scheme.category)}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
            >
              <span>
                {pick("Check Eligibility", "पात्रता जांचें", "যোগ্যতা যাচাই করুন")}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/assistant"
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {pick("Ask GovtConnect Assistant", "सहायक से पूछें", "সহায়ককে জিজ্ঞাসা করুন")}
            </Link>
          </div>
        </div>

        {/* Right interactive accordion column */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-slate-500 tabular-nums">
              {pick(
                `${qaItems.length} Questions & Answers`,
                `${qaItems.length} प्रश्न एवं उत्तर`,
                `${qaItems.length}টি প্রশ্ন ও উত্তর`
              )}
            </p>
            <button
              type="button"
              onClick={toggleAll}
              className="min-h-[36px] px-2 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
            >
              {allExpanded
                ? pick("Collapse all", "सभी बंद करें", "সব বন্ধ করুন")
                : pick("Expand all", "सभी खोलें", "সবগুলো খুলুন")}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] divide-y divide-slate-200">
            {qaItems.map((item, idx) => {
              const isOpen = openIndices.includes(idx);
              const triggerId = `scheme-qa-trigger-${item.id}`;
              const panelId = `scheme-qa-panel-${item.id}`;

              return (
                <div key={item.id} className="px-4 sm:px-5">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(idx)}
                    className="w-full min-h-[50px] py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded-md"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#0F2744] leading-snug">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                        isOpen ? "rotate-180 text-[#1D4ED8]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="pb-4 pr-6 text-xs sm:text-sm text-slate-600 leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
