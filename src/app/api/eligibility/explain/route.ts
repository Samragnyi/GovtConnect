import { NextResponse } from "next/server";
import { ThinkingLevel, Type } from "@google/genai";
import { z } from "zod";
import { getGeminiClient } from "@/lib/genai";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const explainSchema = z.object({
  language: z.enum(["en", "hi", "bn"]).optional(),
  input: z.object({
    age: z.number().nullable().optional(),
    gender: z.string().optional(),
    marital_status: z.string().optional(),
    state: z.string().optional(),
    district: z.string().optional(),
    residence_type: z.string().optional(),
    occupation: z.string().optional(),
    employment_status: z.string().optional(),
    education_level: z.string().optional(),
    annual_income_range: z.string().optional(),
    annual_income_inr: z.number().nullable().optional(),
    income_category: z.string().optional(),
    social_category: z.string().optional(),
    has_disability: z.boolean().optional(),
    disability_percentage: z.number().nullable().optional(),
    is_student: z.boolean().optional(),
    is_farmer: z.boolean().optional(),
    is_entrepreneur: z.boolean().optional(),
  }),
  result: z.object({
    scheme_id: z.string().min(1).max(80),
    scheme_name: z.string().min(1).max(200),
    department: z.string().min(1).max(240),
    financial_assistance: z.string().min(1).max(400),
    status: z.enum(["eligible", "potential", "ineligible", "undetermined"]),
    matchSummary: z.string().min(1).max(600),
    matchedRules: z.array(z.string()).max(20),
    verifyConditions: z.array(z.string()).max(20),
    unmetRules: z.array(z.string()).max(20),
    requiredDocuments: z
      .array(
        z.object({
          name: z.string(),
          issuingAuthority: z.string(),
          mandatory: z.boolean(),
          notes: z.string().optional(),
        })
      )
      .max(20),
    verificationSource: z.object({
      sourceName: z.string(),
      officialUrl: z.string().nullable().optional(),
      governmentLevel: z.string(),
      verificationStatus: z.string(),
      lastVerifiedDate: z.string().nullable().optional(),
    }),
  }),
});

const SENSITIVE_CHECK = [
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
  /\b(otp|one[\s-]?time[\s-]?password|mpin|cvv|atm\s*pin|netbanking\s*password)\b/i,
];

function containsSensitiveText(obj: unknown): boolean {
  const serialized = JSON.stringify(obj);
  return SENSITIVE_CHECK.some((re) => re.test(serialized));
}

