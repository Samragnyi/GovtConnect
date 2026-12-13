import assert from "node:assert/strict";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_OPTIONS,
  SUPPORTED_LANGUAGES,
  UI_DICTIONARIES,
  createTranslator,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getDictionary,
  getLocaleTag,
  getSpeechLocale,
  getUi,
  normalizeLanguage,
  translate,
  translatePlural,
  type DictionaryMap,
  type SupportedLanguage,
} from "../src/lib/i18n";
import {
  TRANSLATION_MODULES,
  isPluralForms,
  translateWithDictionaries,
} from "../src/lib/locales/engine";
import {
  checkTranslationCompleteness,
  findDuplicateKeysInSource,
} from "../src/lib/locales/completeness-checker";

function collectLeafPaths(obj: unknown, prefix = ""): Array<{ path: string; value: unknown }> {
  if (typeof obj === "string" || isPluralForms(obj)) {
    return [{ path: prefix, value: obj }];
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return [];
  }
  return Object.entries(obj as Record<string, unknown>).flatMap(([key, val]) =>
    collectLeafPaths(val, prefix ? `${prefix}.${key}` : key)
  );
}

// 1. Supported languages & metadata
assert.deepEqual([...SUPPORTED_LANGUAGES], ["en", "hi", "bn"]);
assert.equal(DEFAULT_LANGUAGE, "en");
assert.equal(LANGUAGE_OPTIONS.length, 3);
assert.equal(getSpeechLocale("en"), "en-IN");
assert.equal(getSpeechLocale("hi"), "hi-IN");
assert.equal(getSpeechLocale("bn"), "bn-IN");
assert.equal(getLocaleTag("en"), "en-IN");
assert.equal(getLocaleTag("hi"), "hi-IN");
assert.equal(getLocaleTag("bn"), "bn-IN");

// 2. Language normalization & safe defaults
assert.equal(normalizeLanguage("en"), "en");
assert.equal(normalizeLanguage("hi"), "hi");
assert.equal(normalizeLanguage("bn"), "bn");
assert.equal(normalizeLanguage("HI-IN"), "hi");
assert.equal(normalizeLanguage("bn_BD"), "bn");
assert.equal(normalizeLanguage("en-US"), "en");
assert.equal(normalizeLanguage("fr"), "en");
assert.equal(normalizeLanguage(""), "en");
assert.equal(normalizeLanguage(null), "en");
assert.equal(normalizeLanguage(undefined), "en");

// 3. Dictionary parity across en, hi, and bn (no missing keys, no empty strings)
const enLeaves = collectLeafPaths(UI_DICTIONARIES.en);
const hiLeaves = collectLeafPaths(UI_DICTIONARIES.hi);
const bnLeaves = collectLeafPaths(UI_DICTIONARIES.bn);

assert.ok(enLeaves.length >= 660, `Expected >= 660 translation leaves, got ${enLeaves.length}`);

const enMap = new Map(enLeaves.map((x) => [x.path, x.value]));
const hiMap = new Map(hiLeaves.map((x) => [x.path, x.value]));
const bnMap = new Map(bnLeaves.map((x) => [x.path, x.value]));

for (const [path] of enMap) {
  assert.ok(hiMap.has(path), `Missing key in Hindi dictionary: ${path}`);
  assert.ok(bnMap.has(path), `Missing key in Bengali dictionary: ${path}`);
}
for (const [path] of hiMap) {
  assert.ok(enMap.has(path), `Extra key in Hindi dictionary: ${path}`);
}
for (const [path] of bnMap) {
  assert.ok(enMap.has(path), `Extra key in Bengali dictionary: ${path}`);
}

for (const lang of SUPPORTED_LANGUAGES) {
  const leaves = collectLeafPaths(getDictionary(lang));
  for (const { path, value } of leaves) {
    if (typeof value === "string") {
      assert.ok(value.trim().length > 0, `Empty string at ${lang}:${path}`);
    } else if (isPluralForms(value)) {
      assert.ok(value.one.trim().length > 0, `Empty plural.one at ${lang}:${path}`);
      assert.ok(value.other.trim().length > 0, `Empty plural.other at ${lang}:${path}`);
    }
  }
}

// 4. getUi returns distinct language dictionaries across canonical navigation module
assert.equal(getUi("en").navigation.home, "Home");
assert.equal(getUi("hi").navigation.home, "होम");
assert.equal(getUi("bn").navigation.home, "হোম");

// 5. Nested key translation across en, hi, bn
assert.equal(translate("en", "schemes.explorerTitle"), "Explore Government Schemes");
assert.equal(translate("hi", "schemes.explorerTitle"), "सरकारी योजनाएं खोजें");
assert.equal(translate("bn", "schemes.explorerTitle"), "সরকারি প্রকল্প অনুসন্ধান করুন");

// 6. Dynamic variable interpolation ({{var}} and {var})
assert.equal(
  translate("en", "notifications.maxCompareLimit", { count: 4 }),
  "You can compare up to 4 schemes side by side."
);
assert.equal(
  translate("hi", "notifications.maxCompareLimit", { count: 4 }),
  "आप एक साथ अधिकतम 4 योजनाओं की तुलना कर सकते हैं।"
);
assert.equal(
  translate("bn", "notifications.maxCompareLimit", { count: 4 }),
  "একসাথে সর্বোচ্চ 4টি প্রকল্প তুলনা করা যাবে।"
);
assert.equal(
  translate("en", "common.backToDestination", { destination: "Explore Schemes" }),
  "Go back to Explore Schemes"
);
assert.equal(
  translate("hi", "common.backToDestination", { destination: "योजनाएं देखें" }),
  "योजनाएं देखें पर वापस जाएं"
);
assert.equal(
  translate("bn", "common.backToDestination", { destination: "প্রকল্প খুঁজুন" }),
  "প্রকল্প খুঁজুন-এ ফিরে যান"
);

