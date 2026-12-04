import { listSchemes, listServiceCenters } from "@/lib/db";
import type { Scheme, UserProfile } from "@/lib/types";

export interface AssistantReply {
  reply: string;
  safetyBlocked: boolean;
  matchedSchemes: Array<{
    scheme_id: string;
    slug: string;
    name: string;
    government_level: string;
    state_coverage: string;
    financial_assistance: string;
    verification_status: string;
    official_url: string | null;
  }>;
  sourceMode: "gemini_api" | "openai_api" | "local_verified_engine";
}

// Security guardrail: Detect sensitive credentials, OTPs, Aadhaar-like 12-digit numbers, or banking info
const SENSITIVE_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  {
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    reason: "potential 12-digit Aadhaar number",
  },
  {
    regex: /\b(otp|one[\s-]?time[\s-]?password|mpin|cvv|atm\s*pin|netbanking\s*password|bank\s*password)\b/i,
    reason: "OTP, PIN, or banking password",
  },
  {
    regex: /\b(password\s*is|my\s*pin\s*is|account\s*number\s*[:=]?\s*\d{9,18}|ifsc\s*[:=]?)/i,
    reason: "account credentials or banking details",
  },
];

function detectSensitiveInput(text: string): string | null {
  for (const p of SENSITIVE_PATTERNS) {
    if (p.regex.test(text)) {
      return p.reason;
    }
  }
  return null;
}

function findRelevantSchemes(query: string, profile?: UserProfile | null): Scheme[] {
  const all = listSchemes();
  const q = query.toLowerCase();
  const tokens = q
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const scored = all.map((scheme) => {
    let score = 0;
    const hay = [
      scheme.name,
      scheme.description,
      scheme.category,
      scheme.department,
      scheme.state_coverage,
      scheme.occupation_requirement,
      ...scheme.target_beneficiaries,
      ...scheme.benefits,
    ]
      .join(" ")
      .toLowerCase();

    for (const token of tokens) {
      if (hay.includes(token)) score += 3;
      if (scheme.name.toLowerCase().includes(token)) score += 4;
    }

    // Semantic synonym boosts
    if (/\b(girl|woman|women|daughter|marriage|female|mother)\b/.test(q) && scheme.category === "women-child") score += 6;
    if (/\b(student|study|college|school|scholarship|loan|tuition|exam)\b/.test(q) && scheme.category === "scholarships") score += 6;
    if (/\b(farm|farmer|crop|land|kisan|krishak|agri)\b/.test(q) && scheme.category === "farmers") score += 6;
    if (/\b(health|hospital|medical|doctor|insurance|treatment)\b/.test(q) && scheme.category === "healthcare") score += 6;
    if (/\b(old|senior|elder|pension|60|retired)\b/.test(q) && scheme.category === "senior-citizens") score += 6;
    if (/\b(job|skill|training|business|loan|mudra|unemployed|work)\b/.test(q) && scheme.category === "employment-skills") score += 6;
    if (/\b(disab|pwd|handicap|wheelchair|udid)\b/.test(q) && scheme.category === "disability") score += 6;
    if (/\b(house|home|awas|housing|urban|shg)\b/.test(q) && scheme.category === "housing-finance") score += 6;
    if (/\b(bengal|wb|kolkata|howrah|darjeeling|siliguri|bardhaman)\b/.test(q) && scheme.state_coverage === "West Bengal") score += 5;

    if (profile?.state && (scheme.state_coverage === "All India" || scheme.state_coverage === profile.state)) {
      score += 2;
    }

    return { scheme, score };
  });

  const matched = scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.scheme);

  return matched.length > 0 ? matched : all.slice(0, 3);
}