const STATUS_DISPLAY: Record<string, string> = {
  eligible: "Potentially eligible",
  potential: "Possibly eligible — additional information required",
  ineligible: "Not eligible based on a confirmed condition",
  undetermined: "Eligibility cannot currently be determined",
};

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `elig_explain:${ip}`,
      limit: 18,
      windowMs: 5 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many explanation requests. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = explainSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid eligibility explanation request.",
        },
        { status: 400 }
      );
    }

    if (containsSensitiveText(parsed.data)) {
      return NextResponse.json(
        {
          error:
            "Sensitive identifiers such as Aadhaar numbers, OTPs, or banking credentials must not be sent to the explanation service.",
        },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    if (!ai) {
      return NextResponse.json(
        {
          error:
            "Gemini plain-language explanation is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets. The deterministic eligibility assessment above remains active.",
        },
        { status: 503 }
      );
    }

    const { input, result, language = "en" } = parsed.data;
    const statusLabel = STATUS_DISPLAY[result.status] || result.status;
    const outputLanguageLabel =
      language === "hi"
        ? "clear, natural Hindi (Devanagari script — सरल और स्पष्ट हिंदी)"
        : language === "bn"
        ? "clear, natural Bengali (Bengali script)"
        : "plain, respectful, easy-to-understand English";

    const prompt = [
      `Scheme: ${result.scheme_name} (${result.scheme_id})`,
      `Administering Department: ${result.department} (${result.verificationSource.governmentLevel})`,
      `Benefit Overview: ${result.financial_assistance}`,
      `Deterministic Rule Engine Classification: ${statusLabel} (code: ${result.status})`,
      `Rule Engine Summary: ${result.matchSummary}`,
      "",
      "Citizen Input Profile Summary:",
      JSON.stringify({
        age: input.age ?? "Not specified",
        gender: input.gender || "Not specified",
        marital_status: input.marital_status || "Not specified",
        state: input.state || "Not specified",
        district: input.district || "Not specified",
        residence_type: input.residence_type || "Not specified",
        education_level: input.education_level || "Not specified",
        employment_status: input.employment_status || "Not specified",
        occupation: input.occupation || "Not specified",
        annual_income_range: input.annual_income_range || "Not specified",
        annual_income_inr: input.annual_income_inr ?? "Not specified",
        income_category: input.income_category || "Not specified",
        social_category: input.social_category || "Not specified",
        has_disability: Boolean(input.has_disability),
        disability_percentage: input.disability_percentage ?? "Not specified",
        is_student: Boolean(input.is_student),
        is_farmer: Boolean(input.is_farmer),
        is_entrepreneur: Boolean(input.is_entrepreneur),
      }),
      "",
      `Matched Rules (${result.matchedRules.length}): ${
        result.matchedRules.join(" | ") || "None"
      }`,
      `Unmet Rules (${result.unmetRules.length}): ${
        result.unmetRules.join(" | ") || "None"
      }`,
      `Conditions Remaining Unverified (${result.verifyConditions.length}): ${
        result.verifyConditions.join(" | ") || "None"
      }`,
      `Documents Listed (${result.requiredDocuments.length}): ${
        result.requiredDocuments
          .map(
            (d) =>
              `${d.name} (${d.mandatory ? "Mandatory" : "Optional"}, via ${d.issuingAuthority})`
          )
          .join(" | ") || "Refer to department portal"
      }`,
      `Verification Source: ${result.verificationSource.sourceName} | Status: ${result.verificationSource.verificationStatus} | Official URL: ${result.verificationSource.officialUrl || "Not available"} | Last verified: ${result.verificationSource.lastVerifiedDate || "Unspecified"}`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "You are an objective citizen guidance helper for GovtConnect in India. " +
          `Explain the provided deterministic rule-engine classification in ${outputLanguageLabel}. ` +
          "CRITICAL CONSTRAINTS: " +
          "1. NEVER override, contradict, or upgrade the deterministic rule-engine classification status. " +
          "2. Ground every sentence strictly in the matchedRules, unmetRules, verifyConditions, requiredDocuments, and verificationSource provided. Do NOT invent new eligibility rules, income caps, or URLs. " +
          "3. Explicitly state that final eligibility is determined only by the responsible government department. " +
          "4. Keep plainLanguageSummary to 2-3 short sentences, whyThisStatus to 1-2 short sentences, nextStepsToVerify to 2-4 crisp bullet items, and documentTips to 1-3 crisp items.",
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            plainLanguageSummary: {
              type: Type.STRING,
              description:
                "2-3 simple sentences explaining what this result means for the citizen without altering the deterministic status.",
            },
            whyThisStatus: {
              type: Type.STRING,
              description:
                "Clear summary of the exact rule matches, mismatches, or missing facts behind the classification.",
            },
            nextStepsToVerify: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                "2 to 4 concrete verification actions grounded in the scheme rules and official verification source.",
            },
            documentTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                "1 to 3 practical preparation tips based strictly on the scheme's listed documents.",
            },
            disclaimer: {
              type: Type.STRING,
              description:
                "Clear reminder that final eligibility is decided exclusively by the responsible government department.",
            },
          },
          required: [
            "plainLanguageSummary",
            "whyThisStatus",
            "nextStepsToVerify",
            "documentTips",
            "disclaimer",
          ],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an empty response. Please review the rule-by-rule breakdown shown above.",
        },
        { status: 502 }
      );
    }

    const explanation = JSON.parse(rawText) as {
      plainLanguageSummary: string;
      whyThisStatus: string;
      nextStepsToVerify: string[];
      documentTips: string[];
      disclaimer: string;
    };

    return NextResponse.json({
      explanation,
      deterministicStatus: result.status,
      model: "gemini-4-hydrogen",
    });
  } catch (err: unknown) {
    const errObj = err as { status?: number; message?: string };
    const status = typeof errObj?.status === "number" ? errObj.status : 502;
    const message = errObj?.message || "Unable to reach Gemini explanation service.";

    if (
      status === 403 ||
      (status === 400 && /api[_ ]?key|permission|unauthorized/i.test(message))
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini API request could not be authorized (400/403). Please verify GEMINI_API_KEY in Settings > Secrets.",
        },
        { status }
      );
    }
    if (status === 429) {
      return NextResponse.json(
        {
          error:
            "Gemini API quota limit reached right now (429). Please try again shortly or review the deterministic rules above.",
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      {
        error: `Gemini explanation request failed (${status}): ${message}`,
      },
      { status: status >= 400 && status < 600 ? status : 502 }
    );
  }
}
