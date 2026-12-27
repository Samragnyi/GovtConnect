import type { SupportedLanguage } from "@/lib/i18n";

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

function localizedDigitsToAscii(raw: string): string {
  return raw
    .replace(/[০-৯]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6))
    .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966));
}

function formatBengaliDecimalUnit(numStr: string, baseUnit: string): string {
  const ascii = localizedDigitsToAscii(numStr);
  const val = Number(ascii);
  if (baseUnit === "লক্ষ") {
    if (val === 1.5) return "দেড় লক্ষ";
    if (val === 2.5) return "আড়াই লক্ষ";
  }
  if (ascii.includes(".")) {
    const [whole, frac] = ascii.split(".");
    return `${toBengaliDigits(whole)} দশমিক ${toBengaliDigits(frac)} ${baseUnit}`;
  }
  return `${toBengaliDigits(ascii)} ${baseUnit}`;
}

function formatNumericRupeeAmount(
  cleanNum: number,
  language: SupportedLanguage
): string {
  if (language === "bn") {
    const crore = Math.floor(cleanNum / 10_000_000);
    const remAfterCrore = cleanNum % 10_000_000;
    const lakh = Math.floor(remAfterCrore / 100_000);
    const remAfterLakh = remAfterCrore % 100_000;
    const thousand = Math.floor(remAfterLakh / 1_000);
    const rest = remAfterLakh % 1_000;

    if (crore > 0 || lakh > 0 || thousand > 0) {
      const parts: string[] = [];
      if (crore > 0) parts.push(`${toBengaliDigits(crore)} কোটি`);
      if (lakh > 0) parts.push(`${toBengaliDigits(lakh)} লক্ষ`);
      if (thousand > 0) parts.push(`${toBengaliDigits(thousand)} হাজার`);
      if (rest > 0) parts.push(toBengaliDigits(rest));
      return parts.join(" ");
    }
    return toBengaliDigits(cleanNum);
  }

  if (language === "hi") {
    const crore = Math.floor(cleanNum / 10_000_000);
    const remAfterCrore = cleanNum % 10_000_000;
    const lakh = Math.floor(remAfterCrore / 100_000);
    const remAfterLakh = remAfterCrore % 100_000;
    const thousand = Math.floor(remAfterLakh / 1_000);
    const rest = remAfterLakh % 1_000;

    if (crore > 0 || lakh > 0) {
      const parts: string[] = [];
      if (crore > 0) parts.push(`${crore} करोड़`);
      if (lakh > 0) parts.push(`${lakh} लाख`);
      if (thousand > 0) parts.push(`${thousand} हजार`);
      if (rest > 0) parts.push(`${rest}`);
      return parts.join(" ");
    }
    return String(cleanNum);
  }

  const crore = Math.floor(cleanNum / 10_000_000);
  const remAfterCrore = cleanNum % 10_000_000;
  const lakh = Math.floor(remAfterCrore / 100_000);
  const remAfterLakh = remAfterCrore % 100_000;
  const thousand = Math.floor(remAfterLakh / 1_000);
  const rest = remAfterLakh % 1_000;

  if (crore > 0 || lakh > 0) {
    const parts: string[] = [];
    if (crore > 0) parts.push(`${crore} crore`);
    if (lakh > 0) parts.push(`${lakh} lakh`);
    if (thousand > 0) parts.push(`${thousand} thousand`);
    if (rest > 0) parts.push(`${rest}`);
    return parts.join(" ");
  }

  return String(cleanNum);
}

