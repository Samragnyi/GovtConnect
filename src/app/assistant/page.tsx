"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ExternalLink,
  FileText,
  Globe,
  Info,
  MapPin,
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  Wallet,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import {
  AssistantFormattedText,
  isSafeHttpUrl,
} from "@/components/AssistantFormattedText";
import { VerificationBadge } from "@/components/VerificationBadge";
import {
  getSpeechLocale,
  LANGUAGE_OPTIONS,
  type SupportedLanguage,
} from "@/lib/i18n";
import {
  type BrowserSpeechRecognition,
  getPreferredVoiceName,
  getSortedBengaliVoices,
  getSortedEnglishVoices,
  getSpeechRecognitionCtor,
  isIndianBengaliVoice,
  isIndianEnglishVoice,
  isSpeechSynthesisSupported,
  loadBrowserVoices,
  setPreferredVoiceName,
  speakText,
  stopSpeechOutput,
} from "@/lib/voice";
import {
  type AssistantChatTurn,
  buildNumberedSpeechText,
  localizeAssistantTurn,
  toBengaliDigits,
  useAssistantConversation,
} from "@/lib/assistant-chat-store";

type AssistantTurn = AssistantChatTurn;

const CARD_LABELS: Record<
  SupportedLanguage,
  {
    eligibility: string;
    benefits: string;
    age: string;
    anyAge: string;
    gender: string;
    income: string;
    documents: string;
    seeDetailPage: string;
    viewDetails: string;
    officialPortal: string;
    reminderPrefix: string;
    centersHeading: string;
    schemesHeading: (count: number) => string;
  }
> = {
  en: {
    eligibility: "Eligibility Snapshot",
    benefits: "Key Benefits",
    age: "Age",
    anyAge: "Any",
    gender: "Gender",
    income: "Income",
    documents: "Key Documents",
    seeDetailPage: "Open scheme details for full checklist",
    viewDetails: "View Full Details",
    officialPortal: "Official Portal",
    reminderPrefix: "Important reminder:",
    centersHeading: "Citizen Facilitation Centres",
    schemesHeading: (count) =>
      count === 1 ? "1 Relevant Scheme" : `${count} Relevant Schemes`,
  },
  hi: {
    eligibility: "पात्रता सारांश",
    benefits: "प्रमुख लाभ",
    age: "आयु",
    anyAge: "कोई सीमा नहीं",
    gender: "लिंग",
    income: "आय सीमा",
    documents: "आवश्यक दस्तावेज",
    seeDetailPage: "पूरी सूची के लिए योजना विवरण देखें",
    viewDetails: "पूरा विवरण देखें",
    officialPortal: "आधिकारिक पोर्टल",
    reminderPrefix: "महत्वपूर्ण सूचना:",
    centersHeading: "नागरिक सहायता केंद्र",
    schemesHeading: (count) => `${count} संबंधित योजनाएं`,
  },
  bn: {
    eligibility: "যোগ্যতার সংক্ষিপ্ত বিবরণ",
    benefits: "প্রধান সুবিধা",
    age: "বয়স",
    anyAge: "কোনো সীমা নেই",
    gender: "লিঙ্গ",
    income: "আয়ের সীমা",
    documents: "প্রয়োজনীয় নথিপত্র",
    seeDetailPage: "সম্পূর্ণ তালিকার জন্য প্রকল্পের বিস্তারিত বিবরণ দেখুন",
    viewDetails: "বিস্তারিত দেখুন",
    officialPortal: "সরকারি পোর্টাল",
    reminderPrefix: "গুরুত্বপূর্ণ নির্দেশনা:",
    centersHeading: "নাগরিক সহায়তা কেন্দ্র",
    schemesHeading: (count) => `${toBengaliDigits(count)}টি প্রাসঙ্গিক প্রকল্প`,
  },
};

function formatAgeRange(
  minAge: number | null | undefined,
  maxAge: number | null | undefined,
  anyLabel: string,
  language: SupportedLanguage
): string {
  if (minAge == null && maxAge == null) return anyLabel;
  let range: string;
  if (minAge != null && maxAge != null) range = `${minAge}–${maxAge}`;
  else if (minAge != null) range = `${minAge}+`;
  else range = `≤ ${maxAge}`;
  return language === "bn" ? toBengaliDigits(range) : range;
}

