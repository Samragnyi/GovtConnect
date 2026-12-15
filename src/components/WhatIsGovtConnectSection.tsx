"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface QaItem {
  id: string;
  question: string;
  questionHi: string;
  questionBn: string;
  answer: string;
  answerHi: string;
  answerBn: string;
}

const GOVTCONNECT_QA_ITEMS: QaItem[] = [
  {
    id: "official-vs-independent",
    question:
      "Is GovtConnect an official government portal, or can I apply directly here?",
    questionHi:
      "क्या GovtConnect एक आधिकारिक सरकारी पोर्टल है, या मैं सीधे यहीं से आवेदन कर सकता/सकती हूँ?",
    questionBn:
      "GovtConnect কি একটি সরকারি পোর্টাল, নাকি এখান থেকেই সরাসরি আবেদন করা যায়?",
    answer:
      "GovtConnect is an independent public-interest citizen guidance platform, not a government department portal. We organize verified Central and State scheme rules, eligibility criteria, and document checklists in one place, and then direct you straight to official .gov.in or .nic.in portals—or authorized local service centers—to submit your actual application safely.",
    answerHi:
      "GovtConnect एक स्वतंत्र जनहित नागरिक मार्गदर्शन मंच है, न कि कोई सरकारी विभाग पोर्टल। हम केंद्र और राज्य की सत्यापित योजनाओं के नियम, पात्रता मानदंड और दस्तावेज़ सूची एक स्थान पर प्रस्तुत करते हैं, और फिर सुरक्षित आवेदन के लिए आपको सीधे आधिकारिक .gov.in या .nic.in पोर्टल (या अधिकृत स्थानीय सेवा केंद्र) तक ले जाते हैं।",
    answerBn:
      "GovtConnect একটি স্বাধীন জনস্বার্থ-ভিত্তিক নাগরিক সহায়ক প্ল্যাটফর্ম, কোনো সরকারি দপ্তরের পোর্টাল নয়। আমরা কেন্দ্র ও রাজ্যের যাচাইকৃত প্রকল্পের নিয়মাবলি, যোগ্যতার শর্ত ও নথির তালিকা এক জায়গায় গুছিয়ে দিই এবং নিরাপদ আবেদনের জন্য আপনাকে সরাসরি সরকারি .gov.in বা .nic.in পোর্টাল অথবা অনুমোদিত স্থানীয় সেবা কেন্দ্রে পৌঁছে দিই।",
  },
  {
    id: "fees-and-middlemen",
    question: "Does GovtConnect charge any fee or involve agents or middlemen?",
    questionHi:
      "क्या GovtConnect कोई शुल्क लेता है या इसमें कोई एजेंट या बिचौलिया शामिल है?",
    questionBn:
      "GovtConnect ব্যবহারের জন্য কি কোনো ফি লাগে বা কোনো মধ্যস্থতাকারী যুক্ত আছে?",
    answer:
      "No. Browsing schemes, running the Eligibility Checker, viewing document checklists, and finding local facilitation centers on GovtConnect are 100% free. You should never pay unofficial intermediaries for public welfare information that government portals provide free of cost.",
    answerHi:
      "बिल्कुल नहीं। GovtConnect पर योजनाएं खोजना, पात्रता जांच (Eligibility Checker) करना, दस्तावेज़ सूची देखना और नजदीकी सेवा केंद्र ढूंढना पूरी तरह निःशुल्क है। सरकारी पोर्टलों पर मुफ्त उपलब्ध जानकारी के लिए किसी भी अनधिकृत एजेंट या बिचौलिये को पैसे न दें।",
    answerBn:
      "না। GovtConnect-এ প্রকল্প খোঁজা, যোগ্যতা যাচাই (Eligibility Checker), নথির তালিকা দেখা এবং কাছাকাছি সেবা কেন্দ্র খুঁজে পাওয়া সম্পূর্ণ বিনামূল্যে। সরকারি পোর্টালে বিনামূল্যে পাওয়া তথ্যের জন্য কখনোই কোনো অননুমোদিত এজেন্ট বা দালালকে টাকা দেবেন না।",
  },
  {
    id: "privacy-and-ids",
    question:
      "Do I need to enter my Aadhaar, PAN, or bank details to discover schemes?",
    questionHi:
      "क्या योजनाएं खोजने के लिए मुझे अपना आधार, पैन या बैंक विवरण देना होगा?",
    questionBn:
      "প্রকল্প খুঁজতে কি আমার আধার, প্যান বা ব্যাংকের তথ্য দিতে হবে?",
    answer:
      "No. You can search schemes, run eligibility checks, and inspect document checklists without signing in or sharing sensitive identity numbers. GovtConnect never asks for or collects Aadhaar, PAN, or bank account credentials.",
    answerHi:
      "नहीं। आप बिना लॉगिन किए या संवेदनशील पहचान संख्या साझा किए योजनाएं खोज सकते हैं, पात्रता जांच सकते हैं और दस्तावेज़ सूची देख सकते हैं। GovtConnect कभी भी आधार, पैन या बैंक खाते का विवरण नहीं मांगता और न ही संग्रहीत करता है।",
    answerBn:
      "না। কোনো লগইন বা সংবেদনশীল পরিচয়পত্র নম্বর না দিয়েই আপনি প্রকল্প খুঁজতে, যোগ্যতা যাচাই করতে এবং নথির তালিকা দেখতে পারেন। GovtConnect কখনোই আধার, প্যান বা ব্যাংক অ্যাকাউন্টের তথ্য চায় না বা সংগ্রহ করে না।",
  },
  {
    id: "verification-and-sources",
    question:
      "How does GovtConnect keep scheme benefits, rules, and deadlines accurate?",
    questionHi:
      "GovtConnect योजनाओं के लाभ, नियम और अंतिम तिथियों की सटीकता कैसे बनाए रखता है?",
    questionBn:
      "GovtConnect কীভাবে প্রকল্পের সুবিধা, নিয়ম এবং শেষ তারিখের সঠিকতা বজায় রাখে?",
    answer:
      "Each scheme listing cites its administering ministry or state department, includes a direct link to the official notification or application portal, and displays its last reviewed date. Because government circulars and deadlines can update anytime, we encourage checking the linked official department link right before applying.",
    answerHi:
      "प्रत्येक योजना विवरण में संबंधित मंत्रालय या राज्य विभाग का नाम, आधिकारिक सूचना या पोर्टल का सीधा लिंक और अंतिम समीक्षा तिथि दिखाई जाती है। चूंकि सरकारी परिपत्र और अंतिम तिथियां समय-समय पर बदल सकती हैं, आवेदन करने से पहले दिए गए आधिकारिक लिंक पर नवीनतम सूचना अवश्य जांच लें।",
    answerBn:
      "প্রতিটি প্রকল্পের তথ্যে সংশ্লিষ্ট মন্ত্রক বা রাজ্য দপ্তরের নাম, সরকারি বিজ্ঞপ্তি বা পোর্টালের সরাসরি লিংক এবং সর্বশেষ পর্যালোচনার তারিখ উল্লেখ থাকে। সরকারি বিজ্ঞপ্তি ও সময়সীমা যেকোনো সময় পরিবর্তিত হতে পারে, তাই আবেদনের আগে যুক্ত সরকারি লিংকটি দেখে নেওয়ার পরামর্শ দেওয়া হয়।",
  },
  {
    id: "coverage-and-languages",
    question: "Which regions, citizen groups, and languages are covered?",
    questionHi:
      "इसमें कौन-कौन से राज्य, नागरिक वर्ग और भाषाएं शामिल हैं?",
    questionBn:
      "এখানে কোন কোন অঞ্চল, নাগরিক শ্রেণি এবং ভাষা অন্তর্ভুক্ত রয়েছে?",
    answer:
      "GovtConnect covers Central government schemes alongside State and Union Territory programs across India—organized for students, women and girls, senior citizens, farmers, youth job seekers, healthcare, persons with disabilities, housing, and small businesses. All core discovery tools are available in English, हिन्दी (Hindi), and বাংলা (Bengali).",
    answerHi:
      "GovtConnect में भारत के सभी राज्यों और केंद्र शासित प्रदेशों की योजनाओं के साथ-साथ केंद्रीय योजनाएं शामिल हैं—जो विद्यार्थियों, महिलाओं और बालिकाओं, वरिष्ठ नागरिकों, किसानों, युवाओं, स्वास्थ्य सहायता, दिव्यांगजन, आवास और छोटे व्यवसायों के लिए वर्गीकृत हैं। सभी प्रमुख उपकरण English, हिन्दी और বাংলা में उपलब्ध हैं।",
    answerBn:
      "GovtConnect-এ ভারতের সকল রাজ্য ও কেন্দ্রশাসিত অঞ্চলের প্রকল্পের পাশাপাশি কেন্দ্রীয় প্রকল্প অন্তর্ভুক্ত রয়েছে—যা শিক্ষার্থী, নারী ও কন্যাশিশু, প্রবীণ নাগরিক, কৃষক, যুব কর্মসংস্থান, স্বাস্থ্যসেবা, প্রতিবন্ধী সহায়তা, আবাসন এবং ক্ষুদ্র ব্যবসার জন্য সাজানো। প্ল্যাটফর্মটি English, हिन्दी এবং বাংলা ভাষায় ব্যবহারযোগ্য।",
  },
  {
    id: "offline-help",
    question:
      "What if I prefer applying in person or need help preparing paperwork?",
    questionHi:
      "यदि मैं ऑफ़लाइन आवेदन करना चाहूँ या कागज़ी कार्रवाई में मदद चाहूँ तो क्या करें?",
    questionBn:
      "আমি যদি সরাসরি অফিসে গিয়ে আবেদন করতে চাই বা কাগজপত্র গুছিয়ে নিতে সাহায্য চাই, তবে কী করব?",
    answer:
      "Alongside online .gov.in portal links, GovtConnect includes a Public Service Directory with Common Service Centres (CSCs), e-District offices, Bangla Sahayata Kendras (BSKs), and state Seva Kendras, plus a Document Assistant checklist so you know exactly which papers to carry before visiting.",
    answerHi:
      "ऑनलाइन .gov.in पोर्टल लिंक के साथ-साथ GovtConnect में जन सेवा केंद्र (CSC), ई-डिस्ट्रिक्ट कार्यालय, बांग्ला सहायता केंद्र (BSK) और राज्य सेवा केंद्रों की निर्देशिका भी है, और दस्तावेज़ सहायक (Document Assistant) की मदद से आप कार्यालय जाने से पहले सभी जरूरी कागज़ात तैयार कर सकते हैं।",
    answerBn:
      "অনলাইন .gov.in পোর্টালের লিংকের পাশাপাশি GovtConnect-এ কমন সার্ভিস সেন্টার (CSC), ই-ডিস্ট্রিক্ট অফিস, বাংলা সহায়তা কেন্দ্র (BSK) এবং রাজ্য সেবা কেন্দ্রের ডিরেক্টরি রয়েছে। এছাড়া ডকুমেন্ট অ্যাসিস্ট্যান্টের মাধ্যমে অফিসে যাওয়ার আগেই প্রয়োজনীয় নথির তালিকা প্রস্তুত করে নিতে পারবেন।",
  },
];

