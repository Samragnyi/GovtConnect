import crypto from "crypto";
import { z } from "zod";
import { getGeminiClient } from "@/lib/genai";
import {
  createScheme,
  listMaintenanceRuns,
  listSchemes,
  recordMaintenanceRun,
} from "@/lib/db";
import type { Scheme, SchemeCategorySlug } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/validation";

const DISCOVERY_MODEL = "gemini-helium";
const MIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const MAX_NEW_PER_RUN = 5;

const ALLOWED_CATEGORIES: readonly SchemeCategorySlug[] = [
  "scholarships",
  "employment-skills",
  "women-child",
  "senior-citizens",
  "farmers",
  "healthcare",
  "disability",
  "housing-finance",
] as const;

const discoveredSchemeSchema = z.object({
  name: z.string().trim().min(4).max(180),
  description: z.string().trim().min(20).max(1600),
  department: z.string().trim().min(3).max(180),
  government_level: z.enum(["Central", "State", "District", "Local"]),
  state_coverage: z.string().trim().min(2).max(80).default("All India"),
  district_coverage: z.string().trim().min(2).max(180).default("All Districts"),
  category: z.enum([
    "scholarships",
    "employment-skills",
    "women-child",
    "senior-citizens",
    "farmers",
    "healthcare",
    "disability",
    "housing-finance",
  ]),
  target_beneficiaries: z.array(z.string().trim().min(1).max(80)).max(8).default([]),
  min_age: z.number().int().min(0).max(120).nullable().default(null),
  max_age: z.number().int().min(0).max(120).nullable().default(null),
  gender_requirement: z.enum(["Any", "Female", "Male", "Other"]).default("Any"),
  income_limit_inr: z.number().int().min(0).max(100_000_000).nullable().default(null),
  income_requirement_text: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .default("Check official portal"),
  education_requirement: z.string().trim().min(1).max(120).default("Any"),
  occupation_requirement: z.string().trim().min(1).max(120).default("Any"),
  social_category_requirement: z.string().trim().min(1).max(120).default("All"),
  disability_requirement: z.string().trim().min(1).max(120).default("None"),
  other_eligibility: z.array(z.string().trim().min(1).max(240)).max(8).default([]),
  benefits: z.array(z.string().trim().min(1).max(240)).min(1).max(8),
  financial_assistance: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .default("Check official portal"),
  opening_date: z.string().trim().max(80).default("Ongoing"),
  deadline: z.string().trim().max(80).default("Check official portal"),
  required_documents: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        issuingAuthority: z.string().trim().min(2).max(120).default("Relevant Authority"),
        mandatory: z.boolean().default(true),
        notes: z.string().trim().max(240).optional(),
      })
    )
    .max(10)
    .default([]),
  application_steps: z.array(z.string().trim().min(4).max(300)).max(10).default([]),
  official_url: z.string().trim().min(10).max(400),
  official_source: z.string().trim().min(3).max(180),
  status: z.enum(["active", "upcoming"]).default("active"),
});

export interface AutoSchemeDiscoveryResult {
  ok: boolean;
  status: "completed" | "skipped" | "failed";
  reason?: string;
  checkedAt: string;
  candidatesFound: number;
  addedCount: number;
  skippedDuplicates: number;
  rejectedInvalid: number;
  addedSchemes: Array<{
    scheme_id: string;
    name: string;
    category: SchemeCategorySlug;
    government_level: Scheme["government_level"];
    state_coverage: string;
  }>;
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "of",
  "to",
  "in",
  "on",
  "under",
  "with",
  "scheme",
  "yojana",
  "pradhan",
  "mantri",
  "mission",
  "national",
  "state",
  "government",
  "india",
  "indian",
  "program",
  "programme",
  "card",
  "portal",
  "fund",
  "grant",
]);

let lastAttemptTimestamp = 0;
let discoveryInFlight: Promise<AutoSchemeDiscoveryResult> | null = null;