// Format Indian rupee amounts naturally (including Bengali digits like ₹৩,০০০, ₹১.৫ লক্ষ, ₹২.৫ লক্ষের নিচে).
export function formatIndianRupeesForSpeech(
  raw: string,
  language: SupportedLanguage
): string {
  if (language === "bn") {
    // 1. Handle Bengali unit-suffixed rupee amounts first (e.g. ₹১.৫ লক্ষ, ₹২.৫ লক্ষের)
    let text = raw.replace(
      /₹\s*([০-৯\d]+(?:\.[০-৯\d]+)?)\s*(লক্ষের|লাখের|কোটির|হাজারের|লক্ষ|লাখ|কোটি|হাজার)(?![\u0980-\u09ff])(\s+থেকে(?![\u0980-\u09ff]))?/g,
      (
        _match,
        numStr: string,
        unit: string,
        followedByFrom?: string
      ) => {
        const isGenitive =
          unit === "লক্ষের" ||
          unit === "লাখের" ||
          unit === "কোটির" ||
          unit === "হাজারের";
        const baseUnit =
          unit === "লক্ষের" || unit === "লাখের" || unit === "লাখ" || unit === "লক্ষ"
            ? "লক্ষ"
            : unit === "কোটির" || unit === "কোটি"
            ? "কোটি"
            : "হাজার";
        const formatted = formatBengaliDecimalUnit(numStr, baseUnit);
        if (isGenitive) return `${formatted} টাকার${followedByFrom ?? ""}`;
        if (followedByFrom) return `${formatted}${followedByFrom}`;
        return `${formatted} টাকা`;
      }
    );

    // 2. Handle comma-grouped numeric rupee amounts (e.g. ₹৩,০০০ থেকে ₹২০,০০০, ₹১০,০০,০০০)
    text = text.replace(
      /₹\s*([০-৯\d][০-৯\d,]*(?:\.[০-৯\d]+)?)(\s+থেকে(?![\u0980-\u09ff]))?/g,
      (_match, numStr: string, followedByFrom?: string) => {
        const ascii = localizedDigitsToAscii(numStr).replace(/,/g, "");
        const cleanNum = Number(ascii);
        if (!Number.isFinite(cleanNum) || cleanNum <= 0) return "টাকা";
        const formatted = formatNumericRupeeAmount(Math.round(cleanNum), "bn");
        if (followedByFrom) return `${formatted}${followedByFrom}`;
        return `${formatted} টাকা`;
      }
    );

    return text;
  }

  const rupeeWord = language === "hi" ? "रुपये" : "rupees";
  return raw.replace(
    /₹\s*([०-९\d][०-९\d,]*)(?:\.[०-९\d]+)?/g,
    (_match, numStr: string) => {
      const cleanNum = Number(localizedDigitsToAscii(numStr).replace(/,/g, ""));
      if (!Number.isFinite(cleanNum) || cleanNum <= 0) return rupeeWord;
      return `${formatNumericRupeeAmount(cleanNum, language)} ${rupeeWord}`;
    }
  );
}

const BENGALI_ACRONYM_MAP: Array<[RegExp, string]> = [
  [/\bGovtConnect\b/gi, "গভকানেক্ট"],
  [/\bGovt\.?\b/gi, "সরকারি"],
  [/\bSVMCM\b/g, "এস ভি এম সি এম"],
  [/\bWBSCC\b/g, "ডব্লিউ বি এস সি সি"],
  [/\bMGNREGA\b/gi, "এম জি এন আর ই জি এ"],
  [/\bUIDAI\b/g, "ইউ আই ডি এ আই"],
  [/\bNPCI\b/g, "এন পি সি আই"],
  [/\bUDID\b/g, "ইউ ডি আই ডি"],
  [/\bNSP\b/g, "এন এস পি"],
  [/\bBSK\b/g, "বি এস কে"],
  [/\bCSC\b/g, "সি এস সি"],
  [/\bDBT\b/g, "ডি বি টি"],
  [/\bKYC\b/g, "কে ওয়াই সি"],
  [/\bOTR\b/g, "ও টি আর"],
  [/\bOTP\b/gi, "ও টি পি"],
  [/\bOBC\b/g, "ও বি সি"],
  [/\bEWS\b/g, "ই ডব্লিউ এস"],
  [/\bSHG\b/g, "এস এইচ জি"],
  [/\bPwD\b/gi, "পি ডব্লিউ ডি"],
  [/\bBPL\b/g, "বি পি এল"],
  [/\bAPL\b/g, "এ পি এল"],
  [/\bAAY\b/g, "এ এ ওয়াই"],
  [/\bLIG\b/g, "এল আই জি"],
  [/\bITI\b/g, "আই টি আই"],
  [/\bPhD\b/gi, "পি এইচ ডি"],
  [/\bRTI\b/g, "আর টি আই"],
  [/\bKCC\b/g, "কে সি সি"],
  [/\bPAN\b/g, "প্যান"],
  [/\bPDF\b/g, "পি ডি এফ"],
  [/\bPM\b/g, "পি এম"],
  [/\bWB\b/g, "পশ্চিমবঙ্গ"],
  [/\bSC\b/g, "এস সি"],
  [/\bST\b/g, "এস টি"],
  [/\bUG\b/g, "ইউ জি"],
  [/\bPG\b/g, "পি জি"],
];