export function WhatIsGovtConnectSection() {
  const { language } = useApp();
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  const pick = (en: string, hiText: string, bnText: string) =>
    language === "hi" ? hiText : language === "bn" ? bnText : en;

  const allExpanded = openIndices.length === GOVTCONNECT_QA_ITEMS.length;

  function toggleItem(index: number) {
    setOpenIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  }

  function toggleAll() {
    if (allExpanded) {
      setOpenIndices([]);
    } else {
      setOpenIndices(GOVTCONNECT_QA_ITEMS.map((_, idx) => idx));
    }
  }

  return (
    <section
      id="what-is-govtconnect"
      aria-labelledby="what-is-govtconnect-heading"
      className="border-t border-slate-200 bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left overview column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>
                {pick(
                  "Citizen Guide & Common Questions",
                  "नागरिक मार्गदर्शिका एवं सामान्य प्रश्न",
                  "নাগরিক নির্দেশিকা ও সাধারণ প্রশ্নোত্তর"
                )}
              </span>
            </div>

            <h2
              id="what-is-govtconnect-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744] text-balance"
            >
              {pick(
                "What is GovtConnect?",
                "GovtConnect क्या है?",
                "GovtConnect কী?"
              )}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {pick(
                "GovtConnect is a free, independent citizen discovery platform built to make Central and State government welfare schemes easier to understand. Instead of searching dozens of scattered portals, you can check eligibility in plain language, review required documents, and open verified official government application links in one place.",
                "GovtConnect एक निःशुल्क, स्वतंत्र नागरिक जानकारी मंच है जिसे केंद्र और राज्य सरकार की कल्याणकारी योजनाओं को सरल बनाने के लिए बनाया गया है। बिखरे हुए दर्जनों पोर्टल खंगालने के बजाय, आप यहाँ सरल भाषा में पात्रता जांच सकते हैं, आवश्यक दस्तावेज़ देख सकते हैं और सीधे सत्यापित आधिकारिक सरकारी आवेदन लिंक खोल सकते हैं।",
                "GovtConnect একটি সম্পূর্ণ বিনামূল্যের স্বাধীন নাগরিক তথ্য প্ল্যাটফর্ম, যা কেন্দ্র ও রাজ্য সরকারের জনকল্যাণমূলক প্রকল্পগুলোকে সহজে বোঝার জন্য তৈরি করা হয়েছে। অসংখ্য ছড়িয়ে-ছিটিয়ে থাকা পোর্টাল খোঁজার বদলে, এখানেই সহজ ভাষায় যোগ্যতা যাচাই করতে, প্রয়োজনীয় নথির তালিকা দেখতে এবং সরাসরি যাচাইকৃত সরকারি আবেদন পোর্টালে পৌঁছাতে পারবেন।"
              )}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/eligibility"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
              >
                {pick(
                  "Check Eligibility",
                  "पात्रता जांचें",
                  "যোগ্যতা যাচাই করুন"
                )}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/schemes"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                {pick(
                  "Browse All Schemes",
                  "सभी योजनाएं देखें",
                  "সব প্রকল্প দেখুন"
                )}
              </Link>
            </div>
          </div>

          {/* Right interactive Q & A accordion column */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-semibold text-[#0F2744]">
                {pick(
                  "Questions & Answers",
                  "प्रश्न एवं उत्तर (Q & A)",
                  "প্রশ্ন ও উত্তর (Q & A)"
                )}
              </h3>
              <button
                type="button"
                onClick={toggleAll}
                className="min-h-[40px] px-2 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
              >
                {allExpanded
                  ? pick("Collapse all", "सभी बंद करें", "সব বন্ধ করুন")
                  : pick("Expand all", "सभी खोलें", "সবগুলো খুলুন")}
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F7FAFC] divide-y divide-slate-200">
              {GOVTCONNECT_QA_ITEMS.map((item, idx) => {
                const isOpen = openIndices.includes(idx);
                const panelId = `govtconnect-qa-panel-${item.id}`;
                const triggerId = `govtconnect-qa-trigger-${item.id}`;

                return (
                  <div key={item.id} className="px-5 sm:px-6">
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(idx)}
                      className="w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded-md"
                    >
                      <span className="text-sm sm:text-base font-semibold text-[#0F2744] leading-snug">
                        {pick(item.question, item.questionHi, item.questionBn)}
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
                        className="pb-4 pr-6 text-sm text-slate-600 leading-relaxed"
                      >
                        {pick(item.answer, item.answerHi, item.answerBn)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