function getPersistedLastRunTimestamp(): number {
  try {
    const runs = listMaintenanceRuns(25);
    for (const run of runs) {
      if (
        run.summary?.autoDiscoveryCheck === true ||
        run.triggered_by === "cron:discover_schemes" ||
        run.triggered_by === "background:daily_check"
      ) {
        const ts = Date.parse(run.created_at);
        if (Number.isFinite(ts) && ts > 0) return ts;
      }
    }
  } catch {
    // ignore storage lookup errors and fall back to in-memory timestamp
  }
  return 0;
}

function getEffectiveLastAttemptTimestamp(): number {
  return Math.max(lastAttemptTimestamp, getPersistedLastRunTimestamp());
}

function isOfficialIndianGovUrl(rawUrl: string): boolean {
  if (!isSafeHttpUrl(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "gov.in" ||
      host.endsWith(".gov.in") ||
      host === "nic.in" ||
      host.endsWith(".nic.in") ||
      host === "myscheme.gov.in" ||
      host === "pib.gov.in" ||
      host === "india.gov.in"
    );
  } catch {
    return false;
  }
}

function normalizeUrlKey(rawUrl: string | null | undefined): string {
  if (!rawUrl) return "";
  try {
    const parsed = new URL(rawUrl.trim());
    return `${parsed.hostname.toLowerCase().replace(/^www\./, "")}${parsed.pathname.replace(/\/+$/, "").toLowerCase()}`;
  } catch {
    return "";
  }
}

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function tokenizeName(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

function isDuplicateScheme(
  candidateName: string,
  candidateSlug: string,
  candidateUrl: string,
  existing: Scheme[]
): boolean {
  const normName = candidateName.trim().toLowerCase();
  const normUrl = normalizeUrlKey(candidateUrl);
  const candidateTokens = new Set(tokenizeName(candidateName));

  for (const s of existing) {
    const existingName = s.name.trim().toLowerCase();
    if (existingName === normName) return true;
    if (s.slug.toLowerCase() === candidateSlug.toLowerCase()) return true;
    if (normUrl && normalizeUrlKey(s.official_url) === normUrl) return true;

    if (candidateTokens.size >= 2) {
      const existingTokens = tokenizeName(s.name);
      if (existingTokens.length >= 2) {
        let overlap = 0;
        for (const token of existingTokens) {
          if (candidateTokens.has(token)) overlap += 1;
        }
        const ratio = overlap / Math.min(candidateTokens.size, existingTokens.length);
        if (ratio >= 0.85) return true;
      }
    }
  }
  return false;
}

function extractJsonArray(text: string): unknown[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const start = candidate.indexOf("[");
  const end = candidate.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];

  const parsed = JSON.parse(candidate.slice(start, end + 1));
  return Array.isArray(parsed) ? parsed : [];
}

function buildUniqueSchemeId(slug: string): string {
  const prefix = slug
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase()
    .slice(0, 12) || "SCHEME";
  const hash = crypto
    .createHash("sha256")
    .update(`${slug}:${Date.now()}:${crypto.randomUUID()}`)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  return `AUTO-${prefix}-${hash}`;
}

