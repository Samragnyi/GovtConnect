import crypto from "node:crypto";
import {
  decryptSensitive,
  encryptSensitive,
  generateOtpCode,
  hashChallengeCode,
  hashPassword,
  verifyChallengeCodeHash,
} from "@/lib/crypto";
import {
  normalizeMobileNumber,
  parseAuthIdentifier,
  sanitizeExternalUrl,
} from "@/lib/validation";
import { SEED_SCHEMES, SEED_SERVICE_CENTERS } from "@/lib/seed-data";
import {
  SEED_DISCOVERY_CATEGORIES,
  type SeedDiscoveryCategory,
} from "@/lib/constants/discovery-categories";
import type {
  ApplicationStage,
  DiscoveryCategory,
  EligibilityInput,
  EligibilityResult,
  FeedbackTicket,
  ReminderItem,
  SavedEligibilityAssessment,
  SavedSchemeItem,
  Scheme,
  SchemeApplication,
  ServiceCenter,
  User,
  UserProfile,
  UserRole,
  VerificationLog,
} from "@/lib/types";

export interface MemorySchemeFilterParams {
  q?: string;
  state?: string;
  category?: string;
  level?: string;
  gender?: string;
  occupation?: string;
  education?: string;
  maxIncome?: number | null;
  age?: number | null;
  verification?: string;
  status?: string;
}

export interface MemorySchemaMigrationRecord {
  version: string;
  description: string;
  applied_at: string;
}

export interface MemoryLinkHealthCheckRecord {
  id: string;
  target_type: "scheme" | "service_center";
  target_id: string;
  target_name: string;
  url: string;
  http_status: number | null;
  health_status:
    | "healthy"
    | "redirect"
    | "broken"
    | "timeout"
    | "blocked_unsafe"
    | "missing_url";
  latency_ms: number | null;
  error_summary: string | null;
  checked_at: string;
}

export interface MemoryMonitoringEventRecord {
  id: number;
  category: "error" | "performance" | "security";
  severity: "info" | "warn" | "error" | "critical";
  route: string;
  metric_name: string | null;
  metric_value: number | null;
  message: string;
  context: Record<string, unknown>;
  created_at: string;
}

export interface MemoryMaintenanceRunRecord {
  id: string;
  run_type: "link_check" | "catalog_audit" | "cron_sweep" | "backup_export";
  triggered_by: string;
  summary: Record<string, unknown>;
  status: "completed" | "partial" | "failed";
  created_at: string;
}

interface StoredUser extends User {
  password_hash: string;
}

interface StoredSession {
  id: string;
  user_id: string;
  expires_at: string;
  created_at: string;
}

interface StoredProfile extends Omit<UserProfile, "household_context_note"> {
  encrypted_sensitive_notes: string;
}

interface StoredAuthChallenge {
  id: string;
  user_id: string | null;
  identifier: string;
  channel: "email" | "mobile";
  purpose: "login_otp" | "password_reset";
  code_hash: string;
  attempts: number;
  expires_at: string;
  consumed_at: string | null;
  created_at: string;
}

interface MemoryStoreState {
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
  categories: DiscoveryCategory[];
  users: StoredUser[];
  sessions: StoredSession[];
  profiles: Map<string, StoredProfile>;
  savedSchemes: SavedSchemeItem[];
  applications: SchemeApplication[];
  documentProgress: Map<string, boolean>;
  reminders: ReminderItem[];
  feedbackTickets: FeedbackTicket[];
  verificationLogs: VerificationLog[];
  authChallenges: StoredAuthChallenge[];
  eligibilityAssessments: SavedEligibilityAssessment[];
  linkHealthChecks: MemoryLinkHealthCheckRecord[];
  monitoringEvents: MemoryMonitoringEventRecord[];
  monitoringSeq: number;
  maintenanceRuns: MemoryMaintenanceRunRecord[];
  analyticsEvents: Array<{ event_type: string; metadata: string; created_at: string }>;
  migrations: MemorySchemaMigrationRecord[];
}

const globalForMemDb = globalThis as unknown as {
  __govtconnect_mem_store?: MemoryStoreState;
};

