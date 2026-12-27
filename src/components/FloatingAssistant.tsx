"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Info,
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import {
  AssistantFormattedText,
  isSafeHttpUrl,
} from "@/components/AssistantFormattedText";
import { getSpeechLocale, type SupportedLanguage } from "@/lib/i18n";
import {
  type BrowserSpeechRecognition,
  getSpeechRecognitionCtor,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeechOutput,
} from "@/lib/voice";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  reminder?: string;
  speechSummary?: string;
  language?: SupportedLanguage;
  schemes?: Array<{
    scheme_id: string;
    slug: string;
    name: string;
    government_level?: string;
    state_coverage?: string;
    financial_assistance?: string;
    verification_status: string;
    official_url?: string | null;
  }>;
}

const FLOATING_LABELS: Record<
  SupportedLanguage,
  { details: string; portal: string }
> = {
  en: { details: "Details", portal: "Portal" },
  hi: { details: "विवरण", portal: "पोर्टल" },
  bn: { details: "বিস্তারিত", portal: "পোর্টাল" },
};

export function FloatingAssistant() {
  const { language, isClientHydrated, t, ui, notify, translate } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [messages, setMessages] = useState<ChatTurn[]>([]);

  const ttsSupported = isClientHydrated && isSpeechSynthesisSupported();

  const displayedMessages = useMemo<ChatTurn[]>(() => {
    const welcomeTurn: ChatTurn = {
      id: "init",
      role: "assistant",
      text: t.assistant.welcomeMessage,
      speechSummary: t.assistant.welcomeMessage,
      language,
    };
    return messages.length === 0 ? [welcomeTurn] : [welcomeTurn, ...messages];
  }, [messages, t.assistant.welcomeMessage, language]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeechOutput();
    };
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!open || !container || messages.length === 0) return;

    const latest = messages[messages.length - 1];
    if (loading || latest.role === "user") {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      return;
    }

    const latestEl = messageRefs.current[latest.id];
    if (latestEl) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = latestEl.getBoundingClientRect();
      const nextTop = Math.max(
        0,
        container.scrollTop + (targetRect.top - containerRect.top) - 12
      );
      container.scrollTo({ top: nextTop, behavior: "smooth" });
    }
  }, [open, messages, loading]);

  async function submitText(trimmed: string) {
    if (!trimmed || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed, language },
    ]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, language }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text:
            data.reply ||
            data.error ||
            ui.chatbot.fallbackErrorReply,
          reminder: data.reminder,
          speechSummary: data.speechSummary,
          language: data.language || language,
          schemes: data.matchedSchemes,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: ui.errors.networkError,
          language,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    void submitText(input.trim());
  }

  function handleVoiceMic() {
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
    setSpeakingId(null);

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
          if (res.isFinal) finalTranscript += res[0].transcript + " ";
        }
      }
      setInput(combined.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      if (finalTranscript.trim().length >= 2) {
        void submitText(finalTranscript.trim());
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

  function handleSpeakTurn(turn: ChatTurn) {
    if (!ttsSupported) return;
    if (speakingId === turn.id) {
      stopSpeechOutput();
      setSpeakingId(null);
      return;
    }
    speakText(
      turn.speechSummary || turn.text,
      turn.language || language,
      () => setSpeakingId(turn.id),
      () => setSpeakingId((cur) => (cur === turn.id ? null : cur))
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 gc-hide-when-simplified">
      {open ? (
        <div className="w-[390px] max-w-[calc(100vw-2rem)] rounded-2xl border border-blue-200 bg-white shadow-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold leading-none">
                  {ui.chatbot.widgetTitle}
                </p>
                <p className="text-[11px] text-sky-200 mt-0.5">
                  {translate("chatbot.groundedSubtitle", {
                    lang: language.toUpperCase(),
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/assistant"
                onClick={() => setOpen(false)}
                title={ui.chatbot.openFullAssistant}
                className="text-xs text-sky-200 hover:text-white inline-flex items-center gap-1"
              >
                {ui.chatbot.fullPageLink}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  stopSpeechOutput();
                  setOpen(false);
                }}
                aria-label={ui.chatbot.minimizeAssistant}
                className="rounded p-1 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] text-amber-900 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{ui.chatbot.privacyReminderShort}</span>
          </div>

          <div ref={scrollRef} className="h-80 overflow-y-auto p-3 space-y-3 bg-[#F8FBFF]">
            {displayedMessages.map((m) => {
              const turnLang = m.language || language;
              const fLabels = FLOATING_LABELS[turnLang] || FLOATING_LABELS.en;
              return (
                <div
                  key={m.id}
                  ref={(el) => {
                    messageRefs.current[m.id] = el;
                  }}
                  className={`rounded-xl px-3 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "ml-8 bg-[#1D4ED8] text-white"
                      : "mr-2 bg-white border border-slate-200 text-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <AssistantFormattedText
                        text={m.text}
                        variant={m.role === "user" ? "onDark" : "default"}
                      />
                    </div>
                    {m.role === "assistant" && ttsSupported && (
                      <button
                        type="button"
                        onClick={() => handleSpeakTurn(m)}
                        aria-label={
                          speakingId === m.id
                            ? t.assistant.stopSpeakingLabel
                            : t.assistant.readAloudLabel
                        }
                        className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          speakingId === m.id
                            ? "border-[#0F2744] bg-[#0F2744] text-white hover:bg-[#16365D]"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {speakingId === m.id ? (
                          <>
                            <VolumeX className="h-3 w-3" aria-hidden="true" />
                            <span>{t.assistant.stopSpeakingLabel}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" aria-hidden="true" />
                            <span>{t.assistant.readAloudLabel}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {m.schemes && m.schemes.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-2">
                      {m.schemes.map((s) => {
                        const safePortal = isSafeHttpUrl(s.official_url)
                          ? s.official_url
                          : null;
                        return (
                          <div
                            key={s.scheme_id}
                            className="rounded-lg border border-blue-100 bg-[#F5F9FF] p-2.5 space-y-1.5 transition-colors hover:border-[#1D4ED8]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/schemes/${s.slug}`}
                                onClick={() => setOpen(false)}
                                className="font-bold text-[#0F2744] hover:text-[#1D4ED8] leading-snug"
                              >
                                {s.name}
                              </Link>
                            </div>
                            {(s.government_level || s.state_coverage) && (
                              <p className="text-[10px] font-medium text-[#1D4ED8]">
                                {[s.government_level, s.state_coverage]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </p>
                            )}
                            {s.financial_assistance && (
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                                {s.financial_assistance}
                              </p>
                            )}
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <Link
                                href={`/schemes/${s.slug}`}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F2744] hover:text-[#1D4ED8]"
                              >
                                <span>{fLabels.details}</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                              {safePortal && (
                                <a
                                  href={safePortal}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-[#1D4ED8]"
                                >
                                  <span>{fLabels.portal}</span>
                                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {m.reminder && (
                    <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10px] text-amber-900 leading-snug">
                      <Info className="h-3 w-3 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{m.reminder}</span>
                    </div>
                  )}

                </div>
              );
            })}
            {loading && (
              <div className="mr-8 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs text-slate-500">
                {t.assistant.thinkingLabel}
              </div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5"
          >
            <button
              type="button"
              onClick={handleVoiceMic}
              aria-label={
                listening
                  ? t.assistant.stopListeningLabel
                  : t.assistant.speakButton
              }
              className={`rounded-lg border p-2 cursor-pointer ${
                listening
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-slate-200 bg-slate-50 text-[#0F2744] hover:border-blue-300"
              }`}
            >
              {listening ? (
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening ? t.assistant.listeningLabel : t.assistant.placeholder
              }
              className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label={ui.chatbot.sendMessage}
              className="rounded-lg bg-[#0F2744] p-2 text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.nav.assistant}
          title={t.nav.assistant}
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0F2744] text-white shadow-lg hover:bg-[#16365D] transition cursor-pointer"
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
