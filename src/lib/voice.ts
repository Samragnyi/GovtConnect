"use client";

import { getSpeechLocale, type SupportedLanguage } from "@/lib/i18n";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === "undefined") return false;
  const hasBrowserTts =
    "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  const hasAudio = typeof Audio !== "undefined";
  return hasAudio || hasBrowserTts;
}

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeAbort: AbortController | null = null;
let activeSessionId = 0;
let activePauseTimer: number | null = null;
let voicesCache: SpeechSynthesisVoice[] = [];
let neuralTtsCooldownUntil = 0;
const clientAudioCache = new Map<string, Blob>();

function clearActiveAudio() {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (activePauseTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // Ignore audio cleanup errors
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // Ignore revoke errors
    }
    activeAudioUrl = null;
  }
}

export function stopSpeechOutput(): void {
  activeSessionId += 1;
  clearActiveAudio();
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

// Convert stiff catalog text into smooth, natural spoken phrasing.
function normalizeTextForHumanSpeech(
  raw: string,
  language: SupportedLanguage
): string {
  const currencyWord =
    language === "hi" ? " रुपये " : language === "bn" ? " টাকা " : " rupees ";

  return raw
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\b[A-Z]{2,5}-[A-Z0-9-]{4,}\b/g, "")
    .replace(/[`*_#>]+/g, " ")
    .replace(/\.gov\.in\b/gi, language === "en" ? "gov dot in" : "gov.in")
    .replace(/₹\s*/g, currencyWord)
    .replace(/&/g, language === "hi" ? " और " : language === "bn" ? " এবং " : " and ")
    .replace(/[–—]/g, ", ")
    .replace(/\s*\|\s*/g, ", ")
    .replace(/•/g, ". ")
    .replace(/\s*\/\s*/g, language === "hi" ? " या " : language === "bn" ? " বা " : " or ")
    .replace(/\(([^)]*)\)/g, ", $1, ")
    .replace(/:\s*/g, ", ")
    .replace(/,\s*,+/g, ",")
    .replace(/\.\s*\.+/g, ".")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,।!?])/g, "$1")
    .trim()
    .slice(0, 1000);
}

function splitIntoNaturalSentences(text: string): string[] {
  const rawParts = text
    .split(/(?<=[.!?।])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Merge very tiny fragments so intonation flows smoothly without choppy breaks.
  const chunks: string[] = [];
  for (const part of rawParts) {
    if (part.length < 180) {
      const prev = chunks[chunks.length - 1];
      if (prev && prev.length + part.length + 1 <= 175) {
        chunks[chunks.length - 1] = `${prev} ${part}`;
      } else {
        chunks.push(part);
      }
      continue;
    }

    // Split overly long sentences at commas so the browser never sounds breathless/flat.
    const clauses = part
      .split(/,\s+/)
      .map((c) => c.trim())
      .filter(Boolean);
    let current = "";
    for (const clause of clauses) {
      if (!current) {
        current = clause;
      } else if (current.length + clause.length + 2 <= 165) {
        current = `${current}, ${clause}`;
      } else {
        chunks.push(current);
        current = clause;
      }
    }
    if (current) chunks.push(current);
  }

  return chunks.length > 0 ? chunks : [text];
}

function loadBrowserVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }
  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) {
    voicesCache = immediate;
    return Promise.resolve(immediate);
  }
  if (voicesCache.length > 0) {
    return Promise.resolve(voicesCache);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) voicesCache = list;
      resolve(list);
    };

    window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
    window.setTimeout(finish, 350);
  });
}

function pickMostNaturalVoice(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage
): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;
  const targetLocale = getSpeechLocale(language).toLowerCase();
  const langPrefix = language.toLowerCase();

  let bestVoice: SpeechSynthesisVoice | undefined;
  let bestScore = -999;

  for (const v of voices) {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;

    // Language match
    if (lang === targetLocale || lang.startsWith(targetLocale)) {
      score += 40;
    } else if (lang.startsWith(langPrefix)) {
      score += 28;
    } else if (language === "en" && lang.startsWith("en-")) {
      score += 18;
    } else {
      continue;
    }

    // Strongly prefer neural / natural / modern cloud voices over legacy OS voices
    if (/\bnatural\b|\bneural\b|\bonline\b/.test(name)) score += 36;
    if (/\bpremium\b|\benhanced\b|\bsiri\b|\bwavenet\b/.test(name)) score += 30;
    if (name.includes("google")) score += 24;
    if (
      /\b(neerja|prabhat|swara|madhur|tanishaa|bashkar|aria|jenny|ava|andrew|emma|samantha|karen|veena|lekha|rishi|heera|kalpana|priya)\b/.test(
        name
      )
    ) {
      score += 16;
    }
    if (!v.localService) score += 8;

    // Penalize famously robotic legacy voices
    if (/\b(espeak|festival|flite|compact|robot|desktop)\b/.test(name)) score -= 35;
    if (/\b(david|zira|mark|george|hazel)\b/.test(name) && v.localService) {
      score -= 18;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = v;
    }
  }

  return bestVoice;
}

async function speakWithHumanizedBrowserTts(
  text: string,
  language: SupportedLanguage,
  sessionId: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance === "undefined"
  ) {
    onEnd?.();
    return false;
  }

  const voices = await loadBrowserVoices();
  if (sessionId !== activeSessionId) return false;

  const selectedVoice = pickMostNaturalVoice(voices, language);
  const locale = selectedVoice?.lang || getSpeechLocale(language);
  const chunks = splitIntoNaturalSentences(text);

  window.speechSynthesis.cancel();
  let started = false;
  let index = 0;

  const speakNext = () => {
    if (sessionId !== activeSessionId) return;
    if (index >= chunks.length) {
      onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = locale;
    if (selectedVoice) utterance.voice = selectedVoice;

    // Calm, warm conversational cadence instead of rushed/robotic default speed.
    utterance.rate = language === "en" ? 0.94 : 0.91;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => {
      if (sessionId !== activeSessionId) return;
      if (!started) {
        started = true;
        onStart?.();
      }
    };

    utterance.onend = () => {
      if (sessionId !== activeSessionId) return;
      index += 1;
      if (index >= chunks.length) {
        onEnd?.();
      } else {
        // Gentle breath pause between sentences makes speech sound dramatically more human.
        activePauseTimer = window.setTimeout(speakNext, 160);
      }
    };

    utterance.onerror = () => {
      if (sessionId !== activeSessionId) return;
      onEnd?.();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      onEnd?.();
    }
  };

  speakNext();
  return true;
}

async function playAudioBlob(
  blob: Blob,
  sessionId: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  if (sessionId !== activeSessionId) return false;
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.preload = "auto";
  activeAudio = audio;
  activeAudioUrl = url;

  return new Promise((resolve) => {
    let settled = false;
    const cleanup = () => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (activeAudioUrl === url) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore revoke errors
        }
        activeAudioUrl = null;
      }
    };

    audio.onplay = () => {
      if (sessionId !== activeSessionId) return;
      onStart?.();
    };
    audio.onended = () => {
      cleanup();
      if (sessionId === activeSessionId) onEnd?.();
      resolve(true);
    };
    audio.onerror = () => {
      cleanup();
      resolve(false);
    };

    audio.play().catch(() => {
      cleanup();
      resolve(false);
    });
  });
}

export function speakText(
  text: string,
  language: SupportedLanguage,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) return false;

  const spokenText = normalizeTextForHumanSpeech(text, language);
  if (!spokenText) return false;

  // Cancel any prior speech/audio session cleanly.
  stopSpeechOutput();
  const sessionId = activeSessionId;
  const cacheKey = `${language}:${spokenText}`;

  void (async () => {
    // 1. Instant client-side replay if already fetched this session
    const cachedBlob = clientAudioCache.get(cacheKey);
    if (cachedBlob) {
      const played = await playAudioBlob(cachedBlob, sessionId, onStart, onEnd);
      if (played || sessionId !== activeSessionId) return;
    }

    // 2. Try natural human neural voice via server-side Gemini 3.8 TTS
    if (Date.now() >= neuralTtsCooldownUntil) {
      try {
        const controller = new AbortController();
        activeAbort = controller;
        const res = await fetch("/api/assistant/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: spokenText, language }),
          signal: controller.signal,
        });
        if (activeAbort === controller) activeAbort = null;

        if (sessionId !== activeSessionId) return;

        if (res.ok && res.headers.get("content-type")?.includes("audio")) {
          const blob = await res.blob();
          if (blob.size > 44 && sessionId === activeSessionId) {
            if (clientAudioCache.size >= 20) {
              const first = clientAudioCache.keys().next().value;
              if (first) clientAudioCache.delete(first);
            }
            clientAudioCache.set(cacheKey, blob);
            const played = await playAudioBlob(blob, sessionId, onStart, onEnd);
            if (played || sessionId !== activeSessionId) return;
          }
        } else if (
          res.status === 400 ||
          res.status === 401 ||
          res.status === 403 ||
          res.status === 503
        ) {
          // Pause retries briefly so subsequent Listen clicks respond immediately.
          neuralTtsCooldownUntil = Date.now() + 5 * 60 * 1000;
        }
      } catch {
        // Aborted by user or unavailable -> fall through cleanly to humanized browser voice
        if (sessionId !== activeSessionId) return;
      }
    }

    // 3. Fallback: Humanized natural-voice selector + sentence-chunked browser TTS
    await speakWithHumanizedBrowserTts(spokenText, language, sessionId, onStart, onEnd);
  })();

  return true;
}