function getMemoryStore(): MemoryStoreState {
  if (globalForMemDb.__govtconnect_mem_store) {
    return globalForMemDb.__govtconnect_mem_store;
  }

  const now = new Date().toISOString();

  const schemes: Scheme[] = SEED_SCHEMES.map((s) => ({
    ...s,
    id: crypto.randomUUID(),
    official_url: sanitizeExternalUrl(s.official_url),
    created_at: now,
    updated_at: now,
  }));

  const serviceCenters: ServiceCenter[] = SEED_SERVICE_CENTERS.map((sc) => ({
    ...sc,
    id: crypto.randomUUID(),
    official_url: sanitizeExternalUrl(sc.official_url),
  }));

  const categories: DiscoveryCategory[] = SEED_DISCOVERY_CATEGORIES.map((c) => ({
    ...c,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  }));

  const demoPassHash = hashPassword("DemoPass@2026");
  const demoUsers: StoredUser[] = [
    {
      id: "demo-citizen-001",
      email: "citizen@govtconnect.demo",
      mobile_number: "9830000001",
      full_name: "Ananya Sen (Demo Citizen)",
      password_hash: demoPassHash,
      role: "citizen" as UserRole,
      preferred_language: "en",
      contact_verified: true,
      onboarding_completed: true,
      consent_accepted: true,
      consent_accepted_at: now,
      privacy_policy_accepted_at: now,
      terms_accepted_at: now,
      optional_data_consent: true,
      created_at: now,
    },
    {
      id: "demo-verifier-001",
      email: "verifier@govtconnect.demo",
      mobile_number: null,
      full_name: "Subhajit Roy (Content Verifier)",
      password_hash: demoPassHash,
      role: "verifier" as UserRole,
      preferred_language: "en",
      contact_verified: true,
      onboarding_completed: true,
      consent_accepted: true,
      consent_accepted_at: now,
      privacy_policy_accepted_at: now,
      terms_accepted_at: now,
      optional_data_consent: true,
      created_at: now,
    },
    {
      id: "demo-admin-001",
      email: "admin@govtconnect.demo",
      mobile_number: null,
      full_name: "GovtConnect Platform Admin",
      password_hash: demoPassHash,
      role: "admin" as UserRole,
      preferred_language: "en",
      contact_verified: true,
      onboarding_completed: true,
      consent_accepted: true,
      consent_accepted_at: now,
      privacy_policy_accepted_at: now,
      terms_accepted_at: now,
      optional_data_consent: true,
      created_at: now,
    },
  ];

  const profiles = new Map<string, StoredProfile>();
  profiles.set("demo-citizen-001", {
    user_id: "demo-citizen-001",
    age: 20,
    date_of_birth: "",
    gender: "female",
    marital_status: "",
    state: "West Bengal",
    district: "Kolkata",
    residence_type: "urban",
    occupation: "Student",
    education_level: "Undergraduate (UG)",
    annual_income_inr: 110000,
    income_range: "",
    income_category: "",
    social_category: "General",
    has_disability: false,
    disability_percentage: null,
    is_student: true,
    is_farmer: false,
    is_entrepreneur: false,
    encrypted_sensitive_notes: encryptSensitive(
      "First-generation college undergraduate exploring scholarships."
    ),
    updated_at: now,
  });

  const store: MemoryStoreState = {
    schemes,
    serviceCenters,
    categories,
    users: demoUsers,
    sessions: [],
    profiles,
    savedSchemes: [
      {
        id: crypto.randomUUID(),
        user_id: "demo-citizen-001",
        scheme_id: "WB-HED-SVMCM-002",
        notes: "Prepare BDO income certificate before semester renewal.",
        created_at: now,
      },
    ],
    applications: [
      {
        id: crypto.randomUUID(),
        user_id: "demo-citizen-001",
        scheme_id: "WB-HED-SVMCM-002",
        stage: "documents_ready",
        reference_note: "College verification pending signature",
        applied_date: null,
        next_action: "Upload attested marksheet & income certificate on SVMCM portal",
        updated_at: now,
      },
    ],
    documentProgress: new Map<string, boolean>(),
    reminders: [
      {
        id: crypto.randomUUID(),
        user_id: "demo-citizen-001",
        scheme_id: "WB-HED-SVMCM-002",
        title: "Check SVMCM Renewal Window",
        message:
          "Verify annual application opening dates on svmcm.wbhed.gov.in and keep income certificate ready.",
        due_date: "2026-12-20",
        is_read: false,
        created_at: now,
      },
    ],
    feedbackTickets: [
      {
        id: crypto.randomUUID(),
        user_id: "demo-citizen-001",
        ticket_type: "scheme_correction",
        scheme_id: "WB-KOL-MUNICIPAL-SKILL-016",
        subject: "Verify Kolkata DUDA micro-grant ward schedule",
        description:
          "Requesting verification of current municipal ward schedule and official link for Kolkata urban livelihood self-help group micro-grants.",
        contact_email: "citizen@govtconnect.demo",
        status: "open",
        resolution_note: null,
        created_at: now,
      },
    ],
    verificationLogs: [
      {
        id: crypto.randomUUID(),
        scheme_id: "WB-WCD-KANYASHREE-001",
        verifier_id: "demo-verifier-001",
        verifier_name: "Subhajit Roy (Content Verifier)",
        previous_status: "unverified",
        new_status: "demo_sample",
        notes:
          "Structured reference seeded from official department overview; marked demonstration sample until live API integration.",
        verified_at: now,
      },
    ],
    authChallenges: [],
    eligibilityAssessments: [],
    linkHealthChecks: [],
    monitoringEvents: [],
    monitoringSeq: 0,
    maintenanceRuns: [],
    analyticsEvents: [],
    migrations: [
      {
        version: "0001_initial_sqlite_schema",
        description: "Baseline citizen, scheme, profile, and application schema",
        applied_at: now,
      },
      {
        version: "0002_auth_challenges_and_assessments",
        description: "OTP verification challenges, password reset tokens, and saved assessments",
        applied_at: now,
      },
      {
        version: "0003_maintenance_monitoring_tables",
        description:
          "Automated broken link checking, Web Vitals/error telemetry, and maintenance run audits",
        applied_at: now,
      },
    ],
  };

  globalForMemDb.__govtconnect_mem_store = store;
  return store;
}

function stripUserPassword(user: StoredUser): User {
  const { password_hash: _pw, ...publicUser } = user;
  void _pw;
  return { ...publicUser };
}

