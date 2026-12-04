"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  MessageSquareText,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { VerificationBadge } from "@/components/VerificationBadge";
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
  role: "user" | "assistant";
  text: string;
  safetyBlocked?: boolean;
  sourceMode?: string;
  matchedSchemes?: MatchedSchemePreview[];
}

const STARTER_PROMPTS = [
  "What scholarships are available for undergraduate students in West Bengal?",
  "Which schemes support small farmers in West Bengal?",
  "Tell me about cashless healthcare coverage like Swasthya Sathi and PM-JAY.",
  "Where can I visit a Bangla Sahayata Kendra (BSK) in Kolkata or Howrah?",
  "What benefits are available for persons with 40% disability?",
];

export default function AssistantPage() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<AssistantTurn[]>([
    {
      role: "assistant",
      text: "Welcome to the GovtConnect AI Government Assistant. Ask me about eligibility criteria, required documents, scholarships, healthcare, farmer support, or local facilitation centres.\n\nAll answers are grounded in GovtConnect's structured scheme catalog and clearly flag demonstration or unverified items.",
    },
  ]);

  async function askQuestion(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setTurns((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = await res.json();
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || data.error || "Unable to reply right now.",
          safetyBlocked: data.safetyBlocked,
          sourceMode: data.sourceMode,
          matchedSchemes: data.matchedSchemes,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error while contacting GovtConnect Assistant.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
          <MessageSquareText className="h-7 w-7 text-blue-700" />
          AI Government Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ask questions in plain language. Answers cite real scheme IDs, verification status, and official portals without fabricating deadlines or amounts.
        </p>
      </div>

      {/* Security & Privacy Guardrail Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <strong>Safety & Privacy Rule:</strong> Never share your Aadhaar number, OTPs, passwords, or banking/card details in this chat. GovtConnect automatically blocks messages containing sensitive IDs or OTP patterns.
        </div>
      </div>

      {/* Starter Prompts */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => askQuestion(p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F2744] hover:bg-blue-50 cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-blue-700" />
            {p}
          </button>
        ))}
      </div>

      {/* Conversation Window */}
      <div className="rounded-2xl border border-blue-100 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="h-[460px] overflow-y-auto p-5 space-y-4 bg-[#F8FBFF]">
          {turns.map((t, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                t.role === "user"
                  ? "ml-auto max-w-xl bg-[#1D4ED8] text-white"
                  : t.safetyBlocked
                  ? "mr-auto max-w-2xl bg-red-50 border border-red-200 text-red-900"
                  : "mr-auto max-w-3xl bg-white border border-slate-200 text-slate-800 shadow-sm"
              }`}
            >
              {t.text}

              {t.matchedSchemes && t.matchedSchemes.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {t.matchedSchemes.map((s) => (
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
                            Portal <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="mr-auto rounded-xl bg-white border border-slate-200 px-4 py-3 text-xs text-slate-500">
              Searching scheme database and verifying eligibility citations...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a scheme, eligibility rule, or required documents..."
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