function applyBengaliPronunciationRules(text: string): string {
  let out = text
    .replace(/([০-৯\d]+(?:\.[০-৯\d]+)?)\s*%/g, (_m, n: string) => `${toBengaliDigits(n)} শতাংশ`)
    .replace(/%/g, " শতাংশ");

  for (const [pattern, replacement] of BENGALI_ACRONYM_MAP) {
    out = out.replace(pattern, replacement);
  }

  return out;
}

export function normalizeSpeechText(
  raw: string,
  language: SupportedLanguage,
  options?: { expandParens?: boolean }
): string {
  const expandParens = options?.expandParens ?? true;
  const currencyWord =
    language === "hi" ? " रुपये " : language === "bn" ? " টাকা " : " rupees ";

  let text = formatIndianRupeesForSpeech(raw, language)
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\b[A-Z]{2,5}-[A-Z0-9-]{4,}\b/g, "")
    .replace(/[`*_#>]+/g, " ")
    .replace(
      /\.gov\.in\b/gi,
      language === "en"
        ? "gov dot in"
        : language === "bn"
        ? " ডট গভ ডট ইন"
        : " डॉट गव डॉट इन"
    )
    .replace(/₹\s*/g, currencyWord)
    .replace(/&/g, language === "hi" ? " और " : language === "bn" ? " এবং " : " and ")
    .replace(/[–—]/g, ", ")
    .replace(/\s*\|\s*/g, ", ")
    .replace(/•/g, ". ")
    .replace(/\s*\/\s*/g, language === "hi" ? " या " : language === "bn" ? " বা " : " or ");

  if (expandParens) {
    text = text.replace(/\(([^)]*)\)/g, ", $1, ").replace(/:\s*/g, ", ");
  }

  if (language === "bn") {
    text = applyBengaliPronunciationRules(text);
    // Keep ASCII digits inside Bengali speech normalized to Bengali digits for consistency
    text = text.replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
  } else if (language === "hi") {
    text = text
      .replace(/%/g, " प्रतिशत")
      .replace(/\bGovtConnect\b/gi, "गव कनेक्ट")
      .replace(/\bNSP\b/g, "एन एस पी")
      .replace(/\bBSK\b/g, "बी एस के")
      .replace(/\bCSC\b/g, "सी एस सी")
      .replace(/\bDBT\b/g, "डी बी टी")
      .replace(/\bKYC\b/g, "के वाई सी")
      .replace(/\bOTR\b/g, "ओ टी आर")
      .replace(/\bUDID\b/g, "यू डी आई डी")
      .replace(/\bSC\b/g, "एस सी")
      .replace(/\bST\b/g, "एस टी")
      .replace(/\bOBC\b/g, "ओ बी सी")
      .replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)] ?? d);
  } else {
    text = text
      .replace(/\bGovt\.?\b/gi, "Government")
      .replace(/\bWB\b/g, "West Bengal")
      .replace(/\be\.g\.\s*/gi, "for example, ")
      .replace(/\betc\./gi, "and more")
      .replace(/\bNSP\b/g, "N S P")
      .replace(/\bBSK\b/g, "B S K")
      .replace(/\bCSC\b/g, "C S C")
      .replace(/\bUDID\b/g, "U D I D")
      .replace(/\bKYC\b/g, "K Y C")
      .replace(/\bOTR\b/g, "O T R")
      .replace(/\bSC\s+or\s+ST\s+or\s+OBC\b/g, "S C, S T, or O B C");
  }

  return text
    .replace(/,\s*,+/g, ",")
    .replace(/,\s*([।.!?])/g, "$1")
    .replace(/\.\s*\.+/g, ".")
    .replace(/।\s*।+/g, "।")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,।!?])/g, "$1")
    .trim()
    .slice(0, 1350);
}