// 7. Pluralization (zero, one, other)
assert.equal(translatePlural("en", "common.schemeCount", 0), "0 schemes");
assert.equal(translatePlural("en", "common.schemeCount", 1), "1 scheme");
assert.equal(translatePlural("en", "common.schemeCount", 5), "5 schemes");

assert.equal(translatePlural("hi", "common.schemeCount", 0), "0 योजनाएं");
assert.equal(translatePlural("hi", "common.schemeCount", 1), "1 योजना");
assert.equal(translatePlural("hi", "common.schemeCount", 5), "5 योजनाएं");

assert.equal(translatePlural("bn", "common.schemeCount", 0), "০টি প্রকল্প");
assert.equal(translatePlural("bn", "common.schemeCount", 1), "1টি প্রকল্প");
assert.equal(translatePlural("bn", "common.schemeCount", 5), "5টি প্রকল্প");

// Inline plural object fallback
assert.equal(
  translatePlural(
    "en",
    { zero: "No items", one: "{{count}} item", other: "{{count}} items" },
    2
  ),
  "2 items"
);

// 8. Safe fallback handling:
// 8a. Missing key in target language falls back to English
const partialDicts: DictionaryMap = {
  ...UI_DICTIONARIES,
  bn: {
    ...UI_DICTIONARIES.bn,
    common: {
      ...UI_DICTIONARIES.bn.common,
      // simulate missing translation key at runtime
      search: undefined as unknown as string,
    },
  },
};
assert.equal(
  translateWithDictionaries(partialDicts, "bn", "common.search"),
  "Search"
);

// 8b. Non-existent key falls back safely to provided fallback or key itself without throwing
assert.equal(
  translate("hi", "nonexistent.nested.path", undefined, "Safe Fallback"),
  "Safe Fallback"
);
assert.equal(translate("bn", "nonexistent.nested.path"), "nonexistent.nested.path");
assert.equal(
  translate("en", "schemes" as unknown as string, undefined, "Object Key Fallback"),
  "Object Key Fallback"
);

// 8c. Runtime invalid language falls back safely to English
assert.equal(
  translate("es" as unknown as SupportedLanguage, "common.save"),
  "Save"
);

// 9. Bound translator & locale-aware formatting
const bnTranslator = createTranslator("bn");
assert.equal(bnTranslator.language, "bn");
assert.equal(bnTranslator.locale, "bn-IN");
assert.equal(bnTranslator.translate("navigation.dashboard"), "ড্যাশবোর্ড");
assert.ok(formatNumber("en", 125000).includes("1,25,000"));
assert.ok(formatCurrencyInr("en", 25000).includes("25,000"));
assert.ok(formatDate("en", "2026-03-15").includes("2026"));
assert.equal(formatDate("hi", ""), "");
assert.equal(formatDate("bn", "not-a-date"), "not-a-date");

// 10. Canonical 15 modules & completeness checker verification
assert.deepEqual([...TRANSLATION_MODULES], [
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
]);

const liveReport = checkTranslationCompleteness();
assert.equal(liveReport.passed, true, "Completeness checker must pass with 0 gaps/duplicates");
assert.equal(liveReport.missingKeys.length, 0);
assert.equal(liveReport.duplicateKeys.length, 0);
assert.equal(liveReport.emptyValues.length, 0);
assert.equal(liveReport.placeholderMismatches.length, 0);
assert.deepEqual(liveReport.missingModules, { en: [], hi: [], bn: [] });
assert.deepEqual(liveReport.extraModules, { en: [], hi: [], bn: [] });

// Negative test: completeness checker catches missing key & duplicate AST key
const brokenDicts = {
  en: { ...UI_DICTIONARIES.en },
  hi: {
    ...UI_DICTIONARIES.hi,
    common: { ...UI_DICTIONARIES.hi.common },
  },
  bn: { ...UI_DICTIONARIES.bn },
};
delete (brokenDicts.hi.common as Record<string, unknown>).search;
const missingReport = checkTranslationCompleteness({
  dictionaries: brokenDicts as unknown as Record<SupportedLanguage, Record<string, unknown>>,
});
assert.equal(missingReport.passed, false);
assert.ok(
  missingReport.missingKeys.some(
    (k) => k.key === "common.search" && k.missingIn.includes("hi")
  ),
  "Completeness checker must report injected missing key common.search in hi"
);

const dupAstFindings = findDuplicateKeysInSource(
  `export const UI_TEST = { common: { save: "Save", save: "Save Again" } };`,
  "mock-dup.ts"
);
assert.equal(dupAstFindings.length, 1);
assert.equal(dupAstFindings[0].path, "common.save");

console.log(
  `i18n foundation & completeness tests passed (${enLeaves.length} keys across ${TRANSLATION_MODULES.length} modules verified for en/hi/bn).`
);
