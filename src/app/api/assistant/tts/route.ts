import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiAudioClient } from "@/lib/genai";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { SupportedLanguage } from "@/lib/i18n";
import { normalizeSpeechText } from "@/lib/speech-text";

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
      "Speak in very clear, warm, natural, polite West Bengal Bengali (bn-IN / standard Kolkata Bengali accent) with authentic Bengali vowel and conjunct pronunciation, smooth everyday intonation, clear reading of rupee amounts and scheme names, and gentle pauses between sentences. Never rush or sound robotic.",
  },
};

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
    const spokenText = normalizeSpeechText(parsed.data.text, language);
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
