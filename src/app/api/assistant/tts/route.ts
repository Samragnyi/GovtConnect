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
  { speechLang: string; style: string; voice: string; chunkLimit: number }
> = {
  en: {
    speechLang: "en-IN",
    voice: "Kore",
    chunkLimit: 175,
    style:
      "Speak in very clear, warm, natural Indian English (en-IN accent) with crisp articulation, gentle everyday Indian rhythm, clear pronunciation of Indian scheme names and rupee amounts, and calm pauses between sentences. Never rush or sound robotic.",
  },
  hi: {
    speechLang: "hi-IN",
    voice: "Kore",
    chunkLimit: 115,
    style:
      "Warm, polite, natural human assistant speaking clear, everyday Hindi with gentle conversational pauses and natural intonation.",
  },
  bn: {
    speechLang: "bn-IN",
    voice: "Kore",
    chunkLimit: 115,
    style:
      "Speak in very clear, warm, natural, polite West Bengal Bengali (bn-IN / standard Kolkata Bengali accent) with authentic Bengali vowel and conjunct pronunciation, smooth everyday intonation, clear reading of rupee amounts and scheme names, and gentle pauses between sentences. Never rush or sound robotic.",
  },
};

function splitIntoTtsChunks(text: string, maxLen: number): string[] {
  const sentences = text
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];

  const pushSplitBy = (segment: string, sep: RegExp) => {
    const pieces = segment
      .split(sep)
      .map((p) => p.trim())
      .filter(Boolean);
    let current = "";
    for (const piece of pieces) {
      if (!current) {
        current = piece;
      } else if (current.length + piece.length + 2 <= maxLen) {
        current = `${current}, ${piece}`;
      } else {
        chunks.push(current);
        current = piece;
      }
    }
    if (current) {
      if (current.length <= maxLen) {
        chunks.push(current);
      } else {
        // Last resort: split cleanly on whitespace boundaries
        const words = current.split(/\s+/);
        let wordBuf = "";
        for (const w of words) {
          if (!wordBuf) {
            wordBuf = w;
          } else if (wordBuf.length + w.length + 1 <= maxLen) {
            wordBuf = `${wordBuf} ${w}`;
          } else {
            chunks.push(wordBuf);
            wordBuf = w;
          }
        }
        if (wordBuf) chunks.push(wordBuf);
      }
    }
  };

  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      const prev = chunks[chunks.length - 1];
      if (prev && prev.length + sentence.length + 1 <= maxLen) {
        chunks[chunks.length - 1] = `${prev} ${sentence}`;
      } else {
        chunks.push(sentence);
      }
    } else {
      pushSplitBy(sentence, /,\s+/);
    }
  }

  return chunks.filter((c) => c.length > 0).slice(0, 16);
}

async function fetchSingleGoogleTtsChunk(
  chunk: string,
  speechLang: string
): Promise<Buffer> {
  const url = new URL("https://translate.googleapis.com/translate_tts");
  url.searchParams.set("ie", "UTF-8");
  url.searchParams.set("client", "tw-ob");
  url.searchParams.set("tl", speechLang);
  url.searchParams.set("q", chunk);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "audio/mpeg,audio/*;q=0.9,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Regional TTS upstream HTTP ${res.status}`);
  }
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("audio")) {
    throw new Error("Regional TTS upstream returned non-audio content");
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 100) {
    throw new Error("Regional TTS upstream returned empty audio");
  }
  return buf;
}

async function synthesizeGoogleRegionalMp3(
  spokenText: string,
  language: SupportedLanguage
): Promise<Buffer> {
  const cfg = LANG_CONFIG[language];
  const chunks = splitIntoTtsChunks(spokenText, cfg.chunkLimit);
  if (chunks.length === 0) {
    throw new Error("No speakable chunks");
  }

  const results = new Array<Buffer>(chunks.length);
  const concurrency = 3;
  let cursor = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, chunks.length) },
    async () => {
      while (cursor < chunks.length) {
        const idx = cursor++;
        results[idx] = await fetchSingleGoogleTtsChunk(chunks[idx], cfg.speechLang);
      }
    }
  );
  await Promise.all(workers);

  return Buffer.concat(results);
}

interface CachedAudio {
  data: Uint8Array;
  contentType: string;
  engine: string;
  expiresAt: number;
}

