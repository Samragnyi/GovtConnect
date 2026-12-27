"use client";

import { getSpeechLocale, type SupportedLanguage } from "@/lib/i18n";
import { normalizeSpeechText } from "@/lib/speech-text";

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

// Local sentence-splitting for natural breath pauses between clauses.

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

const PREFERRED_VOICE_KEYS: Record<SupportedLanguage, string> = {
  en: "gc_preferred_en_voice_v1",
  hi: "gc_preferred_hi_voice_v1",
  bn: "gc_preferred_bn_voice_v1",
};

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

export function isIndianBengaliVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = normalizeLangTag(voice.lang);
  const name = voice.name.toLowerCase();
  if (lang === "bn-in" || lang.startsWith("bn-in-")) return true;
  if (
    (lang.startsWith("bn") || /\b(bengali|bangla)\b|বাংলা/.test(name)) &&
    /\b(india|indian|tanishaa|bashkar|kolkata|west bengal)\b/.test(name)
  ) {
    return true;
  }
  return false;
}

export function isBengaliVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = normalizeLangTag(voice.lang);
  const name = voice.name.toLowerCase();
  if (lang === "bn" || lang.startsWith("bn-")) return true;
  if (/\b(bengali|bangla|tanishaa|bashkar|nabanita|pradeep)\b|বাংলা/.test(name)) {
    return true;
  }
  return false;
}

export function isHindiVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = normalizeLangTag(voice.lang);
  const name = voice.name.toLowerCase();
  if (lang === "hi" || lang.startsWith("hi-")) return true;
  if (/\b(hindi|swara|madhur|kalpana|lekha|hemant)\b|हिन्दी|हिंदी/.test(name)) {
    return true;
  }
  return false;
}

export function getPreferredVoiceName(language: SupportedLanguage): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(PREFERRED_VOICE_KEYS[language]) || "";
  } catch {
    return "";
  }
}

export function setPreferredVoiceName(
  language: SupportedLanguage,
  name: string
): void {
  if (typeof window === "undefined") return;
  try {
    if (name) {
      window.localStorage.setItem(PREFERRED_VOICE_KEYS[language], name);
    } else {
      window.localStorage.removeItem(PREFERRED_VOICE_KEYS[language]);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getPreferredEnglishVoiceName(): string {
  return getPreferredVoiceName("en");
}

export function setPreferredEnglishVoiceName(name: string): void {
  setPreferredVoiceName("en", name);
}

function hasPreferredVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage
): boolean {
  if (language === "en") return voices.some((v) => isIndianEnglishVoice(v));
  if (language === "bn") return voices.some((v) => isBengaliVoice(v));
  return voices.some((v) => isHindiVoice(v));
}

export function loadBrowserVoices(
  waitTarget: SupportedLanguage | boolean = true
): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }
  const waitLang: SupportedLanguage | null =
    typeof waitTarget === "string"
      ? waitTarget
      : waitTarget
      ? "en"
      : null;

  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) {
    voicesCache = immediate;
    // Edge/Chrome often return local-only voices first and load online Indian/Bengali voices shortly after.
    if (!waitLang || hasPreferredVoiceForLanguage(immediate, waitLang)) {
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
    window.setTimeout(finish, 600);
  });
}

