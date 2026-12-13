import type { FullUiDictionary, PluralForms } from "@/lib/locales/ui-en";

export const SUPPORTED_LANGUAGES = ["en", "hi", "bn"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const TRANSLATION_MODULES = [
  "common",
  "navigation",
  "homepage",
  "categories",
  "schemes",
  "services",
  "authentication",
  "dashboard",
  "forms",
  "notifications",
  "chatbot",
  "footer",
  "policies",
  "errors",
  "accessibility",
] as const;

export type TranslationModule = (typeof TRANSLATION_MODULES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = "en";
export const LANGUAGE_COOKIE_NAME = "gc_language";
export const LANGUAGE_STORAGE_KEY = "gc_language";

export const LANGUAGE_LOCALE_MAP: Record<SupportedLanguage, string> = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
};

export type TranslationVars = Record<
  string,
  string | number | boolean | null | undefined
>;

type JoinDotPath<K extends string, P extends string> = `${K}.${P}`;

export type NestedTranslationKey<T> = T extends PluralForms
  ? never
  : T extends Record<string, unknown>
  ? {
      [K in keyof T & string]: T[K] extends string
        ? K
        : T[K] extends PluralForms
        ? K
        : T[K] extends Record<string, unknown>
        ? JoinDotPath<K, NestedTranslationKey<T[K]>>
        : never;
    }[keyof T & string]
  : never;

export type TranslationKey = NestedTranslationKey<FullUiDictionary>;

export type DictionaryMap = Record<SupportedLanguage, FullUiDictionary>;

export function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === "en" || value === "hi" || value === "bn";
}

export function normalizeLanguage(
  value?: string | null,
  fallback: SupportedLanguage = DEFAULT_LANGUAGE
): SupportedLanguage {
  if (!value || typeof value !== "string") return fallback;
  const cleaned = value.trim().toLowerCase();
  if (cleaned === "en" || cleaned.startsWith("en-") || cleaned.startsWith("en_")) {
    return "en";
  }
  if (cleaned === "hi" || cleaned.startsWith("hi-") || cleaned.startsWith("hi_")) {
    return "hi";
  }
  if (cleaned === "bn" || cleaned.startsWith("bn-") || cleaned.startsWith("bn_")) {
    return "bn";
  }
  return fallback;
}

export function getLocaleTag(lang: SupportedLanguage): string {
  return LANGUAGE_LOCALE_MAP[normalizeLanguage(lang)];
}

export function isPluralForms(value: unknown): value is PluralForms {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.one === "string" && typeof candidate.other === "string";
}

export function resolveNestedValue(
  root: unknown,
  dotPath: string
): unknown {
  if (!root || typeof root !== "object" || !dotPath) return undefined;
  const segments = dotPath.split(".");
  let cursor: unknown = root;
  for (const segment of segments) {
    if (!cursor || typeof cursor !== "object" || Array.isArray(cursor)) {
      return undefined;
    }
    const record = cursor as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, segment)) {
      return undefined;
    }
    cursor = record[segment];
  }
  return cursor;
}

export function interpolateVariables(
  template: string,
  vars?: TranslationVars
): string {
  if (!vars) return template;
  return template.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g,
    (fullMatch, doubleKey?: string, singleKey?: string) => {
      const key = doubleKey || singleKey;
      if (!key || !Object.prototype.hasOwnProperty.call(vars, key)) {
        return fullMatch;
      }
      const value = vars[key];
      if (value === null || value === undefined) return "";
      return String(value);
    }
  );
}

export function selectPluralForm(
  lang: SupportedLanguage,
  count: number,
  forms: PluralForms
): string {
  const safeCount = Number.isFinite(count) ? count : 0;
  if (safeCount === 0 && typeof forms.zero === "string") {
    return forms.zero;
  }
  try {
    const rules = new Intl.PluralRules(getLocaleTag(lang));
    const category = rules.select(safeCount);
    if (category === "zero" && typeof forms.zero === "string") {
      return forms.zero;
    }
    if (category === "one") {
      return forms.one;
    }
    return forms.other;
  } catch {
    return safeCount === 1 ? forms.one : forms.other;
  }
}

export function translateWithDictionaries(
  dictionaries: DictionaryMap,
  lang: SupportedLanguage,
  key: string,
  vars?: TranslationVars,
  fallback?: string
): string {
  const safeLang = normalizeLanguage(lang);
  const targetDict = dictionaries[safeLang];
  const fallbackDict = dictionaries[DEFAULT_LANGUAGE];

  let resolved = resolveNestedValue(targetDict, key);
  if (resolved === undefined || (typeof resolved !== "string" && !isPluralForms(resolved))) {
    resolved = resolveNestedValue(fallbackDict, key);
  }

  if (typeof resolved === "string") {
    return interpolateVariables(resolved, vars);
  }

  if (isPluralForms(resolved)) {
    const rawCount = vars?.count;
    const numericCount =
      typeof rawCount === "number"
        ? rawCount
        : typeof rawCount === "string" && rawCount.trim() !== ""
        ? Number(rawCount)
        : 1;
    const selected = selectPluralForm(
      safeLang,
      Number.isFinite(numericCount) ? numericCount : 1,
      resolved
    );
    return interpolateVariables(selected, { count: numericCount, ...vars });
  }

  const safeFallback = typeof fallback === "string" ? fallback : key;
  return interpolateVariables(safeFallback, vars);
}

export function translatePluralWithDictionaries(
  dictionaries: DictionaryMap,
  lang: SupportedLanguage,
  keyOrForms: string | PluralForms,
  count: number,
  vars?: TranslationVars,
  fallback?: string
): string {
  const safeLang = normalizeLanguage(lang);
  const mergedVars: TranslationVars = { count, ...vars };

  if (isPluralForms(keyOrForms)) {
    return interpolateVariables(
      selectPluralForm(safeLang, count, keyOrForms),
      mergedVars
    );
  }

  const targetVal = resolveNestedValue(dictionaries[safeLang], keyOrForms);
  if (isPluralForms(targetVal)) {
    return interpolateVariables(
      selectPluralForm(safeLang, count, targetVal),
      mergedVars
    );
  }

  const fallbackVal = resolveNestedValue(dictionaries[DEFAULT_LANGUAGE], keyOrForms);
  if (isPluralForms(fallbackVal)) {
    return interpolateVariables(
      selectPluralForm(safeLang, count, fallbackVal),
      mergedVars
    );
  }

  return translateWithDictionaries(
    dictionaries,
    safeLang,
    keyOrForms,
    mergedVars,
    fallback
  );
}

export function formatNumber(
  lang: SupportedLanguage,
  value: number,
  options?: Intl.NumberFormatOptions
): string {
  if (!Number.isFinite(value)) return "";
  try {
    return new Intl.NumberFormat(getLocaleTag(lang), options).format(value);
  } catch {
    return String(value);
  }
}

export function formatCurrencyInr(
  lang: SupportedLanguage,
  amount: number
): string {
  return formatNumber(lang, amount, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

export function formatDate(
  lang: SupportedLanguage,
  input: string | number | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
  }
): string {
  if (input === null || input === undefined || input === "") return "";
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return typeof input === "string" ? input : "";
  }
  try {
    return new Intl.DateTimeFormat(getLocaleTag(lang), options).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
