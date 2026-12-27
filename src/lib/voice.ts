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

function formatIndianRupees(raw: string, language: SupportedLanguage): string {
  const rupeeWord =
    language === "hi" ? "रुपये" : language === "bn" ? "টাকা" : "rupees";

  return raw.replace(/₹\s*(\d[\d,]*)(?:\.\d+)?/g, (_match, numStr: string) => {
    const cleanNum = Number(numStr.replace(/,/g, ""));
    if (!Number.isFinite(cleanNum) || cleanNum <= 0) return rupeeWord;

    if (language !== "en") {
      return `${cleanNum} ${rupeeWord}`;
    }

    const crore = Math.floor(cleanNum / 10_000_000);
    const remAfterCrore = cleanNum % 10_000_000;
    const lakh = Math.floor(remAfterCrore / 100_000);
    const remAfterLakh = remAfterCrore % 100_000;
    const thousand = Math.floor(remAfterLakh / 1_000);
    const rest = remAfterLakh % 1_000;

    if (crore > 0 || lakh > 0) {
      const parts: string[] = [];
      if (crore > 0) parts.push(`${crore} crore`);
      if (lakh > 0) parts.push(`${lakh} lakh`);
      if (thousand > 0) parts.push(`${thousand} thousand`);
      if (rest > 0) parts.push(`${rest}`);
      return `${parts.join(" ")} rupees`;
    }

    return `${cleanNum} rupees`;
  });
}

