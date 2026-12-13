import { UI_EN, type FullUiDictionary, type PluralForms } from "@/lib/locales/ui-en";
import { UI_HI } from "@/lib/locales/ui-hi";
import { UI_BN } from "@/lib/locales/ui-bn";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_LOCALE_MAP,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  TRANSLATION_MODULES,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getLocaleTag,
  isPluralForms,
  isSupportedLanguage,
  normalizeLanguage,
  selectPluralForm,
  translatePluralWithDictionaries,
  translateWithDictionaries,
  type DictionaryMap,
  type SupportedLanguage,
  type TranslationKey,
  type TranslationModule,
  type TranslationVars,
} from "@/lib/locales/engine";

export const UI_DICTIONARIES: DictionaryMap = {
  en: UI_EN,
  hi: UI_HI,
  bn: UI_BN,
};

export function getDictionary(lang: SupportedLanguage | string | null | undefined): FullUiDictionary {
  return UI_DICTIONARIES[normalizeLanguage(lang)];
}

export function translate(
  lang: SupportedLanguage | string | null | undefined,
  key: TranslationKey | (string & {}),
  vars?: TranslationVars,
  fallback?: string
): string {
  return translateWithDictionaries(
    UI_DICTIONARIES,
    normalizeLanguage(lang),
    key,
    vars,
    fallback
  );
}

export function translatePlural(
  lang: SupportedLanguage | string | null | undefined,
  keyOrForms: TranslationKey | (string & {}) | PluralForms,
  count: number,
  vars?: TranslationVars,
  fallback?: string
): string {
  return translatePluralWithDictionaries(
    UI_DICTIONARIES,
    normalizeLanguage(lang),
    keyOrForms,
    count,
    vars,
    fallback
  );
}

export interface BoundTranslator {
  language: SupportedLanguage;
  locale: string;
  ui: FullUiDictionary;
  translate: (
    key: TranslationKey | (string & {}),
    vars?: TranslationVars,
    fallback?: string
  ) => string;
  translatePlural: (
    keyOrForms: TranslationKey | (string & {}) | PluralForms,
    count: number,
    vars?: TranslationVars,
    fallback?: string
  ) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrencyInr: (amount: number) => string;
  formatDate: (
    input: string | number | Date | null | undefined,
    options?: Intl.DateTimeFormatOptions
  ) => string;
}

export function createTranslator(
  lang: SupportedLanguage | string | null | undefined
): BoundTranslator {
  const safeLang = normalizeLanguage(lang);
  return {
    language: safeLang,
    locale: getLocaleTag(safeLang),
    ui: UI_DICTIONARIES[safeLang],
    translate: (key, vars, fallback) =>
      translateWithDictionaries(UI_DICTIONARIES, safeLang, key, vars, fallback),
    translatePlural: (keyOrForms, count, vars, fallback) =>
      translatePluralWithDictionaries(
        UI_DICTIONARIES,
        safeLang,
        keyOrForms,
        count,
        vars,
        fallback
      ),
    formatNumber: (value, options) => formatNumber(safeLang, value, options),
    formatCurrencyInr: (amount) => formatCurrencyInr(safeLang, amount),
    formatDate: (input, options) => formatDate(safeLang, input, options),
  };
}

export {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_LOCALE_MAP,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  TRANSLATION_MODULES,
  UI_BN,
  UI_EN,
  UI_HI,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getLocaleTag,
  isPluralForms,
  isSupportedLanguage,
  normalizeLanguage,
  selectPluralForm,
  type DictionaryMap,
  type FullUiDictionary,
  type PluralForms,
  type SupportedLanguage,
  type TranslationKey,
  type TranslationModule,
  type TranslationVars,
};