export async function runAutoSchemeDiscovery(options?: {
  force?: boolean;
  triggeredBy?: string;
}): Promise<AutoSchemeDiscoveryResult> {
  const checkedAt = new Date().toISOString();
  const force = Boolean(options?.force);
  const triggeredBy = options?.triggeredBy || "hidden_auto_updater";

  const lastRun = getEffectiveLastAttemptTimestamp();
  if (!force && lastRun > 0 && Date.now() - lastRun < MIN_COOLDOWN_MS) {
    lastAttemptTimestamp = lastRun;
    return {
      ok: true,
      status: "skipped",
      reason: "cooldown_active",
      checkedAt,
      candidatesFound: 0,
      addedCount: 0,
      skippedDuplicates: 0,
      rejectedInvalid: 0,
      addedSchemes: [],
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: true,
      status: "skipped",
      reason: "GEMINI_API_KEY not configured",
      checkedAt,
      candidatesFound: 0,
      addedCount: 0,
      skippedDuplicates: 0,
      rejectedInvalid: 0,
      addedSchemes: [],
    };
  }

  if (discoveryInFlight) {
    return discoveryInFlight;
  }

  lastAttemptTimestamp = Date.now();

  discoveryInFlight = (async (): Promise<AutoSchemeDiscoveryResult> => {
    try {
      const existing = listSchemes();
      const existingNames = existing.map((s) => s.name).slice(0, 250);
      const todayIso = checkedAt.slice(0, 10);

      const prompt = [
        `Today is ${todayIso}. Search official Indian government sources (pib.gov.in, myscheme.gov.in, india.gov.in, and official *.gov.in / *.nic.in ministries) for newly launched or recently introduced Central or State government citizen welfare schemes in India that are NOT already in our list below.`,
        "",
        "STRICT RULES:",
        `- Return ONLY a JSON array (up to ${MAX_NEW_PER_RUN} schemes). If no genuinely new official scheme is found, return [].`,
        "- Every official_url MUST be a real HTTPS URL on an official .gov.in or .nic.in domain found via search.",
        "- Never invent, exaggerate, or include schemes already listed below.",
        `- Choose category strictly from: ${ALLOWED_CATEGORIES.join(", ")}.`,
        "- For Central schemes set government_level to \"Central\", state_coverage to \"All India\", and district_coverage to \"All Districts\".",
        "- For State schemes set government_level to \"State\" and state_coverage to the exact Indian state/UT name.",
        "",
        "JSON object keys for each item:",
        "{ name, description, department, government_level, state_coverage, district_coverage, category, target_beneficiaries, min_age, max_age, gender_requirement, income_limit_inr, income_requirement_text, education_requirement, occupation_requirement, social_category_requirement, disability_requirement, other_eligibility, benefits, financial_assistance, opening_date, deadline, required_documents: [{ name, issuingAuthority, mandatory, notes }], application_steps, official_url, official_source, status }",
        "",
        "Existing schemes already on GovtConnect (DO NOT duplicate):",
        existingNames.map((n) => `- ${n}`).join("\n"),
      ].join("\n");

      const interaction = await ai.interactions.create({
        model: DISCOVERY_MODEL,
        input: prompt,
        tools: [{ type: "google_search" }],
        store: false,
      });

      const rawText = interaction.output_text || "";
      const rawCandidates = extractJsonArray(rawText);

      // Extract grounded URLs returned by search for stricter verification when present
      const citedHosts = new Set<string>();
      for (const step of interaction.steps ?? []) {
        if (step.type === "model_output") {
          for (const block of step.content ?? []) {
            if (block.type === "text") {
              for (const ann of block.annotations ?? []) {
                if (ann.type === "url_citation" && ann.url) {
                  try {
                    citedHosts.add(new URL(ann.url).hostname.toLowerCase());
                  } catch {
                    // ignore malformed citation URL
                  }
                }
              }
            }
          }
        }
      }

      let addedCount = 0;
      let skippedDuplicates = 0;
      let rejectedInvalid = 0;
      const addedSchemes: AutoSchemeDiscoveryResult["addedSchemes"] = [];
      const currentCatalog = [...existing];

      for (const rawItem of rawCandidates.slice(0, MAX_NEW_PER_RUN * 2)) {
        if (addedCount >= MAX_NEW_PER_RUN) break;

        const parsed = discoveredSchemeSchema.safeParse(rawItem);
        if (!parsed.success) {
          rejectedInvalid += 1;
          continue;
        }

        const item = parsed.data;
        if (!isOfficialIndianGovUrl(item.official_url)) {
          rejectedInvalid += 1;
          continue;
        }

        if (
          item.min_age !== null &&
          item.max_age !== null &&
          item.min_age > item.max_age
        ) {
          rejectedInvalid += 1;
          continue;
        }

        // If Google Search returned citations, ensure the host is grounded or a trusted umbrella gov portal
        if (citedHosts.size > 0) {
          const itemHost = new URL(item.official_url).hostname.toLowerCase();
          const baseDomainMatch = Array.from(citedHosts).some(
            (cited) =>
              cited === itemHost ||
              cited.endsWith(`.${itemHost}`) ||
              itemHost.endsWith(`.${cited}`)
          );
          const isUmbrellaPortal =
            itemHost === "myscheme.gov.in" ||
            itemHost === "india.gov.in" ||
            itemHost === "pib.gov.in";
          if (!baseDomainMatch && !isUmbrellaPortal) {
            rejectedInvalid += 1;
            continue;
          }
        }

        const baseSlug = slugifyName(item.name);
        if (!baseSlug || baseSlug.length < 3) {
          rejectedInvalid += 1;
          continue;
        }

        if (isDuplicateScheme(item.name, baseSlug, item.official_url, currentCatalog)) {
          skippedDuplicates += 1;
          continue;
        }

        const normalizedState =
          item.government_level === "Central" ? "All India" : item.state_coverage;
        const normalizedDistrict =
          item.government_level === "Central"
            ? "All Districts"
            : item.district_coverage;
        const schemeId = buildUniqueSchemeId(baseSlug);

        const created = createScheme({
          scheme_id: schemeId,
          slug: baseSlug,
          name: item.name,
          description: item.description,
          department: item.department,
          government_level: item.government_level,
          state_coverage: normalizedState,
          district_coverage: normalizedDistrict,
          category: item.category,
          target_beneficiaries: item.target_beneficiaries,
          min_age: item.min_age,
          max_age: item.max_age,
          gender_requirement: item.gender_requirement,
          income_limit_inr: item.income_limit_inr,
          income_requirement_text: item.income_requirement_text,
          education_requirement: item.education_requirement,
          occupation_requirement: item.occupation_requirement,
          social_category_requirement: item.social_category_requirement,
          disability_requirement: item.disability_requirement,
          other_eligibility: item.other_eligibility,
          benefits: item.benefits,
          financial_assistance: item.financial_assistance,
          opening_date: item.opening_date,
          deadline: item.deadline,
          required_documents: item.required_documents,
          application_steps: item.application_steps,
          official_url: item.official_url,
          official_source: item.official_source,
          verification_status: "needs_review",
          is_demonstration_data: false,
          last_verified_date: todayIso,
          status: item.status,
        });

        currentCatalog.push(created);
        addedCount += 1;
        addedSchemes.push({
          scheme_id: created.scheme_id,
          name: created.name,
          category: created.category,
          government_level: created.government_level,
          state_coverage: created.state_coverage,
        });
      }

      recordMaintenanceRun({
        run_type: "cron_sweep",
        triggered_by: triggeredBy,
        status: "completed",
        summary: {
          autoDiscoveryCheck: true,
          linksChecked: 0,
          brokenLinks: 0,
          catalogIssues: 0,
          expiredDeadlines: 0,
          autoAddedSchemes: addedCount,
          autoSkippedDuplicates: skippedDuplicates,
          autoRejectedInvalid: rejectedInvalid,
          addedSchemeIds: addedSchemes.map((s) => s.scheme_id),
        },
      });

      return {
        ok: true,
        status: "completed",
        checkedAt,
        candidatesFound: rawCandidates.length,
        addedCount,
        skippedDuplicates,
        rejectedInvalid,
        addedSchemes,
      };
    } catch {
      return {
        ok: false,
        status: "failed",
        reason: "auto_discovery_error",
        checkedAt,
        candidatesFound: 0,
        addedCount: 0,
        skippedDuplicates: 0,
        rejectedInvalid: 0,
        addedSchemes: [],
      };
    } finally {
      discoveryInFlight = null;
    }
  })();

  return discoveryInFlight;
}

/**
 * Quietly triggers a daily background discovery check without delaying responses
 * or changing any visible UI on the website.
 */
export function maybeTriggerBackgroundSchemeDiscovery(): void {
  if (!process.env.GEMINI_API_KEY?.trim()) return;
  if (discoveryInFlight) return;
  const lastRun = getEffectiveLastAttemptTimestamp();
  if (lastRun > 0 && Date.now() - lastRun < MIN_COOLDOWN_MS) {
    lastAttemptTimestamp = lastRun;
    return;
  }
  void runAutoSchemeDiscovery({
    force: false,
    triggeredBy: "background:daily_check",
  });
}