async function tryExternalLlm(
  userMessage: string,
  schemes: Scheme[],
  profile?: UserProfile | null
): Promise<{ text: string; mode: "gemini_api" | "openai_api" } | null> {
  const contextBlock = schemes
    .map(
      (s) =>
        `- [${s.scheme_id}] ${s.name} (${s.government_level}, ${s.state_coverage}) | Verification: ${s.verification_status} | Assistance: ${s.financial_assistance} | Eligibility: age ${s.min_age ?? "any"}-${s.max_age ?? "any"}, gender ${s.gender_requirement}, income: ${s.income_requirement_text} | Official URL: ${s.official_url ?? "Unavailable"}`
    )
    .join("\n");

  const systemInstruction = `You are GovtConnect AI Assistant, an independent Indian citizen-help guide (NOT an official government portal).
Rules:
1. Ground every answer ONLY in the scheme records provided below. Never invent benefit amounts, deadlines, URLs, or eligibility rules.
2. Clearly state if a record is a "Demonstration Sample" or "Unverified", and tell users to confirm final rules on official .gov.in portals.
3. Never ask for Aadhaar numbers, OTPs, passwords, or bank credentials.
4. Keep guidance concise, structured with clear bullet points, and mention required documents or next steps where helpful.

User profile summary (if signed in): ${
    profile
      ? `State: ${profile.state || "unspecified"}, Age: ${profile.age ?? "unspecified"}, Occupation: ${profile.occupation || "unspecified"}`
      : "Guest visitor"
  }

Available scheme records:
${contextBlock}`;

  if (process.env.GEMINI_API_KEY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          process.env.GEMINI_API_KEY
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: userMessage }] }],
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text, mode: "gemini_api" };
      }
    } catch {
      // Fall back cleanly to local deterministic engine
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: userMessage },
          ],
          temperature: 0.2,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content;
        if (text) return { text, mode: "openai_api" };
      }
    } catch {
      // Fall back cleanly
    }
  }

  return null;
}

export async function generateAssistantReply(
  userMessage: string,
  profile?: UserProfile | null
): Promise<AssistantReply> {
  const sensitiveReason = detectSensitiveInput(userMessage);
  if (sensitiveReason) {
    return {
      safetyBlocked: true,
      reply:
        `Security Notice: Your message appears to contain a ${sensitiveReason}. For your safety, GovtConnect never collects or processes Aadhaar numbers, OTPs, passwords, or banking credentials in the AI assistant.\n\nPlease remove any sensitive numbers or credentials and rephrase your question (for example: "What scholarships are available for undergraduate students in West Bengal?").`,
      matchedSchemes: [],
      sourceMode: "local_verified_engine",
    };
  }

  const matched = findRelevantSchemes(userMessage, profile);
  const external = await tryExternalLlm(userMessage, matched, profile);

  const mappedSchemes = matched.map((s) => ({
    scheme_id: s.scheme_id,
    slug: s.slug,
    name: s.name,
    government_level: s.government_level,
    state_coverage: s.state_coverage,
    financial_assistance: s.financial_assistance,
    verification_status: s.verification_status,
    official_url: s.official_url,
  }));

  if (external) {
    return {
      reply: external.text,
      safetyBlocked: false,
      matchedSchemes: mappedSchemes,
      sourceMode: external.mode,
    };
  }

  // Local grounded response engine
  const qLower = userMessage.toLowerCase();
  const isAskingAboutCenters = /\b(office|center|centre|bsk|csc|where to apply|helpline|helpdesk)\b/.test(
    qLower
  );

  const lines: string[] = [];
  if (isAskingAboutCenters) {
    const centers = listServiceCenters(
      profile?.state ? { state: profile.state } : undefined
    ).slice(0, 3);
    lines.push(
      "Here are public citizen facilitation centres from the GovtConnect Service Directory:"
    );
    for (const c of centers) {
      lines.push(
        `• **${c.name}** (${c.district}, ${c.state}) — ${c.service_type}. Address: ${c.address}. Timings: ${c.timings}.`
      );
    }
    lines.push("");
  }

  lines.push(
    `Based on GovtConnect's catalog${profile?.state ? ` (considering your profile state: ${profile.state})` : ""}, here are the most relevant schemes to review:`
  );

  for (const s of matched) {
    const badge =
      s.verification_status === "verified_official"
        ? "Verified Reference"
        : s.verification_status === "unverified"
        ? "Unverified — Check locally"
        : "Demonstration Sample";
    const docsPreview = s.required_documents
      .slice(0, 3)
      .map((d) => d.name)
      .join(", ");
    lines.push(
      `\n• **${s.name}** (\`${s.scheme_id}\` | ${s.government_level} — ${s.state_coverage} | *${badge}*)\n  - **Eligibility snapshot:** Age ${s.min_age ?? "Any"}–${s.max_age ?? "Any"}, Gender: ${s.gender_requirement}, Income: ${s.income_requirement_text}\n  - **Benefits:** ${s.financial_assistance}\n  - **Key documents:** ${docsPreview || "See scheme detail page"}\n  - **Official portal:** ${s.official_url ?? "Unavailable / Verify at local office"}`
    );
  }

  lines.push(
    "\n**Important reminder:** GovtConnect is an independent discovery service. Always verify final eligibility criteria, deadlines, and official circulars on the linked `.gov.in` portal before applying, and run our Smart Eligibility Checker for a personalized rule-by-rule breakdown."
  );

  return {
    reply: lines.join("\n"),
    safetyBlocked: false,
    matchedSchemes: mappedSchemes,
    sourceMode: "local_verified_engine",
  };
}
