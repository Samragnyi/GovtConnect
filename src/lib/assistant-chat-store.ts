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
