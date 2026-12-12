import { NextResponse } from "next/server";
import { z } from "zod";
import { generateAssistantReply } from "@/lib/assistant";
import { getCurrentUser } from "@/lib/auth";
import { getProfile, recordAnalyticsEvent } from "@/lib/db";
import type { SupportedLanguage } from "@/lib/i18n";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const assistantSchema = z.object({
  message: z.string().trim().min(2, "Please type or speak a question.").max(1000),
  language: z.enum(["en", "hi", "bn"]).optional(),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `assistant:${ip}`,
      limit: 30,
      windowMs: 5 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many assistant questions in a short period. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = assistantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const profile = user ? getProfile(user.id) : null;
    const preferredLang =
      parsed.data.language ||
      (user?.preferred_language === "hi" || user?.preferred_language === "bn"
        ? (user.preferred_language as SupportedLanguage)
        : "en");

    const result = await generateAssistantReply(
      parsed.data.message,
      profile,
      preferredLang
    );

    recordAnalyticsEvent("assistant_query", {
      safetyBlocked: result.safetyBlocked,
      mode: result.sourceMode,
      language: preferredLang,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Assistant is temporarily unavailable." },
      { status: 500 }
    );
  }
}
