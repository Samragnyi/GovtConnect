export type ParsedIdentifier =
  | { type: "email"; normalized: string; valid: boolean }
  | { type: "mobile"; normalized: string; display: string; valid: boolean }
  | { type: "unknown"; normalized: string; valid: false };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_10_REGEX = /^[6-9]\d{9}$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_REGEX.test(normalizeEmail(raw));
}

export function normalizeMobileNumber(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, "");
  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  if (!MOBILE_10_REGEX.test(digits)) {
    return null;
  }
  return digits;
}

export function formatMobileDisplay(digits: string | null | undefined): string {
  if (!digits) return "";
  const normalized = normalizeMobileNumber(digits);
  if (!normalized) return digits;
  return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`;
}

export function parseAuthIdentifier(raw: string): ParsedIdentifier {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { type: "unknown", normalized: "", valid: false };
  }
  if (trimmed.includes("@")) {
    const email = normalizeEmail(trimmed);
    return {
      type: "email",
      normalized: email,
      valid: EMAIL_REGEX.test(email),
    };
  }
  const mobile = normalizeMobileNumber(trimmed);
  if (mobile) {
    return {
      type: "mobile",
      normalized: mobile,
      display: formatMobileDisplay(mobile),
      valid: true,
    };
  }
  return { type: "unknown", normalized: trimmed, valid: false };
}

export function containsSensitiveGovernmentId(text: string | null | undefined): boolean {
  if (!text) return false;
  // 12-digit Aadhaar pattern (spaced, hyphenated, or continuous)
  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text)) return true;
  // Indian PAN card pattern
  if (/\b[A-Z]{5}\d{4}[A-Z]\b/i.test(text)) return true;
  return false;
}

export function computeAgeFromDob(dob: string): number | null {
  if (!dob) return null;
  const parsed = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < parsed.getUTCDate())
  ) {
    age--;
  }
  if (age < 0 || age > 120) return null;
  return age;
}

export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