// Small bounded in-memory cache so replaying the same reply is instant.
const AUDIO_CACHE_TTL_MS = 15 * 60 * 1000;
const AUDIO_CACHE_MAX = 40;
const audioCache = new Map<string, CachedAudio>();

function getCachedAudio(key: string): CachedAudio | null {
  const hit = audioCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    audioCache.delete(key);
    return null;
  }
  return hit;
}

function setCachedAudio(
  key: string,
  data: Uint8Array,
  contentType: string,
  engine: string
): void {
  if (audioCache.size >= AUDIO_CACHE_MAX) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, {
    data,
    contentType,
    engine,
    expiresAt: Date.now() + AUDIO_CACHE_TTL_MS,
  });
}

// Cache Gemini TTS auth failure per key hash for 10 minutes so we go straight to regional Indian MP3 TTS.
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
      limit: 30,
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

    const language: SupportedLanguage = parsed.data.language;
    const spokenText = normalizeSpeechText(parsed.data.text, language);
    if (!spokenText) {
      return NextResponse.json(
        { error: "No speakable text provided." },
        { status: 400 }
      );
    }

    const cacheKey = createHash("sha256")
      .update(`${language}:${spokenText}`)
      .digest("hex");
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      return new NextResponse(Buffer.from(cached.data), {
        status: 200,
        headers: {
          "Content-Type": cached.contentType,
          "Cache-Control": "private, max-age=900",
          "X-TTS-Engine": cached.engine,
        },
      });
    }

    const cfg = LANG_CONFIG[language];

    // 1. Primary: Gemini 3.8 Neural TTS (when valid GEMINI_API_KEY is available)
    const audioAi = getGeminiAudioClient();
    const keyHash = currentKeyHash();
    const geminiInCooldown =
      lastAuthFailure &&
      lastAuthFailure.keyHash === keyHash &&
      Date.now() < lastAuthFailure.until;

    if (audioAi && !geminiInCooldown) {
      try {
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
        if (audio?.data) {
          lastAuthFailure = null;
          const wavBuffer = Buffer.from(audio.data, "base64");
          const engine = "gemini-3.8-flash-lite-tts";
          setCachedAudio(cacheKey, new Uint8Array(wavBuffer), "audio/wav", engine);
          return new NextResponse(wavBuffer, {
            status: 200,
            headers: {
              "Content-Type": "audio/wav",
              "Cache-Control": "private, max-age=900",
              "X-TTS-Engine": engine,
            },
          });
        }
      } catch (err: unknown) {
        const e = err as { status?: number; message?: string; body?: unknown; error?: unknown };
        const upstreamStatus = typeof e?.status === "number" ? e.status : 502;
        const rawDetail = e?.body ?? e?.error ?? e?.message ?? "";
        const detailStr =
          typeof rawDetail === "string" ? rawDetail : JSON.stringify(rawDetail);
        if (
          upstreamStatus === 401 ||
          upstreamStatus === 403 ||
          /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(detailStr)
        ) {
          lastAuthFailure = {
            keyHash,
            until: Date.now() + AUTH_COOLDOWN_MS,
          };
        }
        // Fall through cleanly to Indian regional MP3 TTS
      }
    }

    // 2. Reliable Server-Side Indian Regional Voice (bn-IN / hi-IN / en-IN MP3)
    // Guarantees authentic Indian Bengali pronunciation on every browser, even when
    // the visitor's device has no Bengali voice pack installed.
    try {
      const mp3Buffer = await synthesizeGoogleRegionalMp3(spokenText, language);
      const mp3Bytes = new Uint8Array(mp3Buffer);
      const engine = `google-${cfg.speechLang.toLowerCase()}`;
      setCachedAudio(cacheKey, mp3Bytes, "audio/mpeg", engine);
      return new NextResponse(mp3Bytes, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "private, max-age=900",
          "X-TTS-Engine": engine,
        },
      });
    } catch {
      return NextResponse.json(
        {
          error: "Speech synthesis is temporarily unavailable.",
          code: "TTS_UNAVAILABLE",
        },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json(
      {
        error: "Speech synthesis is temporarily unavailable.",
        code: "TTS_FAILED",
      },
      { status: 502 }
    );
  }
}