export function getSortedEnglishVoices(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice[] {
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

export function getSortedBengaliVoices(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice[] {
  return voices
    .filter((v) => isBengaliVoice(v))
    .sort((a, b) => {
      const aIn = isIndianBengaliVoice(a) ? 1 : 0;
      const bIn = isIndianBengaliVoice(b) ? 1 : 0;
      if (aIn !== bIn) return bIn - aIn;
      const aNat = /\bnatural\b|\bneural\b|\bonline\b|\bgoogle\b/i.test(a.name) ? 1 : 0;
      const bNat = /\bnatural\b|\bneural\b|\bonline\b|\bgoogle\b/i.test(b.name) ? 1 : 0;
      if (aNat !== bNat) return bNat - aNat;
      return a.name.localeCompare(b.name);
    });
}

function pickMostNaturalVoice(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage
): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  const manualName = getPreferredVoiceName(language);
  if (manualName) {
    const chosen = voices.find((v) => v.name === manualName);
    if (chosen) return chosen;
  }

  const targetLocale = normalizeLangTag(getSpeechLocale(language));
  const langPrefix = language.toLowerCase();

  // Strictly choose matching regional/language pool first so Bengali text is never read by an English voice.
  const candidatePool =
    language === "en"
      ? (() => {
          const indianOnly = voices.filter((v) => isIndianEnglishVoice(v));
          return indianOnly.length > 0 ? indianOnly : voices;
        })()
      : language === "bn"
      ? (() => {
          const bnInOnly = voices.filter((v) => isIndianBengaliVoice(v));
          if (bnInOnly.length > 0) return bnInOnly;
          return voices.filter((v) => isBengaliVoice(v));
        })()
      : voices.filter((v) => isHindiVoice(v));

  if (candidatePool.length === 0) return undefined;

  let bestVoice: SpeechSynthesisVoice | undefined;
  let bestScore = -999;

  for (const v of candidatePool) {
    const name = v.name.toLowerCase();
    const lang = normalizeLangTag(v.lang);
    let score = 0;

    if (language === "en" && isIndianEnglishVoice(v)) {
      score += 120;
    } else if (language === "bn" && isIndianBengaliVoice(v)) {
      score += 130;
    } else if (language === "bn" && isBengaliVoice(v)) {
      score += 80;
    } else if (lang === targetLocale || lang.startsWith(`${targetLocale}-`)) {
      score += language === "en" ? 110 : 75;
    } else if (lang.startsWith(`${langPrefix}-`) || lang === langPrefix) {
      score += language === "en" ? 15 : 42;
    } else if (language !== "bn" && language !== "hi") {
      continue;
    }

    // Strongly prefer neural / natural / modern cloud voices over legacy OS voices
    if (/\bnatural\b|\bneural\b|\bonline\b/.test(name)) score += 36;
    if (/\bpremium\b|\benhanced\b|\bsiri\b|\bwavenet\b/.test(name)) score += 30;
    if (name.includes("google")) score += 26;

    if (
      language === "bn" &&
      /\b(tanishaa|bashkar|nabanita|pradeep)\b|বাংলা/.test(name)
    ) {
      score += 32;
    } else if (
      /\b(neerja|prabhat|heera|ravi|veena|rishi|lekha|sangeeta|tara|isha|swara|madhur|asha|aarav|ananya|kavya|kunal|meera|mohan|kalpana|priya)\b/.test(
        name
      )
    ) {
      score += 28;
    } else if (/\b(aria|jenny|ava|andrew|emma|samantha|karen)\b/.test(name)) {
      score += 10;
    }
    if (!v.localService) score += 10;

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

  const voices = await loadBrowserVoices(language);
  if (sessionId !== activeSessionId) return false;

  const selectedVoice = pickMostNaturalVoice(voices, language);
  // Critical: Never let an English/British default OS voice attempt to read Bengali or Hindi script.
  if ((language === "bn" || language === "hi") && !selectedVoice) {
    onEnd?.();
    return false;
  }

  const locale =
    language === "en"
      ? selectedVoice && isIndianEnglishVoice(selectedVoice)
        ? selectedVoice.lang
        : "en-IN"
      : language === "bn"
      ? selectedVoice!.lang
      : selectedVoice!.lang || getSpeechLocale(language);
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

    // Natural, brisk conversational cadence so speech flows smoothly without dragging.
    utterance.rate = language === "bn" ? 1.05 : language === "hi" ? 1.04 : 1.03;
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
        // Short natural breath pause between sentences keeps rhythm lively.
        activePauseTimer = window.setTimeout(speakNext, 110);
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

function getNaturalAudioSpeed(language: SupportedLanguage): number {
  if (language === "bn") return 1.22;
  if (language === "hi") return 1.18;
  return 1.12;
}

async function playAudioBlob(
  blob: Blob,
  language: SupportedLanguage,
  sessionId: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  if (sessionId !== activeSessionId) return false;
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  const speed = getNaturalAudioSpeed(language);
  const pitchAware = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  pitchAware.preservesPitch = true;
  pitchAware.mozPreservesPitch = true;
  pitchAware.webkitPreservesPitch = true;
  audio.defaultPlaybackRate = speed;
  audio.playbackRate = speed;
  audio.preload = "auto";
  audio.onloadedmetadata = () => {
    audio.playbackRate = speed;
  };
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

  const spokenText = normalizeSpeechText(text, language);
  if (!spokenText) return false;

  // Cancel any prior speech/audio session cleanly.
  stopSpeechOutput();
  const sessionId = activeSessionId;
  const cacheKey = `${language}:${spokenText}`;

  void (async () => {
    // 0. If the user explicitly picked a local browser voice in the dropdown, honor it directly.
    const manualChoice = getPreferredVoiceName(language);
    if (manualChoice) {
      const spoke = await speakWithHumanizedBrowserTts(
        spokenText,
        language,
        sessionId,
        onStart,
        onEnd
      );
      if (spoke || sessionId !== activeSessionId) return;
    }

    // 1. Instant client-side replay if already fetched this session
    const cachedBlob = clientAudioCache.get(cacheKey);
    if (cachedBlob) {
      const played = await playAudioBlob(
        cachedBlob,
        language,
        sessionId,
        onStart,
        onEnd
      );
      if (played || sessionId !== activeSessionId) return;
    }

    // 2. Authentic Indian voice audio from server (Gemini 3.8 TTS or Indian regional bn-IN / hi-IN / en-IN MP3)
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
            const played = await playAudioBlob(
              blob,
              language,
              sessionId,
              onStart,
              onEnd
            );
            if (played || sessionId !== activeSessionId) return;
          }
        } else if (res.status === 503 || res.status === 502) {
          // Brief retry pause so transient upstream hiccups recover quickly.
          neuralTtsCooldownUntil = Date.now() + 30 * 1000;
        }
      } catch {
        // Aborted by user or unavailable -> fall through cleanly to matching browser voice
        if (sessionId !== activeSessionId) return;
      }
    }

    // 3. Fallback: Only uses matching regional voice (never English/British voice for Bengali or Hindi)
    await speakWithHumanizedBrowserTts(spokenText, language, sessionId, onStart, onEnd);
  })();

  return true;
}