export const memDb = {
  listSchemes(filters: MemorySchemeFilterParams = {}): Scheme[] {
    let schemes = [...getMemoryStore().schemes].sort((a, b) => {
      if (a.is_demonstration_data !== b.is_demonstration_data) {
        return Number(a.is_demonstration_data) - Number(b.is_demonstration_data);
      }
      return a.name.localeCompare(b.name);
    });

    if (filters.q && filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      schemes = schemes.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.scheme_id.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.target_beneficiaries.some((b) => b.toLowerCase().includes(q)) ||
          s.benefits.some((b) => b.toLowerCase().includes(q))
      );
    }

    if (filters.state && filters.state !== "All") {
      schemes = schemes.filter(
        (s) =>
          s.state_coverage === "All India" ||
          s.state_coverage.toLowerCase() === filters.state!.toLowerCase()
      );
    }
    if (filters.category && filters.category !== "All") {
      schemes = schemes.filter((s) => s.category === filters.category);
    }
    if (filters.level && filters.level !== "All") {
      schemes = schemes.filter((s) => s.government_level === filters.level);
    }
    if (filters.gender && filters.gender !== "Any" && filters.gender !== "All") {
      schemes = schemes.filter(
        (s) =>
          s.gender_requirement === "Any" ||
          s.gender_requirement.toLowerCase() === filters.gender!.toLowerCase()
      );
    }
    if (filters.occupation && filters.occupation !== "All") {
      const occ = filters.occupation.toLowerCase();
      schemes = schemes.filter(
        (s) =>
          s.occupation_requirement === "Any" ||
          s.occupation_requirement.toLowerCase().includes(occ) ||
          occ.includes(s.occupation_requirement.toLowerCase())
      );
    }
    if (filters.education && filters.education !== "All") {
      const edu = filters.education.toLowerCase();
      schemes = schemes.filter(
        (s) =>
          s.education_requirement === "Any" ||
          s.education_requirement.toLowerCase().includes(edu)
      );
    }
    if (filters.age !== undefined && filters.age !== null && !Number.isNaN(filters.age)) {
      const age = filters.age;
      schemes = schemes.filter(
        (s) =>
          (s.min_age === null || age >= s.min_age) &&
          (s.max_age === null || age <= s.max_age)
      );
    }
    if (
      filters.maxIncome !== undefined &&
      filters.maxIncome !== null &&
      !Number.isNaN(filters.maxIncome)
    ) {
      const inc = filters.maxIncome;
      schemes = schemes.filter(
        (s) => s.income_limit_inr === null || inc <= s.income_limit_inr
      );
    }
    if (filters.verification && filters.verification !== "All") {
      schemes = schemes.filter((s) => s.verification_status === filters.verification);
    }
    if (filters.status && filters.status !== "All") {
      schemes = schemes.filter((s) => s.status === filters.status);
    }

    return schemes;
  },

  getSchemeBySlugOrId(slugOrId: string): Scheme | null {
    const normalized =
      slugOrId === "lakshmir-bhandar-west-bengal"
        ? "annapurna-bhandar-west-bengal"
        : slugOrId;
    return (
      getMemoryStore().schemes.find(
        (s) => s.slug === normalized || s.scheme_id === normalized || s.id === normalized
      ) ?? null
    );
  },

  createScheme(input: Omit<Scheme, "id" | "created_at" | "updated_at">): Scheme {
    const now = new Date().toISOString();
    const item: Scheme = {
      ...input,
      id: crypto.randomUUID(),
      official_url: sanitizeExternalUrl(input.official_url),
      created_at: now,
      updated_at: now,
    };
    getMemoryStore().schemes.push(item);
    return item;
  },

  updateScheme(
    schemeId: string,
    patch: Partial<Omit<Scheme, "id" | "scheme_id" | "created_at" | "updated_at">>
  ): Scheme | null {
    const store = getMemoryStore();
    const idx = store.schemes.findIndex(
      (s) => s.scheme_id === schemeId || s.slug === schemeId || s.id === schemeId
    );
    if (idx === -1) return null;
    const updated: Scheme = {
      ...store.schemes[idx],
      ...patch,
      official_url: sanitizeExternalUrl(
        patch.official_url !== undefined ? patch.official_url : store.schemes[idx].official_url
      ),
      updated_at: new Date().toISOString(),
    };
    store.schemes[idx] = updated;
    return updated;
  },

  deleteScheme(schemeId: string): boolean {
    const store = getMemoryStore();
    const before = store.schemes.length;
    store.schemes = store.schemes.filter((s) => s.scheme_id !== schemeId);
    return store.schemes.length < before;
  },

  findUserByEmail(email: string): (User & { password_hash: string }) | null {
    const clean = email.trim().toLowerCase();
    if (!clean) return null;
    return (
      getMemoryStore().users.find(
        (u) => u.email && u.email.trim().toLowerCase() === clean
      ) ?? null
    );
  },

  findUserByMobile(mobile: string): (User & { password_hash: string }) | null {
    const normalized = normalizeMobileNumber(mobile);
    if (!normalized) return null;
    return (
      getMemoryStore().users.find((u) => u.mobile_number === normalized) ?? null
    );
  },

  findUserByIdentifier(identifier: string): (User & { password_hash: string }) | null {
    const parsed = parseAuthIdentifier(identifier);
    if (!parsed.valid) return null;
    return parsed.type === "email"
      ? memDb.findUserByEmail(parsed.normalized)
      : memDb.findUserByMobile(parsed.normalized);
  },

  findUserById(userId: string): User | null {
    const user = getMemoryStore().users.find((u) => u.id === userId);
    return user ? stripUserPassword(user) : null;
  },

  createUser(params: {
    email?: string | null;
    mobile_number?: string | null;
    full_name: string;
    password: string;
    preferred_language?: "en" | "hi" | "bn";
    contact_verified?: boolean;
    consent_accepted: boolean;
    optional_data_consent?: boolean;
  }): User {
    const store = getMemoryStore();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const cleanEmail = params.email ? params.email.trim().toLowerCase() : null;
    const cleanMobile = params.mobile_number
      ? normalizeMobileNumber(params.mobile_number)
      : null;

    if (cleanEmail && store.users.some((u) => u.email?.toLowerCase() === cleanEmail)) {
      throw new Error("Email already registered");
    }
    if (cleanMobile && store.users.some((u) => u.mobile_number === cleanMobile)) {
      throw new Error("Mobile already registered");
    }

    const lang =
      params.preferred_language === "hi" || params.preferred_language === "bn"
        ? params.preferred_language
        : "en";

    const newUser: StoredUser = {
      id,
      email: cleanEmail || null,
      mobile_number: cleanMobile || null,
      full_name: params.full_name.trim(),
      password_hash: hashPassword(params.password),
      role: "citizen",
      preferred_language: lang,
      contact_verified: params.contact_verified ?? false,
      onboarding_completed: false,
      consent_accepted: params.consent_accepted,
      consent_accepted_at: params.consent_accepted ? now : null,
      privacy_policy_accepted_at: params.consent_accepted ? now : null,
      terms_accepted_at: params.consent_accepted ? now : null,
      optional_data_consent: params.optional_data_consent ?? true,
      created_at: now,
    };
    store.users.push(newUser);
    store.profiles.set(id, {
      user_id: id,
      age: null,
      date_of_birth: "",
      gender: "",
      marital_status: "",
      state: "",
      district: "",
      residence_type: "",
      occupation: "",
      education_level: "",
      annual_income_inr: null,
      income_range: "",
      income_category: "",
      social_category: "",
      has_disability: false,
      disability_percentage: null,
      is_student: false,
      is_farmer: false,
      is_entrepreneur: false,
      encrypted_sensitive_notes: "",
      updated_at: now,
    });
    return stripUserPassword(newUser);
  },

  markUserContactVerified(userId: string): User | null {
    const user = getMemoryStore().users.find((u) => u.id === userId);
    if (!user) return null;
    user.contact_verified = true;
    return stripUserPassword(user);
  },

  updateUserSettings(
    userId: string,
    updates: {
      full_name?: string;
      preferred_language?: "en" | "hi" | "bn";
      onboarding_completed?: boolean;
      optional_data_consent?: boolean;
      consent_accepted?: boolean;
    }
  ): User | null {
    const user = getMemoryStore().users.find((u) => u.id === userId);
    if (!user) return null;
    const now = new Date().toISOString();
    if (updates.full_name !== undefined) user.full_name = updates.full_name.trim();
    if (updates.preferred_language !== undefined) {
      user.preferred_language = updates.preferred_language;
    }
    if (updates.onboarding_completed !== undefined) {
      user.onboarding_completed = updates.onboarding_completed;
    }
    if (updates.optional_data_consent !== undefined) {
      user.optional_data_consent = updates.optional_data_consent;
    }
    if (updates.consent_accepted !== undefined) {
      user.consent_accepted = updates.consent_accepted;
      if (updates.consent_accepted) {
        user.consent_accepted_at = now;
        user.privacy_policy_accepted_at = now;
        user.terms_accepted_at = now;
      }
    }
    return stripUserPassword(user);
  },

  updateUserPassword(userId: string, newPassword: string): boolean {
    const store = getMemoryStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return false;
    user.password_hash = hashPassword(newPassword);
    store.sessions = store.sessions.filter((s) => s.user_id !== userId);
    return true;
  },

  createAuthChallenge(params: {
    userId: string | null;
    identifier: string;
    channel: "email" | "mobile";
    purpose: "login_otp" | "password_reset";
  }): { ok: true; code: string; expiresAt: string } | { ok: false; error: string } {
    const store = getMemoryStore();
    const cleanId = params.identifier.trim().toLowerCase();
    const cutoff = Date.now() - 10 * 60 * 1000;
    const recentCount = store.authChallenges.filter(
      (c) =>
        c.identifier === cleanId &&
        c.purpose === params.purpose &&
        new Date(c.created_at).getTime() >= cutoff
    ).length;

    if (recentCount >= 5) {
      return {
        ok: false,
        error:
          "Too many verification codes requested recently. Please wait a few minutes and try again.",
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    const code = generateOtpCode();
    const codeHash = hashChallengeCode(code, cleanId, params.purpose);

    for (const c of store.authChallenges) {
      if (c.identifier === cleanId && c.purpose === params.purpose && !c.consumed_at) {
        c.consumed_at = nowIso;
      }
    }

    store.authChallenges.push({
      id: crypto.randomUUID(),
      user_id: params.userId,
      identifier: cleanId,
      channel: params.channel,
      purpose: params.purpose,
      code_hash: codeHash,
      attempts: 0,
      expires_at: expiresAt,
      consumed_at: null,
      created_at: nowIso,
    });

    return { ok: true, code, expiresAt };
  },

  verifyAndConsumeAuthChallenge(params: {
    identifier: string;
    purpose: "login_otp" | "password_reset";
    code: string;
  }): { ok: true; userId: string | null } | { ok: false; error: string } {
    const store = getMemoryStore();
    const cleanId = params.identifier.trim().toLowerCase();
    const row = [...store.authChallenges]
      .reverse()
      .find(
        (c) =>
          c.identifier === cleanId &&
          c.purpose === params.purpose &&
          c.consumed_at === null
      );

    if (!row) {
      return {
        ok: false,
        error: "No active verification code found. Please request a new code.",
      };
    }

    if (new Date(row.expires_at).getTime() < Date.now()) {
      row.consumed_at = new Date().toISOString();
      return {
        ok: false,
        error: "This verification code has expired. Please request a fresh code.",
      };
    }

    if (row.attempts >= 5) {
      return {
        ok: false,
        error: "Maximum verification attempts exceeded. Please request a new code.",
      };
    }

    const matched = verifyChallengeCodeHash(
      params.code,
      cleanId,
      params.purpose,
      row.code_hash
    );

    if (!matched) {
      row.attempts += 1;
      const remaining = Math.max(0, 5 - row.attempts);
      return {
        ok: false,
        error:
          remaining > 0
            ? `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
            : "Maximum verification attempts exceeded. Please request a new code.",
      };
    }

    row.consumed_at = new Date().toISOString();
    return { ok: true, userId: row.user_id };
  },

  createSession(userId: string): { id: string; expires_at: string } {
    const id = crypto.randomUUID();
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    getMemoryStore().sessions.push({
      id,
      user_id: userId,
      expires_at: expires,
      created_at: now.toISOString(),
    });
    return { id, expires_at: expires };
  },

  getUserBySessionId(sessionId: string): User | null {
    const store = getMemoryStore();
    const session = store.sessions.find((s) => s.id === sessionId);
    if (!session) return null;
    if (new Date(session.expires_at).getTime() < Date.now()) {
      store.sessions = store.sessions.filter((s) => s.id !== sessionId);
      return null;
    }
    const user = store.users.find((u) => u.id === session.user_id);
    return user ? stripUserPassword(user) : null;
  },

  deleteSession(sessionId: string): void {
    const store = getMemoryStore();
    store.sessions = store.sessions.filter((s) => s.id !== sessionId);
  },

  deleteUserAccount(userId: string): boolean {
    const store = getMemoryStore();
    const before = store.users.length;
    store.users = store.users.filter((u) => u.id !== userId);
    store.sessions = store.sessions.filter((s) => s.user_id !== userId);
    store.profiles.delete(userId);
    store.savedSchemes = store.savedSchemes.filter((s) => s.user_id !== userId);
    store.applications = store.applications.filter((a) => a.user_id !== userId);
    store.reminders = store.reminders.filter((r) => r.user_id !== userId);
    store.eligibilityAssessments = store.eligibilityAssessments.filter(
      (e) => e.user_id !== userId
    );
    return store.users.length < before;
  },

  getProfile(userId: string): UserProfile {
    const row = getMemoryStore().profiles.get(userId);
    if (!row) {
      return {
        user_id: userId,
        age: null,
        date_of_birth: "",
        gender: "",
        marital_status: "",
        state: "",
        district: "",
        residence_type: "",
        occupation: "",
        education_level: "",
        annual_income_inr: null,
        income_range: "",
        income_category: "",
        social_category: "",
        has_disability: false,
        disability_percentage: null,
        is_student: false,
        is_farmer: false,
        is_entrepreneur: false,
        household_context_note: "",
      };
    }
    const { encrypted_sensitive_notes, ...rest } = row;
    return {
      ...rest,
      household_context_note: decryptSensitive(encrypted_sensitive_notes),
    };
  },

  upsertProfile(userId: string, data: Partial<UserProfile>): UserProfile {
    const current = memDb.getProfile(userId);
    const merged = { ...current, ...data };
    const now = new Date().toISOString();
    getMemoryStore().profiles.set(userId, {
      user_id: userId,
      age: merged.age,
      date_of_birth: merged.date_of_birth || "",
      gender: merged.gender || "",
      marital_status: merged.marital_status || "",
      state: merged.state || "",
      district: merged.district || "",
      residence_type: merged.residence_type || "",
      occupation: merged.occupation || "",
      education_level: merged.education_level || "",
      annual_income_inr: merged.annual_income_inr,
      income_range: merged.income_range || "",
      income_category: merged.income_category || "",
      social_category: merged.social_category || "",
      has_disability: Boolean(merged.has_disability),
      disability_percentage: merged.disability_percentage,
      is_student: Boolean(merged.is_student),
      is_farmer: Boolean(merged.is_farmer),
      is_entrepreneur: Boolean(merged.is_entrepreneur),
      encrypted_sensitive_notes: encryptSensitive(merged.household_context_note || ""),
      updated_at: now,
    });
    return memDb.getProfile(userId);
  },

  listSavedSchemes(userId: string): SavedSchemeItem[] {
    const store = getMemoryStore();
    const schemeById = new Map(store.schemes.map((s) => [s.scheme_id, s]));
    return store.savedSchemes
      .filter((s) => s.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((s) => ({ ...s, scheme: schemeById.get(s.scheme_id) }));
  },

  toggleSavedScheme(
    userId: string,
    schemeId: string,
    notes?: string
  ): { saved: boolean } {
    const store = getMemoryStore();
    const existing = store.savedSchemes.find(
      (s) => s.user_id === userId && s.scheme_id === schemeId
    );
    if (existing && notes === undefined) {
      store.savedSchemes = store.savedSchemes.filter((s) => s.id !== existing.id);
      return { saved: false };
    }
    if (existing && notes !== undefined) {
      existing.notes = notes;
      return { saved: true };
    }
    store.savedSchemes.push({
      id: crypto.randomUUID(),
      user_id: userId,
      scheme_id: schemeId,
      notes: notes || "",
      created_at: new Date().toISOString(),
    });
    return { saved: true };
  },

  listApplications(userId: string): SchemeApplication[] {
    const store = getMemoryStore();
    const schemeById = new Map(store.schemes.map((s) => [s.scheme_id, s]));
    return store.applications
      .filter((a) => a.user_id === userId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((a) => ({ ...a, scheme: schemeById.get(a.scheme_id) }));
  },

  upsertApplication(params: {
    user_id: string;
    scheme_id: string;
    stage: ApplicationStage;
    reference_note?: string;
    applied_date?: string | null;
    next_action?: string;
  }): SchemeApplication {
    const store = getMemoryStore();
    const now = new Date().toISOString();
    const existing = store.applications.find(
      (a) => a.user_id === params.user_id && a.scheme_id === params.scheme_id
    );
    if (existing) {
      existing.stage = params.stage;
      existing.reference_note = params.reference_note || "";
      existing.applied_date = params.applied_date || null;
      existing.next_action = params.next_action || "";
      existing.updated_at = now;
      return {
        ...existing,
        scheme: memDb.getSchemeBySlugOrId(existing.scheme_id) ?? undefined,
      };
    }
    const created: SchemeApplication = {
      id: crypto.randomUUID(),
      user_id: params.user_id,
      scheme_id: params.scheme_id,
      stage: params.stage,
      reference_note: params.reference_note || "",
      applied_date: params.applied_date || null,
      next_action: params.next_action || "",
      updated_at: now,
    };
    store.applications.push(created);
    return {
      ...created,
      scheme: memDb.getSchemeBySlugOrId(created.scheme_id) ?? undefined,
    };
  },

  deleteApplication(userId: string, schemeId: string): boolean {
    const store = getMemoryStore();
    const before = store.applications.length;
    store.applications = store.applications.filter(
      (a) => !(a.user_id === userId && a.scheme_id === schemeId)
    );
    return store.applications.length < before;
  },

  getDocumentProgress(userId: string): Record<string, boolean> {
    const map: Record<string, boolean> = {};
    const prefix = `${userId}::`;
    for (const [key, val] of getMemoryStore().documentProgress.entries()) {
      if (key.startsWith(prefix)) {
        map[key.slice(prefix.length)] = val;
      }
    }
    return map;
  },

  setDocumentProgress(
    userId: string,
    schemeId: string,
    documentName: string,
    isReady: boolean
  ): void {
    getMemoryStore().documentProgress.set(
      `${userId}::${schemeId}::${documentName}`,
      isReady
    );
  },

  listReminders(userId: string): ReminderItem[] {
    const store = getMemoryStore();
    const schemeNameById = new Map(store.schemes.map((s) => [s.scheme_id, s.name]));
    return store.reminders
      .filter((r) => r.user_id === userId)
      .sort((a, b) => {
        if (a.is_read !== b.is_read) return Number(a.is_read) - Number(b.is_read);
        return b.created_at.localeCompare(a.created_at);
      })
      .map((r) => ({
        ...r,
        scheme_name: r.scheme_id ? schemeNameById.get(r.scheme_id) : undefined,
      }));
  },

  createReminder(params: {
    user_id: string;
    scheme_id?: string | null;
    title: string;
    message: string;
    due_date?: string | null;
  }): ReminderItem {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    getMemoryStore().reminders.push({
      id,
      user_id: params.user_id,
      scheme_id: params.scheme_id || null,
      title: params.title,
      message: params.message,
      due_date: params.due_date || null,
      is_read: false,
      created_at: now,
    });
    return memDb.listReminders(params.user_id).find((r) => r.id === id)!;
  },

  markReminderRead(userId: string, reminderId: string, isRead = true): void {
    const r = getMemoryStore().reminders.find(
      (item) => item.id === reminderId && item.user_id === userId
    );
    if (r) r.is_read = isRead;
  },

  deleteReminder(userId: string, reminderId: string): void {
    const store = getMemoryStore();
    store.reminders = store.reminders.filter(
      (r) => !(r.id === reminderId && r.user_id === userId)
    );
  },

  listServiceCenters(filters?: {
    state?: string;
    district?: string;
    q?: string;
  }): ServiceCenter[] {
    let items = [...getMemoryStore().serviceCenters].sort(
      (a, b) =>
        a.state.localeCompare(b.state) ||
        a.district.localeCompare(b.district) ||
        a.name.localeCompare(b.name)
    );
    if (filters?.state && filters.state !== "All") {
      items = items.filter((i) => i.state === "All India" || i.state === filters.state);
    }
    if (filters?.district && filters.district !== "All") {
      items = items.filter(
        (i) => i.district === "All Districts" || i.district === filters.district
      );
    }
    if (filters?.q && filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.service_type.toLowerCase().includes(q) ||
          i.district.toLowerCase().includes(q) ||
          i.address.toLowerCase().includes(q)
      );
    }
    return items;
  },

  listFeedbackTickets(userId?: string): FeedbackTicket[] {
    const rows = getMemoryStore().feedbackTickets;
    const filtered = userId ? rows.filter((t) => t.user_id === userId) : rows;
    return [...filtered].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  createFeedbackTicket(params: {
    user_id?: string | null;
    ticket_type: FeedbackTicket["ticket_type"];
    scheme_id?: string | null;
    subject: string;
    description: string;
    contact_email?: string | null;
  }): FeedbackTicket {
    const item: FeedbackTicket = {
      id: crypto.randomUUID(),
      user_id: params.user_id || null,
      ticket_type: params.ticket_type,
      scheme_id: params.scheme_id || null,
      subject: params.subject,
      description: params.description,
      contact_email: params.contact_email || null,
      status: "open",
      resolution_note: null,
      created_at: new Date().toISOString(),
    };
    getMemoryStore().feedbackTickets.push(item);
    return item;
  },

  updateFeedbackTicketStatus(
    ticketId: string,
    status: FeedbackTicket["status"],
    resolutionNote?: string
  ): void {
    const item = getMemoryStore().feedbackTickets.find((t) => t.id === ticketId);
    if (item) {
      item.status = status;
      item.resolution_note = resolutionNote || null;
    }
  },

  listVerificationLogs(schemeId?: string): VerificationLog[] {
    const logs = getMemoryStore().verificationLogs;
    const filtered = schemeId ? logs.filter((l) => l.scheme_id === schemeId) : logs;
    return [...filtered]
      .sort((a, b) => b.verified_at.localeCompare(a.verified_at))
      .slice(0, schemeId ? undefined : 50);
  },

  verifySchemeContent(params: {
    scheme_id: string;
    verifier_id: string;
    new_status: Scheme["verification_status"];
    scheme_status?: Scheme["status"];
    notes: string;
    is_demonstration_data?: boolean;
  }): Scheme | null {
    const existing = memDb.getSchemeBySlugOrId(params.scheme_id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const verifier = memDb.findUserById(params.verifier_id);

    getMemoryStore().verificationLogs.push({
      id: crypto.randomUUID(),
      scheme_id: existing.scheme_id,
      verifier_id: params.verifier_id,
      verifier_name: verifier?.full_name || "System",
      previous_status: existing.verification_status,
      new_status: params.new_status,
      notes: params.notes,
      verified_at: now,
    });

    return memDb.updateScheme(existing.scheme_id, {
      verification_status: params.new_status,
      status: params.scheme_status ?? existing.status,
      last_verified_date:
        params.new_status === "unverified" ? existing.last_verified_date : today,
      is_demonstration_data:
        params.is_demonstration_data ?? params.new_status !== "verified_official",
    });
  },

  recordAnalyticsEvent(
    eventType: string,
    metadata: Record<string, unknown> = {}
  ): void {
    getMemoryStore().analyticsEvents.push({
      event_type: eventType,
      metadata: JSON.stringify(metadata),
      created_at: new Date().toISOString(),
    });
  },

  getAdminAnalytics() {
    const store = getMemoryStore();
    const schemes = memDb.listSchemes();
    const byCategory: Record<string, number> = {};
    const byVerification: Record<string, number> = {};
    for (const s of schemes) {
      byCategory[s.category] = (byCategory[s.category] || 0) + 1;
      byVerification[s.verification_status] =
        (byVerification[s.verification_status] || 0) + 1;
    }
    const eventCounts = new Map<string, number>();
    for (const e of store.analyticsEvents) {
      eventCounts.set(e.event_type, (eventCounts.get(e.event_type) || 0) + 1);
    }
    return {
      totalSchemes: schemes.length,
      totalUsers: store.users.length,
      totalApplications: store.applications.length,
      openTicketsCount: store.feedbackTickets.filter((t) => t.status !== "resolved")
        .length,
      byCategory,
      byVerification,
      recentEvents: Array.from(eventCounts.entries()).map(([event_type, count]) => ({
        event_type,
        count,
      })),
    };
  },

  exportUserData(userId: string) {
    const user = memDb.findUserById(userId);
    if (!user) return null;
    return {
      exportedAt: new Date().toISOString(),
      platformNotice:
        "GovtConnect Personal Data Export. Never share passwords or sensitive IDs.",
      account: user,
      profile: memDb.getProfile(userId),
      savedSchemes: memDb.listSavedSchemes(userId).map((s) => ({
        scheme_id: s.scheme_id,
        scheme_name: s.scheme?.name,
        notes: s.notes,
        saved_at: s.created_at,
      })),
      applications: memDb.listApplications(userId).map((a) => ({
        scheme_id: a.scheme_id,
        scheme_name: a.scheme?.name,
        stage: a.stage,
        reference_note: a.reference_note,
        applied_date: a.applied_date,
        next_action: a.next_action,
      })),
      reminders: memDb.listReminders(userId),
      feedbackTickets: memDb.listFeedbackTickets(userId),
    };
  },

  listDiscoveryCategories(includeInactive = false): DiscoveryCategory[] {
    const cats = getMemoryStore().categories;
    const filtered = includeInactive ? cats : cats.filter((c) => c.is_active);
    return [...filtered].sort(
      (a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title)
    );
  },

  getDiscoveryCategoryBySlug(slug: string): DiscoveryCategory | null {
    return (
      getMemoryStore().categories.find(
        (c) => c.is_active && (c.slug === slug || c.legacy_slug === slug)
      ) ?? null
    );
  },

  createDiscoveryCategory(input: SeedDiscoveryCategory): DiscoveryCategory {
    const now = new Date().toISOString();
    const item: DiscoveryCategory = {
      ...input,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    getMemoryStore().categories.push(item);
    return item;
  },

  deleteDiscoveryCategory(slugOrId: string): boolean {
    const store = getMemoryStore();
    const before = store.categories.length;
    store.categories = store.categories.filter(
      (c) => c.id !== slugOrId && c.slug !== slugOrId
    );
    return store.categories.length < before;
  },

  saveEligibilityAssessment(params: {
    userId: string;
    title: string;
    input: EligibilityInput;
    results: EligibilityResult[];
  }): SavedEligibilityAssessment {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const summary = {
      eligible: params.results.filter((r) => r.status === "eligible").length,
      potential: params.results.filter((r) => r.status === "potential").length,
      ineligible: params.results.filter((r) => r.status === "ineligible").length,
      undetermined: params.results.filter((r) => r.status === "undetermined").length,
    };
    const snapshot = params.results.map((r) => ({
      scheme_id: r.scheme.scheme_id,
      scheme_name: r.scheme.name,
      status: r.status,
      matchSummary: r.matchSummary,
    }));
    const record: SavedEligibilityAssessment = {
      id,
      user_id: params.userId,
      title: params.title.trim() || "Eligibility Assessment",
      input: params.input,
      summary,
      results_snapshot: snapshot,
      created_at: now,
    };
    getMemoryStore().eligibilityAssessments.push(record);
    return record;
  },

  listEligibilityAssessments(userId: string): SavedEligibilityAssessment[] {
    return getMemoryStore().eligibilityAssessments
      .filter((a) => a.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 20);
  },

  deleteEligibilityAssessment(userId: string, id: string): boolean {
    const store = getMemoryStore();
    const before = store.eligibilityAssessments.length;
    store.eligibilityAssessments = store.eligibilityAssessments.filter(
      (a) => !(a.id === id && a.user_id === userId)
    );
    return store.eligibilityAssessments.length < before;
  },

  listAppliedMigrations(): MemorySchemaMigrationRecord[] {
    return [...getMemoryStore().migrations];
  },

  getDatabaseHealthCheck(): {
    ok: boolean;
    engine: "sqlite" | "postgresql";
    latencyMs: number;
    latestMigration: string | null;
    schemeCount: number;
    serviceCenterCount: number;
  } {
    const store = getMemoryStore();
    return {
      ok: true,
      engine: process.env.DATABASE_URL ? "postgresql" : "sqlite",
      latencyMs: 1,
      latestMigration:
        store.migrations[store.migrations.length - 1]?.version ?? null,
      schemeCount: store.schemes.length,
      serviceCenterCount: store.serviceCenters.length,
    };
  },

  recordLinkHealthCheck(
    entry: Omit<MemoryLinkHealthCheckRecord, "id" | "checked_at">
  ): MemoryLinkHealthCheckRecord {
    const rec: MemoryLinkHealthCheckRecord = {
      id: crypto.randomUUID(),
      ...entry,
      checked_at: new Date().toISOString(),
    };
    getMemoryStore().linkHealthChecks.push(rec);
    return rec;
  },

  listLatestLinkHealthChecks(): MemoryLinkHealthCheckRecord[] {
    const latest = new Map<string, MemoryLinkHealthCheckRecord>();
    for (const check of getMemoryStore().linkHealthChecks) {
      const prev = latest.get(check.target_id);
      if (!prev || check.checked_at >= prev.checked_at) {
        latest.set(check.target_id, check);
      }
    }
    return Array.from(latest.values()).sort(
      (a, b) =>
        b.checked_at.localeCompare(a.checked_at) ||
        a.target_name.localeCompare(b.target_name)
    );
  },

  insertMonitoringEvent(params: {
    category: "error" | "performance" | "security";
    severity: "info" | "warn" | "error" | "critical";
    route: string;
    metric_name?: string | null;
    metric_value?: number | null;
    message: string;
    context?: Record<string, unknown>;
  }): void {
    const store = getMemoryStore();
    store.monitoringSeq += 1;
    store.monitoringEvents.push({
      id: store.monitoringSeq,
      category: params.category,
      severity: params.severity,
      route: params.route.slice(0, 120),
      metric_name: params.metric_name || null,
      metric_value: params.metric_value ?? null,
      message: params.message.slice(0, 500),
      context: params.context || {},
      created_at: new Date().toISOString(),
    });
  },

  listMonitoringEvents(limit = 40): MemoryMonitoringEventRecord[] {
    return [...getMemoryStore().monitoringEvents]
      .sort((a, b) => b.id - a.id)
      .slice(0, limit);
  },

  getPerformanceMetricsSummary() {
    const events = getMemoryStore().monitoringEvents;
    const grouped = new Map<string, number[]>();
    for (const ev of events) {
      if (
        ev.category === "performance" &&
        ev.metric_name &&
        ev.metric_value !== null
      ) {
        const list = grouped.get(ev.metric_name) || [];
        list.push(ev.metric_value);
        grouped.set(ev.metric_name, list);
      }
    }
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const errorCount24h = events.filter(
      (e) => e.category === "error" && new Date(e.created_at).getTime() >= cutoff
    ).length;

    return {
      metrics: Array.from(grouped.entries()).map(([name, vals]) => ({
        name,
        samples: vals.length,
        avgValue:
          Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100,
        maxValue: Math.round(Math.max(...vals) * 100) / 100,
      })),
      errorCount24h,
    };
  },

  recordMaintenanceRun(params: {
    run_type: MemoryMaintenanceRunRecord["run_type"];
    triggered_by: string;
    summary: Record<string, unknown>;
    status: MemoryMaintenanceRunRecord["status"];
  }): MemoryMaintenanceRunRecord {
    const rec: MemoryMaintenanceRunRecord = {
      id: crypto.randomUUID(),
      ...params,
      created_at: new Date().toISOString(),
    };
    getMemoryStore().maintenanceRuns.push(rec);
    return rec;
  },

  listMaintenanceRuns(limit = 15): MemoryMaintenanceRunRecord[] {
    return [...getMemoryStore().maintenanceRuns]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  },
};
