"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SupportedLanguage } from "@/lib/i18n";
import type { VerificationStatus } from "@/lib/types";

export interface AssistantMatchedSchemeItem {
  scheme_id: string;
  slug: string;
  name: string;
  government_level: string;
  state_coverage: string;
  min_age?: number | null;
  max_age?: number | null;
  gender_requirement?: string;
  income_requirement_text?: string;
  financial_assistance: string;
  required_documents_preview?: string[];
  verification_status: VerificationStatus;
  official_url: string | null;
}

export interface AssistantMatchedCenterItem {
  name: string;
  district: string;
  state: string;
  service_type: string;
  address: string;
  timings: string;
}

export interface AssistantChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  reminder?: string;
  speechSummary?: string;
  language?: SupportedLanguage;
  safetyBlocked?: boolean;
  sourceMode?: string;
  matchedSchemes?: AssistantMatchedSchemeItem[];
  matchedCenters?: AssistantMatchedCenterItem[];
}

const STORAGE_KEY = "gc_assistant_conversation_v1";
const MAX_TURNS = 40;
const EMPTY_TURNS: AssistantChatTurn[] = [];

let memoryTurns: AssistantChatTurn[] = EMPTY_TURNS;
let hydratedFromStorage = false;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AssistantChatTurn[] {
  return memoryTurns;
}

function getServerSnapshot(): AssistantChatTurn[] {
  return EMPTY_TURNS;
}

// Never persist raw user messages that immediately preceded a safety-blocked turn
// (e.g., if the user accidentally pasted an Aadhaar number or OTP).
function filterPersistableTurns(turns: AssistantChatTurn[]): AssistantChatTurn[] {
  const safe: AssistantChatTurn[] = [];
  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i];
    if (turn.safetyBlocked) {
      if (safe.length > 0 && safe[safe.length - 1].role === "user") {
        safe.pop();
      }
      continue;
    }
    safe.push(turn);
  }
  return safe.slice(-MAX_TURNS);
}

function saveToStorage(turns: AssistantChatTurn[]) {
  if (typeof window === "undefined") return;
  try {
    const persistable = filterPersistableTurns(turns);
    if (persistable.length === 0) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
    }
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

function hydrateOnce() {
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter(
        (item): item is AssistantChatTurn =>
          Boolean(
            item &&
              typeof item === "object" &&
              typeof item.id === "string" &&
              (item.role === "user" || item.role === "assistant") &&
              typeof item.text === "string"
          )
      );
      if (valid.length > 0 && memoryTurns.length === 0) {
        memoryTurns = valid.slice(-MAX_TURNS);
        emitChange();
      }
    }
  } catch {
    // Ignore malformed stored state
  }
}

export function appendAssistantTurn(turn: AssistantChatTurn): void {
  const next = [...memoryTurns, turn].slice(-MAX_TURNS);
  memoryTurns = next;
  saveToStorage(next);
  emitChange();
}

export function clearAssistantConversation(): void {
  memoryTurns = EMPTY_TURNS;
  saveToStorage(EMPTY_TURNS);
  emitChange();
}

export function buildNumberedSpeechText(
  turn: AssistantChatTurn,
  fallbackLanguage: SupportedLanguage
): string {
  const lang = turn.language || fallbackLanguage;
  const schemes = turn.matchedSchemes ?? [];
  const centers = turn.matchedCenters ?? [];

  if (schemes.length === 0 && centers.length === 0) {
    return turn.speechSummary || turn.text;
  }

  const parts: string[] = [];

  if (lang === "hi") {
    if (centers.length > 0) {
      parts.push(
        centers
          .map((c, idx) => `केंद्र ${idx + 1}: ${c.name}, ${c.district}`)
          .join("। ")
      );
    }
    if (schemes.length > 0) {
      parts.push(
        `यहाँ ${schemes.length} संबंधित योजनाएं हैं। ${schemes
          .map(
            (s, idx) =>
              `योजना ${idx + 1}: ${s.name}। लाभ: ${s.financial_assistance}`
          )
          .join("। ")}`
      );
    }
    parts.push("आवेदन से पहले आधिकारिक .gov.in पोर्टल पर अंतिम नियम जांचें।");
    return parts.join("। ").slice(0, 1250);
  }

  if (lang === "bn") {
    if (centers.length > 0) {
      parts.push(
        centers
          .map((c, idx) => `কেন্দ্র ${idx + 1}: ${c.name}, ${c.district}`)
          .join("। ")
      );
    }
    if (schemes.length > 0) {
      parts.push(
        `এখানে ${schemes.length}টি প্রাসঙ্গিক প্রকল্প রয়েছে। ${schemes
          .map(
            (s, idx) =>
              `প্রকল্প ${idx + 1}: ${s.name}। সুবিধা: ${s.financial_assistance}`
          )
          .join("। ")}`
      );
    }
    parts.push("আবেদনের আগে সরকারি .gov.in পোর্টালে চূড়ান্ত নিয়ম যাচাই করুন।");
    return parts.join("। ").slice(0, 1250);
  }

  if (centers.length > 0) {
    parts.push(
      `Here are ${centers.length} citizen facilitation centres. ${centers
        .map(
          (c, idx) =>
            `Centre ${idx + 1}: ${c.name} in ${c.district}, ${c.state}`
        )
        .join(". ")}`
    );
  }
  if (schemes.length > 0) {
    const schemeWord = schemes.length === 1 ? "scheme" : "schemes";
    parts.push(
      `Here are ${schemes.length} relevant ${schemeWord}. ${schemes
        .map(
          (s, idx) =>
            `Scheme ${idx + 1}: ${s.name}. Benefits: ${s.financial_assistance}`
        )
        .join(". ")}`
    );
  }
  parts.push(
    "Always verify final eligibility and deadlines on the official .gov.in portal before applying."
  );
  return parts.join(". ").slice(0, 1250);
}

export function useAssistantConversation() {
  const turns = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    hydrateOnce();
  }, []);

  return {
    turns,
    appendTurn: appendAssistantTurn,
    clearConversation: clearAssistantConversation,
  };
}