export default function AssistantPage() {
  const { language, setLanguage, isClientHydrated, t, notify } = useApp();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [englishVoices, setEnglishVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [bengaliVoices, setBengaliVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [preferredEnVoice, setPreferredEnVoice] = useState("");
  const [preferredBnVoice, setPreferredBnVoice] = useState("");
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const turnRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const { turns, appendTurn } = useAssistantConversation();

  const micSupported = !isClientHydrated || getSpeechRecognitionCtor() !== null;
  const ttsSupported = isClientHydrated && isSpeechSynthesisSupported();
  const hasIndianVoiceInstalled = useMemo(
    () => englishVoices.some((v) => isIndianEnglishVoice(v)),
    [englishVoices]
  );
  const hasIndianBengaliInstalled = useMemo(
    () => bengaliVoices.some((v) => isIndianBengaliVoice(v)),
    [bengaliVoices]
  );

  useEffect(() => {
    if (!isClientHydrated || typeof window === "undefined") return;

    let cancelled = false;
    const refreshVoices = async () => {
      const list = await loadBrowserVoices(language);
      if (cancelled) return;
      setPreferredEnVoice(getPreferredVoiceName("en"));
      setPreferredBnVoice(getPreferredVoiceName("bn"));
      setEnglishVoices(getSortedEnglishVoices(list));
      setBengaliVoices(getSortedBengaliVoices(list));
      setVoicesLoaded(true);
    };
    void refreshVoices();

    if ("speechSynthesis" in window) {
      const handleVoicesChanged = () => {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0 && !cancelled) {
          setEnglishVoices(getSortedEnglishVoices(list));
          setBengaliVoices(getSortedBengaliVoices(list));
          setVoicesLoaded(true);
        }
      };
      window.speechSynthesis.addEventListener("voiceschanged", handleVoicesChanged);
      return () => {
        cancelled = true;
        window.speechSynthesis.removeEventListener(
          "voiceschanged",
          handleVoicesChanged
        );
      };
    }
    return () => {
      cancelled = true;
    };
  }, [isClientHydrated, language]);

  const displayedTurns = useMemo<AssistantTurn[]>(() => {
    const welcomeTurn: AssistantTurn = {
      id: "welcome",
      role: "assistant",
      text: t.assistant.welcomeMessage,
      speechSummary: t.assistant.welcomeMessage,
      language,
    };
    return turns.length === 0 ? [welcomeTurn] : [welcomeTurn, ...turns];
  }, [turns, t.assistant.welcomeMessage, language]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeechOutput();
    };
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || turns.length === 0) return;

    const latestTurn = turns[turns.length - 1];
    if (loading || latestTurn.role === "user") {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      return;
    }

    const latestEl = turnRefs.current[latestTurn.id];
    if (latestEl) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = latestEl.getBoundingClientRect();
      const nextTop = Math.max(
        0,
        container.scrollTop + (targetRect.top - containerRect.top) - 16
      );
      container.scrollTo({ top: nextTop, behavior: "smooth" });
    }
  }, [turns, loading]);

  function handleSpeakToggle(turn: AssistantTurn) {
    if (!ttsSupported) return;
    if (speakingTurnId === turn.id) {
      stopSpeechOutput();
      setSpeakingTurnId(null);
      return;
    }
    const content = buildNumberedSpeechText(turn, language);
    const started = speakText(
      content,
      language,
      () => setSpeakingTurnId(turn.id),
      () => setSpeakingTurnId((cur) => (cur === turn.id ? null : cur))
    );
    if (!started) {
      notify("Audio playback is not available in this browser.", "error");
    }
  }

  function startVoiceInput() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      notify(t.assistant.voiceUnsupported, "info");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    stopSpeechOutput();
    setSpeakingTurnId(null);

    const rec = new Ctor();
    rec.lang = getSpeechLocale(language);
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalTranscript = "";
    rec.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          combined += res[0].transcript + " ";
          if (res.isFinal) {
            finalTranscript += res[0].transcript + " ";
          }
        }
      }
      setInput(combined.trim());
    };

    rec.onerror = () => {
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      const ready = finalTranscript.trim();
      if (ready.length >= 2) {
        void askQuestion(ready);
      }
    };

    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  async function askQuestion(text: string) {
    const q = text.trim();
    if (!q || loading) return;

    const userTurn: AssistantTurn = {
      id: `user-${Date.now()}`,
      role: "user",
      text: q,
      language,
    };
    appendTurn(userTurn);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, language }),
      });
      const data = await res.json();
      const assistantTurn: AssistantTurn = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: data.reply || data.error || "Unable to reply right now.",
        reminder: data.reminder,
        speechSummary: data.speechSummary,
        language: data.language || language,
        safetyBlocked: data.safetyBlocked,
        sourceMode: data.sourceMode,
        matchedSchemes: data.matchedSchemes,
        matchedCenters: data.matchedCenters,
      };
      appendTurn(assistantTurn);

      if (autoSpeak && ttsSupported && !data.safetyBlocked) {
        speakText(
          buildNumberedSpeechText(assistantTurn, language),
          language,
          () => setSpeakingTurnId(assistantTurn.id),
          () =>
            setSpeakingTurnId((cur) => (cur === assistantTurn.id ? null : cur))
        );
      }
    } catch {
      appendTurn({
        id: `err-${Date.now()}`,
        role: "assistant",
        text: "Network error while contacting GovtConnect Assistant.",
        language,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
            <MessageSquareText
              className="h-7 w-7 text-[#1D4ED8] shrink-0"
              aria-hidden="true"
            />
            <span>{t.assistant.title}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            {t.assistant.subtitle}
          </p>
        </div>

        {/* Regional Voice Language & Auto-Speak Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744]">
            <Globe className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span className="sr-only">{t.assistant.responseLangLabel}</span>
            <select
              aria-label={t.assistant.responseLangLabel}
              value={language}
              onChange={(e) => {
                stopSpeechOutput();
                setSpeakingTurnId(null);
                setLanguage(e.target.value as SupportedLanguage);
              }}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
          </label>

          {ttsSupported && language === "en" && englishVoices.length > 0 && (
            <label className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] max-w-[240px]">
              <Volume2 className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
              <span className="sr-only">English Voice Accent</span>
              <select
                aria-label="English Voice Accent"
                value={preferredEnVoice}
                onChange={(e) => {
                  const next = e.target.value;
                  setPreferredEnVoice(next);
                  setPreferredVoiceName("en", next);
                  stopSpeechOutput();
                  setSpeakingTurnId(null);
                }}
                className="bg-transparent focus:outline-none cursor-pointer truncate max-w-[180px]"
              >
                <option value="">
                  {hasIndianVoiceInstalled
                    ? "Auto (Indian English)"
                    : "Auto (en-IN / Closest)"}
                </option>
                {englishVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {isIndianEnglishVoice(v) ? `🇮🇳 ${v.name}` : v.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {ttsSupported && language === "bn" && bengaliVoices.length > 0 && (
            <label className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] max-w-[240px]">
              <Volume2 className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
              <span className="sr-only">বাংলা কণ্ঠস্বর</span>
              <select
                aria-label="বাংলা কণ্ঠস্বর"
                value={preferredBnVoice}
                onChange={(e) => {
                  const next = e.target.value;
                  setPreferredBnVoice(next);
                  setPreferredVoiceName("bn", next);
                  stopSpeechOutput();
                  setSpeakingTurnId(null);
                }}
                className="bg-transparent focus:outline-none cursor-pointer truncate max-w-[180px]"
              >
                <option value="">
                  {hasIndianBengaliInstalled
                    ? "স্বয়ংক্রিয় (পশ্চিমবঙ্গ বাংলা)"
                    : "স্বয়ংক্রিয় (বাংলা)"}
                </option>
                {bengaliVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {isIndianBengaliVoice(v) ? `🇮🇳 ${v.name}` : v.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {ttsSupported && (
            <button
              type="button"
              onClick={() => {
                const next = !autoSpeak;
                setAutoSpeak(next);
                if (!next) {
                  stopSpeechOutput();
                  setSpeakingTurnId(null);
                }
              }}
              aria-pressed={autoSpeak}
              className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                autoSpeak
                  ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
              }`}
            >
              {autoSpeak ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{t.assistant.autoSpeakLabel}</span>
            </button>
          )}
        </div>
      </div>

      {ttsSupported && language === "en" && voicesLoaded && !hasIndianVoiceInstalled && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-[#0F2744] flex items-start gap-2">
          <Info className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            This browser does not have a built-in English (India) voice pack installed, so it is using the closest available English voice. For an authentic Indian English accent right away, open GovtConnect in Microsoft Edge (built-in Neerja/Prabhat India voice) or install English (India) speech in your device settings.
          </span>
        </div>
      )}

      {ttsSupported && language === "bn" && voicesLoaded && bengaliVoices.length === 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-[#0F2744] flex items-start gap-2">
          <Info className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            এই ব্রাউজারে এখনও আলাদা বাংলা কণ্ঠস্বর (bn-IN) প্যাক ইনস্টল নেই। স্পষ্ট ও স্বাভাবিক বাংলা উচ্চারণের জন্য Microsoft Edge ব্রাউজার ব্যবহার করুন (যেখানে তানিশা / ভাস্কর প্রাকৃতিক বাংলা কণ্ঠস্বর থাকে) অথবা আপনার ডিভাইসের সেটিংস থেকে Bengali (India) স্পিচ প্যাকটি চালু করুন।
          </span>
        </div>
      )}

      {/* Security & Privacy Guardrail Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
        <div>{t.assistant.privacyBanner}</div>
      </div>

      {!micSupported && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          {t.assistant.voiceUnsupported}
        </div>
      )}

      {/* Starter Prompts */}
      <div className="flex flex-wrap gap-2">
        {t.assistant.starterPrompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => askQuestion(p)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F2744] hover:bg-blue-50 text-left cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
            <span>{p}</span>
          </button>
        ))}
      </div>

      {/* Conversation Window */}
      <div className="rounded-2xl border border-blue-100 bg-white overflow-hidden flex flex-col">
        <div
          ref={scrollContainerRef}
          className="h-[540px] max-h-[70vh] overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F8FBFF]"
        >
          {displayedTurns.map((rawTurn) => {
            const turn = localizeAssistantTurn(rawTurn, language);
            const isSpeaking = speakingTurnId === turn.id;
            const labels = CARD_LABELS[language] || CARD_LABELS.en;
            const hasCenters = Boolean(
              turn.matchedCenters && turn.matchedCenters.length > 0
            );
            const hasSchemes = Boolean(
              turn.matchedSchemes && turn.matchedSchemes.length > 0
            );

            return (
              <div
                key={turn.id}
                ref={(el) => {
                  turnRefs.current[turn.id] = el;
                }}
                className={`rounded-2xl p-4 sm:p-5 text-sm leading-relaxed ${
                  turn.role === "user"
                    ? "ml-auto max-w-xl bg-[#1D4ED8] text-white shadow-sm"
                    : turn.safetyBlocked
                    ? "mr-auto max-w-2xl bg-red-50 border border-red-200 text-red-900"
                    : "mr-auto w-full max-w-4xl bg-white border border-slate-200 text-slate-800 shadow-xs"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <AssistantFormattedText
                      text={turn.text}
                      variant={turn.role === "user" ? "onDark" : "default"}
                    />
                  </div>

                  {turn.role === "assistant" && ttsSupported && (
                    <button
                      type="button"
                      onClick={() => handleSpeakToggle(turn)}
                      aria-label={
                        isSpeaking
                          ? t.assistant.stopSpeakingLabel
                          : t.assistant.readAloudLabel
                      }
                      className={`shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        isSpeaking
                          ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.assistant.stopSpeakingLabel}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.assistant.readAloudLabel}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Structured Citizen Facilitation Centres */}
                {hasCenters && turn.matchedCenters && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <Building2 className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>{labels.centersHeading}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {turn.matchedCenters.map((c, idx) => (
                        <div
                          key={`${c.name}-${idx}`}
                          className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-3.5 text-xs space-y-1.5"
                        >
                          <div className="font-bold text-[#0F2744] text-[13px]">
                            {c.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <MapPin className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                            <span>
                              {c.district}, {c.state} · {c.service_type}
                            </span>
                          </div>
                          <p className="text-slate-600 leading-snug">{c.address}</p>
                          {c.timings && (
                            <p className="text-[11px] font-medium text-slate-500">
                              {c.timings}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Arranged Structured Scheme Cards */}
                {hasSchemes && turn.matchedSchemes && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {labels.schemesHeading(turn.matchedSchemes.length)}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {turn.matchedSchemes.map((s, idx) => {
                        const safePortal = isSafeHttpUrl(s.official_url)
                          ? s.official_url
                          : null;
                        const ageText = formatAgeRange(
                          s.min_age,
                          s.max_age,
                          labels.anyAge,
                          language
                        );
                        const docs = s.required_documents_preview ?? [];

                        return (
                          <article
                            key={s.scheme_id}
                            className="group rounded-xl border border-blue-100 bg-[#F5F9FF] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1D4ED8] hover:shadow-md"
                          >
                            {/* Top metadata bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-blue-100 bg-white">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#0F2744] text-[11px] font-bold text-white shrink-0">
                                  {language === "bn"
                                    ? toBengaliDigits(idx + 1)
                                    : idx + 1}
                                </span>
                                <span className="text-xs font-semibold text-[#1D4ED8]">
                                  {s.government_level} — {s.state_coverage}
                                </span>
                                <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                                  •
                                </span>
                                <span className="font-mono text-[11px] text-slate-500 break-all">
                                  {s.scheme_id}
                                </span>
                              </div>
                              <VerificationBadge
                                status={s.verification_status}
                                isDemo={s.verification_status !== "verified_official"}
                              />
                            </div>

                            {/* Card body */}
                            <div className="p-4 space-y-3.5">
                              <h3 className="font-display text-[15px] sm:text-base font-bold text-[#0F2744] leading-snug">
                                <Link
                                  href={`/schemes/${s.slug}`}
                                  className="hover:text-[#1D4ED8] transition-colors"
                                >
                                  {s.name}
                                </Link>
                              </h3>

                              {/* Clean 2-column Eligibility & Benefits grid */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                                  <div className="flex items-center gap-1.5 font-semibold text-[#0F2744]">
                                    <UserCheck
                                      className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{labels.eligibility}</span>
                                  </div>
                                  <dl className="space-y-1 text-slate-600 leading-snug">
                                    <div className="flex items-baseline gap-1.5">
                                      <dt className="font-medium text-slate-700 shrink-0">
                                        {labels.age}:
                                      </dt>
                                      <dd>{ageText}</dd>
                                    </div>
                                    {s.gender_requirement && (
                                      <div className="flex items-baseline gap-1.5">
                                        <dt className="font-medium text-slate-700 shrink-0">
                                          {labels.gender}:
                                        </dt>
                                        <dd>{s.gender_requirement}</dd>
                                      </div>
                                    )}
                                    {s.income_requirement_text && (
                                      <div className="flex items-baseline gap-1.5">
                                        <dt className="font-medium text-slate-700 shrink-0">
                                          {labels.income}:
                                        </dt>
                                        <dd className="min-w-0 break-words">
                                          {s.income_requirement_text}
                                        </dd>
                                      </div>
                                    )}
                                  </dl>
                                </div>

                                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                                  <div className="flex items-center gap-1.5 font-semibold text-[#0F2744]">
                                    <Wallet
                                      className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{labels.benefits}</span>
                                  </div>
                                  <p className="text-slate-600 leading-relaxed">
                                    {s.financial_assistance}
                                  </p>
                                </div>
                              </div>

                              {/* Key documents row */}
                              <div className="flex flex-wrap items-start gap-2 text-xs pt-0.5">
                                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 shrink-0 pt-0.5">
                                  <FileText
                                    className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{labels.documents}:</span>
                                </span>
                                {docs.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5 min-w-0 flex-1">
                                    {docs.map((docName, docIdx) => (
                                      <span
                                        key={`${s.scheme_id}-doc-${docIdx}`}
                                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                                      >
                                        {docName}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-slate-500 pt-0.5">
                                    {labels.seeDetailPage}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Action footer */}
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-blue-100 bg-white">
                              <Link
                                href={`/schemes/${s.slug}`}
                                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors"
                              >
                                <span>{labels.viewDetails}</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>

                              {safePortal && (
                                <a
                                  href={safePortal}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                                >
                                  <span>{labels.officialPortal}</span>
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Clean Reminder Callout Strip */}
                {turn.reminder && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
                    <Info
                      className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p>
                      <span className="font-semibold">{labels.reminderPrefix}</span>{" "}
                      {turn.reminder}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
          {loading && (
            <div className="mr-auto rounded-xl bg-white border border-slate-200 px-4 py-3 text-xs text-slate-500">
              {t.assistant.thinkingLabel}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="flex flex-wrap sm:flex-nowrap items-center gap-2 border-t border-slate-200 bg-white p-3.5"
        >
          <button
            type="button"
            onClick={startVoiceInput}
            aria-label={
              listening
                ? t.assistant.stopListeningLabel
                : t.assistant.speakButton
            }
            aria-pressed={listening}
            data-testid="voice-mic-button"
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              listening
                ? "border-red-300 bg-red-50 text-red-800"
                : "border-slate-200 bg-slate-50 text-[#0F2744] hover:border-blue-300"
            }`}
          >
            {listening ? (
              <>
                <MicOff className="h-4 w-4 text-red-700" aria-hidden="true" />
                <span>{t.assistant.stopListeningLabel}</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>{t.assistant.speakButton}</span>
              </>
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening ? t.assistant.listeningLabel : t.assistant.placeholder
            }
            aria-label={t.assistant.placeholder}
            className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{t.assistant.askButton}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
