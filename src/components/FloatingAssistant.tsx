"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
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
  speechSummary?: string;
  language?: SupportedLanguage;
  schemes?: Array<{
    scheme_id: string;
    slug: string;
    name: string;
    verification_status: string;
  }>;
}

export function FloatingAssistant() {
  const { language, isClientHydrated, t, ui, notify } = useApp();
  const hi = language === "hi";
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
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
            (hi ? "अभी उत्तर उपलब्ध नहीं हो सका।" : "Unable to respond right now."),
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
          text: ui.common.networkError,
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
        <div className="w-[370px] max-w-[calc(100vw-2rem)] rounded-2xl border border-blue-200 bg-white shadow-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold leading-none">
                  {hi ? "GovtConnect वॉयस AI" : "GovtConnect Voice AI"}
                </p>
                <p className="text-[11px] text-sky-200 mt-0.5">
                  {hi
                    ? "HI · सत्यापित योजना सूची पर आधारित"
                    : `${language.toUpperCase()} · Grounded in scheme catalog`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/assistant"
                onClick={() => setOpen(false)}
                title={hi ? "पूर्ण वॉयस सहायक खोलें" : "Open full voice assistant"}
                className="text-xs text-sky-200 hover:text-white inline-flex items-center gap-1"
              >
                {hi ? "पूर्ण पृष्ठ" : "Full"}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  stopSpeechOutput();
                  setOpen(false);
                }}
                aria-label={hi ? "सहायक बंद करें" : "Close assistant"}
                className="rounded p-1 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] text-amber-900 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {hi
                ? "आधार नंबर, ओटीपी या बैंक विवरण कभी बोलें या लिखें नहीं।"
                : "Never speak or share Aadhaar, OTPs, or bank credentials."}
            </span>
          </div>

          <div className="h-72 overflow-y-auto p-3 space-y-3 bg-[#F8FBFF]">
            {displayedMessages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "ml-8 bg-[#1D4ED8] text-white"
                    : "mr-4 bg-white border border-slate-200 text-slate-800"
                }`}
              >
                <div>{m.text}</div>
                {m.role === "assistant" && ttsSupported && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSpeakTurn(m)}
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer"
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
                  </div>
                )}
                {m.schemes && m.schemes.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {m.schemes.map((s) => (
                      <Link
                        key={s.scheme_id}
                        href={`/schemes/${s.slug}`}
                        onClick={() => setOpen(false)}
                        className="inline-block rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                      >
                        {s.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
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
              aria-label={hi ? "संदेश भेजें" : "Send message"}
              className="rounded-lg bg-[#1D4ED8] p-2 text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#1E40AF] transition cursor-pointer"
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
          <span>{t.nav.assistant}</span>
        </button>
      )}
    </div>
  );
}
