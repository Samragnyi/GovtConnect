import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiAudioClient } from "@/lib/genai";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { SupportedLanguage } from "@/lib/i18n";

const ttsSchema = z.object({
  text: z.string().trim().min(1, "Text is required.").max(1400),
  language: z.enum(["en", "hi", "bn"]).optional().default("en"),
});

const LANG_CONFIG: Record<
  SupportedLanguage,
  { speechLang: string; style: string; voice: string }
> = {
  en: {
    speechLang: "en-IN",
    voice: "Kore",
    style:
      "Speak in very clear, warm, natural Indian English (en-IN accent) with crisp articulation, gentle everyday Indian rhythm, clear pronunciation of Indian scheme names and rupee amounts, and calm pauses between sentences. Never rush or sound robotic.",
  },
  hi: {
    speechLang: "hi-IN",
    voice: "Kore",
    style:
      "Warm, polite, natural human assistant speaking clear, everyday Hindi with gentle conversational pauses and natural intonation.",
  },
  bn: {
    speechLang: "bn-IN",
    voice: "Kore",
    style:
      "Warm, polite, natural human assistant speaking clear, natural Bengali with gentle conversational pauses and friendly intonation.",
  },
};

// Format Indian comma-grouped rupee amounts (e.g. ₹2,50,000 -> "2 lakh 50 thousand rupees")
// so speech voices read Indian currency naturally and clearly.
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

function normalizeForNaturalTts(raw: string, language: SupportedLanguage): string {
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
    .replace(/₹\s*/g, language === "hi" ? " रुपये " : language === "bn" ? " টাকা " : " rupees ")
    .replace(/&/g, language === "hi" ? " और " : language === "bn" ? " এবং " : " and ")
    .replace(/[–—]/g, ", ")
    .replace(/\s*\|\s*/g, ", ")
    .replace(/•/g, ". ")
    .replace(/\s*\/\s*/g, language === "hi" ? " या " : language === "bn" ? " বা " : " or ");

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
      .replace(/\bSC\/ST\/OBC\b/g, "S C, S T, or O B C")
      .replace(/\bSC\s+or\s+ST\s+or\s+OBC\b/g, "S C, S T, or O B C");
  }

  return text
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,।!?])/g, "$1")
    .trim()
    .slice(0, 1350);
}

// Small bounded in-memory cache so replaying the same reply is instant.
const AUDIO_CACHE_TTL_MS = 15 * 60 * 1000;
const AUDIO_CACHE_MAX = 40;
const audioCache = new Map<string, { data: Uint8Array; expiresAt: number }>();

function getCachedAudio(key: string): Uint8Array | null {
  const hit = audioCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    audioCache.delete(key);
    return null;
  }
  return hit.data;
}

function setCachedAudio(key: string, data: Uint8Array): void {
  if (audioCache.size >= AUDIO_CACHE_MAX) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, { data, expiresAt: Date.now() + AUDIO_CACHE_TTL_MS });
}

// Cache auth failure per key hash for 10 minutes so we don't spam invalid upstream calls.
// Updating GEMINI_API_KEY changes the hash and immediately re-enables neural TTS.
const AUTH_COOLDOWN_MS = 10 * 60 * 1000;
let lastAuthFailure: { keyHash: string; until: number } | null = null;

function currentKeyHash(): string {
  const key = process.env.GEMINI_API_KEY?.trim() || "";
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `assistant-tts:${ip}`,
      limit: 20,
      windowMs: 5 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many audio requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = ttsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid text" },
        { status: 400 }
      );
    }

    const audioAi = getGeminiAudioClient();
    if (!audioAi) {
      return NextResponse.json(
        { error: "Neural voice is not configured on this server.", code: "TTS_UNAVAILABLE" },
        { status: 503 }
      );
    }

    const keyHash = currentKeyHash();
    if (
      lastAuthFailure &&
      lastAuthFailure.keyHash === keyHash &&
      Date.now() < lastAuthFailure.until
    ) {
      return NextResponse.json(
        {
          error: "Neural voice could not be authorized. Check GEMINI_API_KEY in Settings > Secrets.",
          code: "TTS_AUTH_ERROR",
        },
        { status: 503 }
      );
    }

    const language: SupportedLanguage = parsed.data.language;
    const spokenText = normalizeForNaturalTts(parsed.data.text, language);
    if (!spokenText) {
      return NextResponse.json({ error: "No speakable text provided." }, { status: 400 });
    }

    const cacheKey = createHash("sha256")
      .update(`${language}:${spokenText}`)
      .digest("hex");
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      return new NextResponse(Buffer.from(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/wav",
          "Cache-Control": "private, max-age=900",
          "X-TTS-Engine": "gemini-3.8-flash-lite-tts",
        },
      });
    }

    const cfg = LANG_CONFIG[language];
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: spokenText,
          annotations: [
            {
              type: "speech_metadata",
              style: cfg.style,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: cfg.speechLang,
            voice: cfg.voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return NextResponse.json(
        { error: "Unable to synthesize speech right now." },
        { status: 502 }
      );
    }

    // Clear any stale auth cooldown on success
    lastAuthFailure = null;
    const wavBuffer = Buffer.from(audio.data, "base64");
    setCachedAudio(cacheKey, new Uint8Array(wavBuffer));

    return new NextResponse(wavBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=900",
        "X-TTS-Engine": "gemini-3.8-flash-lite-tts",
      },
    });
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string; body?: unknown; error?: unknown };
    const upstreamStatus = typeof e?.status === "number" ? e.status : 502;
    const rawDetail = e?.body ?? e?.error ?? e?.message ?? "unknown error";
    const detailStr =
      typeof rawDetail === "string" ? rawDetail : JSON.stringify(rawDetail);
    const isAuthError =
      upstreamStatus === 401 ||
      upstreamStatus === 403 ||
      /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(detailStr);

    if (isAuthError) {
      lastAuthFailure = {
        keyHash: currentKeyHash(),
        until: Date.now() + AUTH_COOLDOWN_MS,
      };
      return NextResponse.json(
        {
          error: "Neural voice could not be authorized. Check GEMINI_API_KEY in Settings > Secrets.",
          code: "TTS_AUTH_ERROR",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: "Speech synthesis is temporarily unavailable.",
        code: "TTS_FAILED",
      },
      { status: upstreamStatus >= 400 && upstreamStatus < 600 ? upstreamStatus : 502 }
    );
  }
}
