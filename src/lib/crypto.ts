import crypto from "node:crypto";

const GLOBAL_KEY = globalThis as unknown as {
  __govtconnect_secret?: string;
};

function getAppSecret(): string {
  if (process.env.GOVTCONNECT_SECRET && process.env.GOVTCONNECT_SECRET.length >= 16) {
    return process.env.GOVTCONNECT_SECRET;
  }
  if (!GLOBAL_KEY.__govtconnect_secret) {
    // Deterministic fallback derived from workspace path for local development only.
    // Production deployments MUST set GOVTCONNECT_SECRET in environment variables.
    GLOBAL_KEY.__govtconnect_secret = crypto
      .createHash("sha256")
      .update(`govtconnect-local-dev-${process.cwd()}`)
      .digest("hex");
  }
  return GLOBAL_KEY.__govtconnect_secret;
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

