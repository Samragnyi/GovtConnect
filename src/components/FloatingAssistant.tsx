"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquareText, Send, ShieldAlert, X, ExternalLink } from "lucide-react";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  schemes?: Array<{
    scheme_id: string;
    slug: string;
    name: string;
    verification_status: string;
  }>;
}

export function FloatingAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      text: "Hello! Ask me about Indian or West Bengal schemes, scholarships, healthcare, or required documents. Never share Aadhaar numbers, OTPs, or bank credentials.",
    },
  ]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || data.error || "Unable to respond right now.",
          schemes: data.matchedSchemes,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Network error while contacting assistant." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl border border-blue-200 bg-white shadow-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-sky-300" />
              <div>
                <p className="text-sm font-semibold leading-none">GovtConnect Assistant</p>
                <p className="text-[11px] text-sky-200 mt-0.5">Grounded in scheme catalog</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/assistant"
                onClick={() => setOpen(false)}
                title="Open full assistant view"
                className="text-xs text-sky-200 hover:text-white inline-flex items-center gap-1"
              >
                Full
                <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded p-1 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] text-amber-900 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            Never enter Aadhaar numbers, OTPs, passwords, or bank details.
          </div>

          <div className="h-72 overflow-y-auto p-3 space-y-3 bg-[#F8FBFF]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "ml-8 bg-[#1D4ED8] text-white"
                    : "mr-4 bg-white border border-slate-200 text-slate-800"
                }`}
              >
                {m.text}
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
                Checking verified scheme catalog...
              </div>
            )}
          </div>

          <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about schemes or eligibility..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="rounded-lg bg-[#1D4ED8] p-2 text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#1E40AF] transition cursor-pointer"
        >
          <MessageSquareText className="h-4 w-4" />
          Ask GovtConnect AI
        </button>
      )}
    </div>
  );
}
