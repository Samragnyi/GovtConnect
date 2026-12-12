import crypto from "node:crypto";

const GLOBAL_KEY = globalThis as unknown as {
  __govtconnect_secret?: string;
  __govtconnect_secret_warned?: boolean;
};

function getAppSecret(): string {
  const configured = process.env.GOVTCONNECT_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!GLOBAL_KEY.__govtconnect_secret) {
    const appEnv = (
      process.env.APP_ENV ||
      process.env.NEXT_PUBLIC_APP_ENV ||
      process.env.NODE_ENV ||
      "development"
    ).toLowerCase();

    if (appEnv === "production") {
      // Ephemeral strong random key in memory if production secret was not provisioned yet
      GLOBAL_KEY.__govtconnect_secret = crypto.randomBytes(32).toString("hex");
      if (!GLOBAL_KEY.__govtconnect_secret_warned) {
        GLOBAL_KEY.__govtconnect_secret_warned = true;
        console.warn(
          "[GovtConnect] GOVTCONNECT_SECRET is not set; using ephemeral per-process signing key."
        );
      }
    } else {
      // Deterministic local development fallback across dev server reloads
      GLOBAL_KEY.__govtconnect_secret = crypto
        .createHash("sha256")
        .update(`govtconnect-local-dev-${process.cwd()}`)
        .digest("hex");
    }
  }
  return GLOBAL_KEY.__govtconnect_secret;
}

/**
 * Redacts PII, government IDs, emails, phone numbers, and API credentials
 * before persisting telemetry, error reports, or audit summaries.
 */
export function redactSensitiveInfo(input: string | null | undefined): string {
  if (!input) return "";
  let out = String(input);

  // Strip configured runtime secrets if accidentally included in error messages
  for (const key of [
    process.env.GOVTCONNECT_SECRET,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.GEMINI_API_KEY,
    process.env.OPENAI_API_KEY,
    process.env.CRON_SECRET,
    process.env.SMTP_PASS,
    process.env.SMS_GATEWAY_API_KEY,
  ]) {
    if (key && key.length >= 8) {
      out = out.split(key).join("[REDACTED_SECRET]");
    }
  }

  // Redact common API tokens, Bearer headers, and PostgreSQL connection strings
  out = out.replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "postgresql://[REDACTED_DSN]");
  out = out.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED_TOKEN]");
  out = out.replace(/\b(?:sk-|AIza|ghp_|eyJ)[A-Za-z0-9\-_]{12,}\b/g, "[REDACTED_KEY]");
  // Redact Aadhaar-like 12-digit numbers & PANs
  out = out.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[REDACTED_ID]");
  out = out.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[REDACTED_PAN]");
  // Redact emails and Indian mobile numbers
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]");
  out = out.replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, "[REDACTED_PHONE]");

  return out;
}

function getAesKey(): Buffer {
  return crypto.createHash("sha256").update(getAppSecret()).digest();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function signSessionToken(sessionId: string): string {
  const sig = crypto
    .createHmac("sha256", getAppSecret())
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${sig}`;
}

export function verifySignedSessionToken(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const sessionId = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getAppSecret())
    .update(sessionId)
    .digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  return crypto.timingSafeEqual(sigBuf, expBuf) ? sessionId : null;
}

export function encryptSensitive(plaintext: string): string {
  if (!plaintext) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSensitive(ciphertext: string | null | undefined): string {
  if (!ciphertext) return "";
  const parts = ciphertext.split(":");
  if (parts.length !== 3) return "";
  try {
    const iv = Buffer.from(parts[0], "hex");
    const tag = Buffer.from(parts[1], "hex");
    const encrypted = Buffer.from(parts[2], "hex");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getAesKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
      "utf8"
    );
  } catch {
    return "";
  }
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashChallengeCode(
  code: string,
  identifier: string,
  purpose: string
): string {
  return crypto
    .createHmac("sha256", getAppSecret())
    .update(`${purpose}:${identifier.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export function verifyChallengeCodeHash(
  code: string,
  identifier: string,
  purpose: string,
  storedHash: string
): boolean {
  const expected = hashChallengeCode(code, identifier, purpose);
  const actualBuf = Buffer.from(expected, "hex");
  const storedBuf = Buffer.from(storedHash, "hex");
  if (actualBuf.length === 0 || actualBuf.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, storedBuf);
}

export function hasExternalMessagingGateway(): boolean {
  return Boolean(process.env.SMTP_HOST || process.env.SMS_GATEWAY_URL);
}

