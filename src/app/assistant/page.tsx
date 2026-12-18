"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Globe,
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { VerificationBadge } from "@/components/VerificationBadge";
import {
  getSpeechLocale,
  LANGUAGE_OPTIONS,
  type SupportedLanguage,
} from "@/lib/i18n";
import {
  type BrowserSpeechRecognition,
  getSpeechRecognitionCtor,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeechOutput,
} from "@/lib/voice";
import type { VerificationStatus } from "@/lib/types";

interface MatchedSchemePreview {
  scheme_id: string;
  slug: string;
  name: string;
  government_level: string;
  state_coverage: string;
  financial_assistance: string;
  verification_status: VerificationStatus;
  official_url: string | null;
}

interface AssistantTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  speechSummary?: string;
  language?: SupportedLanguage;
  safetyBlocked?: boolean;
  sourceMode?: string;
  matchedSchemes?: MatchedSchemePreview[];
}

export default function AssistantPage() {
  const { language, setLanguage, isClientHydrated, t, notify } = useApp();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const [turns, setTurns] = useState<AssistantTurn[]>([]);

  const micSupported = !isClientHydrated || getSpeechRecognitionCtor() !== null;
  const ttsSupported = isClientHydrated && isSpeechSynthesisSupported();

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

  function handleSpeakToggle(turn: AssistantTurn) {
    if (!ttsSupported) return;
    if (speakingTurnId === turn.id) {
      stopSpeechOutput();
      setSpeakingTurnId(null);
      return;
    }
    const content = turn.speechSummary || turn.text;
    const started = speakText(
      content,
      turn.language || language,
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
    setTurns((prev) => [...prev, userTurn]);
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
        speechSummary: data.speechSummary,
        language: data.language || language,
        safetyBlocked: data.safetyBlocked,
        sourceMode: data.sourceMode,
        matchedSchemes: data.matchedSchemes,
      };
      setTurns((prev) => [...prev, assistantTurn]);

      if (autoSpeak && ttsSupported && !data.safetyBlocked) {
        speakText(
          data.speechSummary || assistantTurn.text,
          assistantTurn.language || language,
          () => setSpeakingTurnId(assistantTurn.id),
          () =>
            setSpeakingTurnId((cur) => (cur === assistantTurn.id ? null : cur))
        );
      }
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: "Network error while contacting GovtConnect Assistant.",
          language,
        },
      ]);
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
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
          </label>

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
        <div className="h-[460px] overflow-y-auto p-5 space-y-4 bg-[#F8FBFF]">
          {displayedTurns.map((turn) => {
            const isSpeaking = speakingTurnId === turn.id;
            return (
              <div
                key={turn.id}
                className={`rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                  turn.role === "user"
                    ? "ml-auto max-w-xl bg-[#1D4ED8] text-white"
                    : turn.safetyBlocked
                    ? "mr-auto max-w-2xl bg-red-50 border border-red-200 text-red-900"
                    : "mr-auto max-w-3xl bg-white border border-slate-200 text-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">{turn.text}</div>

                  {turn.role === "assistant" && ttsSupported && (
                    <button
                      type="button"
                      onClick={() => handleSpeakToggle(turn)}
                      aria-label={
                        isSpeaking
                          ? t.assistant.stopSpeakingLabel
                          : t.assistant.readAloudLabel
                      }
                      className={`shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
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

                {turn.matchedSchemes && turn.matchedSchemes.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {turn.matchedSchemes.map((s) => (
                      <div
                        key={s.scheme_id}
                        className="rounded-xl border border-blue-100 bg-[#F5F9FF] p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] text-slate-500">
                            {s.scheme_id}
                          </span>
                          <VerificationBadge
                            status={s.verification_status}
                            isDemo={s.verification_status !== "verified_official"}
                          />
                        </div>
                        <Link
                          href={`/schemes/${s.slug}`}
                          className="font-bold text-[#0F2744] hover:text-blue-700 block"
                        >
                          {s.name}
                        </Link>
                        <p className="text-slate-600 line-clamp-2">
                          {s.financial_assistance}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <Link
                            href={`/schemes/${s.slug}`}
                            className="font-semibold text-[#1D4ED8] hover:underline"
                          >
                            View Details →
                          </Link>
                          {s.official_url && (
                            <a
                              href={s.official_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-700"
                            >
                              Portal <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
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
