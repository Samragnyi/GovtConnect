"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SupportedLanguage } from "@/lib/i18n";
import {
  localizeOption,
  localizeScheme,
  localizeServiceCenter,
  localizeStateName,
} from "@/lib/locales/helpers";
import { SEED_SCHEMES, SEED_SERVICE_CENTERS } from "@/lib/seed-data";
import type { Scheme, ServiceCenter, VerificationStatus } from "@/lib/types";

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

const SEED_SCHEME_BY_ID = new Map<string, Scheme>();
for (const s of SEED_SCHEMES) {
  SEED_SCHEME_BY_ID.set(s.scheme_id, {
    ...s,
    id: s.scheme_id,
    created_at: "",
    updated_at: "",
  });
}

const SEED_CENTER_BY_NAME = new Map<string, ServiceCenter>();
for (const c of SEED_SERVICE_CENTERS) {
  SEED_CENTER_BY_NAME.set(c.name, { ...c, id: c.name });
}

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

export function localizeAssistantTurn(
  turn: AssistantChatTurn,
  activeLanguage: SupportedLanguage
): AssistantChatTurn {
  if (turn.role !== "assistant" || turn.safetyBlocked) {
    return turn;
  }

  const schemes = turn.matchedSchemes ?? [];
  const centers = turn.matchedCenters ?? [];
  const hasStructured = schemes.length > 0 || centers.length > 0;

  if (!hasStructured) {
    return turn;
  }

  const localizedSchemes: AssistantMatchedSchemeItem[] = schemes.map((item) => {
    const raw = SEED_SCHEME_BY_ID.get(item.scheme_id);
    if (!raw) {
      return {
        ...item,
        government_level: localizeOption(
          "governmentLevel",
          item.government_level,
          activeLanguage
        ),
        state_coverage: localizeStateName(item.state_coverage, activeLanguage),
        gender_requirement: item.gender_requirement
          ? localizeOption("gender", item.gender_requirement, activeLanguage)
          : undefined,
      };
    }

    const loc = localizeScheme(raw, activeLanguage);
    return {
      scheme_id: raw.scheme_id,
      slug: raw.slug,
      name: loc.name,
      government_level: localizeOption(
        "governmentLevel",
        raw.government_level,
        activeLanguage
      ),
      state_coverage: localizeStateName(raw.state_coverage, activeLanguage),
      min_age: raw.min_age,
      max_age: raw.max_age,
      gender_requirement: localizeOption(
        "gender",
        raw.gender_requirement,
        activeLanguage
      ),
      income_requirement_text: loc.income_requirement_text,
      financial_assistance: loc.financial_assistance,
      required_documents_preview: loc.required_documents
        .slice(0, 4)
        .map((d) => d.name),
      verification_status: raw.verification_status,
      official_url: raw.official_url,
    };
  });

  const localizedCenters: AssistantMatchedCenterItem[] = centers.map((c) => {
    const rawCenter = SEED_CENTER_BY_NAME.get(c.name);
    if (!rawCenter) return c;
    const loc = localizeServiceCenter(rawCenter, activeLanguage);
    return {
      name: loc.name,
      district: loc.district,
      state: loc.state,
      service_type: loc.service_type,
      address: loc.address,
      timings: loc.working_hours || loc.timings,
    };
  });

  const isLocalEngine =
    !turn.sourceMode || turn.sourceMode === "local_verified_engine";

  const nextText = isLocalEngine
    ? activeLanguage === "hi"
      ? localizedCenters.length > 0
        ? "आपके प्रश्न के लिए नजदीकी नागरिक सहायता केंद्र और GovtConnect योजना कैटलॉग से संबंधित प्रमुख योजनाएं नीचे दी गई हैं:"
        : "GovtConnect के योजना कैटलॉग के आधार पर आपके लिए सबसे प्रासंगिक योजनाएं नीचे व्यवस्थित की गई हैं:"
      : activeLanguage === "bn"
      ? localizedCenters.length > 0
        ? "আপনার প্রশ্নের জন্য নিকটবর্তী নাগরিক সহায়তা কেন্দ্র এবং গভকানেক্ট-এর প্রকল্প তালিকা অনুযায়ী উপযুক্ত প্রকল্পগুলি নিচে সাজিয়ে দেওয়া হলো:"
        : "গভকানেক্ট-এর প্রকল্প তালিকা অনুযায়ী আপনার জন্য সবচেয়ে উপযুক্ত প্রকল্পগুলি নিচে সাজিয়ে দেওয়া হলো:"
      : localizedCenters.length > 0
      ? "Here are public citizen facilitation centres and the most relevant schemes from GovtConnect's catalog:"
      : "Based on GovtConnect's catalog, here are the most relevant schemes arranged for easy review:"
    : turn.text;

  const nextReminder = isLocalEngine
    ? activeLanguage === "hi"
      ? "केवल आयु से पात्रता तय नहीं होती। आवेदन से पहले हमेशा संबंधित आधिकारिक .gov.in पोर्टल पर अंतिम नियम, समय-सीमा और आवश्यक दस्तावेज अवश्य जांचें।"
      : activeLanguage === "bn"
      ? "কেবল বয়সের ভিত্তিতে যোগ্যতা নিশ্চিত করা হয় না। আবেদনের আগে অবশ্যই সংশ্লিষ্ট সরকারি .gov.in পোর্টালে চূড়ান্ত নিয়মাবলি, সময়সীমা ও প্রয়োজনীয় নথিপত্র যাচাই করে নিন।"
      : "GovtConnect is an independent discovery service and never assumes eligibility from age alone. Always verify final eligibility criteria, deadlines, and official circulars on the linked .gov.in portal before applying."
    : turn.reminder;

  return {
    ...turn,
    language: activeLanguage,
    text: nextText,
    reminder: nextReminder,
    matchedSchemes: localizedSchemes,
    matchedCenters: localizedCenters.length > 0 ? localizedCenters : undefined,
  };
}

export function buildNumberedSpeechText(
  turn: AssistantChatTurn,
  activeLanguage: SupportedLanguage
): string {
  const localized = localizeAssistantTurn(turn, activeLanguage);
  const lang = activeLanguage;
  const schemes = localized.matchedSchemes ?? [];
  const centers = localized.matchedCenters ?? [];

  if (schemes.length === 0 && centers.length === 0) {
    return localized.speechSummary || localized.text;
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
        `প্রধান সহায়তা কেন্দ্র: ${centers
          .map(
            (c, idx) => `কেন্দ্র ${toBengaliDigits(idx + 1)}: ${c.name}, ${c.district}`
          )
          .join("। ")}`
      );
    }
    if (schemes.length > 0) {
      parts.push(
        `এখানে ${toBengaliDigits(schemes.length)}টি প্রাসঙ্গিক প্রকল্প রয়েছে। ${schemes
          .map(
            (s, idx) =>
              `প্রকল্প ${toBengaliDigits(idx + 1)}: ${s.name}। সুবিধা: ${s.financial_assistance}`
          )
          .join("। ")}`
      );
    }
    parts.push(
      "আবেদনের আগে অবশ্যই সংশ্লিষ্ট সরকারি .gov.in পোর্টালে চূড়ান্ত নিয়মাবলি যাচাই করে নিন।"
    );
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
