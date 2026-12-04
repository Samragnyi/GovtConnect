import { NextResponse } from "next/server";
import { z } from "zod";
import { generateAssistantReply } from "@/lib/assistant";
import { getCurrentUser } from "@/lib/auth";
import { getProfile, recordAnalyticsEvent } from "@/lib/db";

const assistantSchema = z.object({
  message: z.string().trim().min(2, "Please type a question.").max(1000),
});

export async function POST(request: Request) {
  try {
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
    const result = await generateAssistantReply(parsed.data.message, profile);

    recordAnalyticsEvent("assistant_query", {
      safetyBlocked: result.safetyBlocked,
      mode: result.sourceMode,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Assistant is temporarily unavailable." },
      { status: 500 }
    );
  }
}