// Convert stiff catalog text into smooth, clear, natural spoken phrasing.
function normalizeTextForHumanSpeech(
  raw: string,
  language: SupportedLanguage
): string {
  const currencyWord =
    language === "hi" ? " रुपये " : language === "bn" ? " টাকা " : " rupees ";

  let text = formatIndianRupees(raw, language)
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\b[A-Z]{2,5}-[A-Z0-9-]{4,}\b/g, "")
    .replace(/[`*_#>]+/g, " ")
    .replace(
      /\.gov\.in\b/gi,
      language === "en"
        ? "gov dot in"
        : language === "bn"
        ? " ডট গভ ডট ইন"
        : "gov.in"
    )
    .replace(/₹\s*/g, currencyWord)
    .replace(/&/g, language === "hi" ? " और " : language === "bn" ? " এবং " : " and ")
    .replace(/[–—]/g, ", ")
    .replace(/\s*\|\s*/g, ", ")
    .replace(/•/g, ". ")
    .replace(/\s*\/\s*/g, language === "hi" ? " या " : language === "bn" ? " বা " : " or ")
    .replace(/\(([^)]*)\)/g, ", $1, ")
    .replace(/:\s*/g, ", ");

  if (language === "en") {
    text = text
      .replace(/\bGovt\.?\b/gi, "Government")
      .replace(/\bWB\b/g, "West Bengal")
      .replace(/\be\.g\.\s*/gi, "for example, ")
      .replace(/\betc\./gi, "and more")
      .replace(/\bNSP\b/g, "N S P")
      .replace(/\bBSK\b/g, "B S K")
      .replace(/\bCSC\b/g, "C S C")
      .replace(/\bUDID\b/g, "U D I D")
      .replace(/\bKYC\b/g, "K Y C")
      .replace(/\bOTR\b/g, "O T R")
      .replace(/\bSC\s+or\s+ST\s+or\s+OBC\b/g, "S C, S T, or O B C");
  }

  return text
    .replace(/,\s*,+/g, ",")
    .replace(/\.\s*\.+/g, ".")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,।!?])/g, "$1")
    .trim()
    .slice(0, 1350);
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

const PREFERRED_EN_VOICE_KEY = "gc_preferred_en_voice_v1";

function normalizeLangTag(raw: string | undefined | null): string {
  return (raw || "").trim().replace(/_/g, "-").toLowerCase();
}

export function isIndianEnglishVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = normalizeLangTag(voice.lang);
  const name = voice.name.toLowerCase();
  if (lang === "en-in" || lang.startsWith("en-in-")) return true;
  if (
    lang.startsWith("en") &&
    /\b(india|indian|neerja|prabhat|heera|ravi|veena|rishi|sangeeta|tara|isha|asha|aarav|ananya|kavya|kunal|meera|mohan)\b/.test(
      name
    )
  ) {
    return true;
  }
  return false;
}

export function getPreferredEnglishVoiceName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(PREFERRED_EN_VOICE_KEY) || "";
  } catch {
    return "";
  }
}

export function setPreferredEnglishVoiceName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    if (name) {
      window.localStorage.setItem(PREFERRED_EN_VOICE_KEY, name);
    } else {
      window.localStorage.removeItem(PREFERRED_EN_VOICE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadBrowserVoices(waitForIndian = true): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }
  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) {
    voicesCache = immediate;
    // Edge/Chrome often return local-only voices first and load online Indian voices shortly after.
    const hasIndian = immediate.some((v) => isIndianEnglishVoice(v));
    if (hasIndian || !waitForIndian) {
      return Promise.resolve(immediate);
    }
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        voicesCache = list;
        resolve(list);
      } else {
        resolve(voicesCache);
      }
    };

    window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
    window.setTimeout(finish, 450);
  });
}

export function getSortedEnglishVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return voices
    .filter((v) => normalizeLangTag(v.lang).startsWith("en"))
    .sort((a, b) => {
      const aIn = isIndianEnglishVoice(a) ? 1 : 0;
      const bIn = isIndianEnglishVoice(b) ? 1 : 0;
      if (aIn !== bIn) return bIn - aIn;
      const aNat = /\bnatural\b|\bneural\b|\bonline\b/i.test(a.name) ? 1 : 0;
      const bNat = /\bnatural\b|\bneural\b|\bonline\b/i.test(b.name) ? 1 : 0;
      if (aNat !== bNat) return bNat - aNat;
      return a.name.localeCompare(b.name);
    });
}

function pickMostNaturalVoice(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage
): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  if (language === "en") {
    const manualName = getPreferredEnglishVoiceName();
    if (manualName) {
      const chosen = voices.find((v) => v.name === manualName);
      if (chosen) return chosen;
    }
  }

  const targetLocale = normalizeLangTag(getSpeechLocale(language));
  const langPrefix = language.toLowerCase();

  // For English, strictly choose from Indian English voices first if ANY exist.
  const candidatePool =
    language === "en"
      ? (() => {
          const indianOnly = voices.filter((v) => isIndianEnglishVoice(v));
          return indianOnly.length > 0 ? indianOnly : voices;
        })()
      : voices;

  let bestVoice: SpeechSynthesisVoice | undefined;
  let bestScore = -999;

  for (const v of candidatePool) {
    const name = v.name.toLowerCase();
    const lang = normalizeLangTag(v.lang);
    let score = 0;

    if (language === "en" && isIndianEnglishVoice(v)) {
      score += 120;
    } else if (lang === targetLocale || lang.startsWith(`${targetLocale}-`)) {
      score += language === "en" ? 110 : 55;
    } else if (lang.startsWith(`${langPrefix}-`) || lang === langPrefix) {
      score += language === "en" ? 15 : 32;
    } else {
      continue;
    }

    // Strongly prefer neural / natural / modern cloud voices over legacy OS voices
    if (/\bnatural\b|\bneural\b|\bonline\b/.test(name)) score += 36;
    if (/\bpremium\b|\benhanced\b|\bsiri\b|\bwavenet\b/.test(name)) score += 30;
    if (name.includes("google")) score += 24;

    if (
      /\b(neerja|prabhat|heera|ravi|veena|rishi|lekha|sangeeta|tara|isha|swara|madhur|tanishaa|bashkar|asha|aarav|ananya|kavya|kunal|meera|mohan|kalpana|priya)\b/.test(
        name
      )
    ) {
      score += 28;
    } else if (/\b(aria|jenny|ava|andrew|emma|samantha|karen)\b/.test(name)) {
      score += 10;
    }
    if (!v.localService) score += 8;

    // Penalize famously robotic legacy voices
    if (/\b(espeak|festival|flite|compact|robot|desktop)\b/.test(name)) score -= 35;
    if (/\b(david|zira|mark|george|hazel)\b/.test(name) && v.localService) {
      score -= 22;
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

  const voices = await loadBrowserVoices(language === "en");
  if (sessionId !== activeSessionId) return false;

  const selectedVoice = pickMostNaturalVoice(voices, language);
  const locale =
    language === "en"
      ? selectedVoice && isIndianEnglishVoice(selectedVoice)
        ? selectedVoice.lang
        : "en-IN"
      : selectedVoice?.lang || getSpeechLocale(language);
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

    // Calm, crisp Indian conversational cadence so every word is easy to understand.
    utterance.rate = language === "en" ? 0.91 : 0.9;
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
        // Gentle breath pause between sentences keeps speech clear and unhurried.
        activePauseTimer = window.setTimeout(speakNext, 190);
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
