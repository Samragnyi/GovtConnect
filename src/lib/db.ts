import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync as NodeSqliteDatabaseSync } from "node:sqlite";
import { memDb } from "@/lib/db-memory";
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
  CategoryFAQ,
  CategoryMatchRules,
  CategorySubcategory,
  DiscoveryCategory,
  EligibilityInput,
  EligibilityResult,
  FeedbackTicket,
  ReminderItem,
  SavedEligibilityAssessment,
  SavedSchemeItem,
  Scheme,
  SchemeApplication,
  SchemeDocument,
  ServiceCenter,
  User,
  UserProfile,
  UserRole,
  VerificationLog,
} from "@/lib/types";

type DatabaseSync = NodeSqliteDatabaseSync;

const globalForDb = globalThis as unknown as {
  __govtconnect_db?: DatabaseSync | null;
  __govtconnect_db_init_attempted?: boolean;
  __govtconnect_sqlite_warn_filtered?: boolean;
  __govtconnect_schemes_cache?: Scheme[] | null;
  __govtconnect_centers_cache?: ServiceCenter[] | null;
  __govtconnect_categories_cache?: DiscoveryCategory[] | null;
};

function invalidateSchemesCache(): void {
  globalForDb.__govtconnect_schemes_cache = null;
}

function invalidateCategoriesCache(): void {
  globalForDb.__govtconnect_categories_cache = null;
}

function suppressSqliteExperimentalWarning(): void {
  if (globalForDb.__govtconnect_sqlite_warn_filtered) return;
  globalForDb.__govtconnect_sqlite_warn_filtered = true;

  const origEmitWarning = process.emitWarning.bind(process) as (
    warning: string | Error,
    ...args: unknown[]
  ) => void;

  process.emitWarning = ((
    warning: string | Error,
    ...args: unknown[]
  ): void => {
    const msg =
      typeof warning === "string"
        ? warning
        : warning && typeof warning.message === "string"
        ? warning.message
        : "";
    const firstArg = args[0];
    const type =
      typeof firstArg === "string"
        ? firstArg
        : firstArg &&
          typeof firstArg === "object" &&
          "type" in firstArg &&
          typeof (firstArg as { type?: unknown }).type === "string"
        ? String((firstArg as { type?: string }).type)
        : warning && typeof warning === "object" && "name" in warning
        ? String(warning.name)
        : "";

    if (
      msg.includes("SQLite") &&
      (!type || type === "ExperimentalWarning")
    ) {
      return;
    }

    origEmitWarning(warning, ...args);
  }) as typeof process.emitWarning;
}

function loadDatabaseSyncClass(): typeof NodeSqliteDatabaseSync | null {
  suppressSqliteExperimentalWarning();
  try {
    const proc = process as unknown as {
      getBuiltinModule?: (
        id: string
      ) => { DatabaseSync?: typeof NodeSqliteDatabaseSync } | undefined;
    };
    if (typeof proc.getBuiltinModule === "function") {
      const mod = proc.getBuiltinModule("node:sqlite");
      if (mod && typeof mod.DatabaseSync === "function") {
        return mod.DatabaseSync;
      }
    }
  } catch {
    // Ignore and try dynamic require below
  }

  try {
    // Use indirect require so older Node runtimes or bundlers do not fail at load time
    const dynamicRequire = (0, eval)("require") as (id: string) => {
      DatabaseSync?: typeof NodeSqliteDatabaseSync;
    };
    const mod = dynamicRequire("node:sqlite");
    if (mod && typeof mod.DatabaseSync === "function") {
      return mod.DatabaseSync;
    }
  } catch {
    // node:sqlite is not available in this Node.js runtime
  }

  return null;
}

function resolveWritableDbPath(): string {
  const localDataDir = path.join(process.cwd(), "data");
  const bundledDbPath = path.join(localDataDir, "govtconnect.db");
  const isServerless = Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY
  );

  if (!isServerless) {
    try {
      if (!fs.existsSync(localDataDir)) {
        fs.mkdirSync(localDataDir, { recursive: true });
      }
      fs.accessSync(localDataDir, fs.constants.W_OK);
      if (fs.existsSync(bundledDbPath)) {
        fs.accessSync(bundledDbPath, fs.constants.W_OK);
      }
      return bundledDbPath;
    } catch {
      // Fall through to writable /tmp directory
    }
  }

  const tmpDataDir = path.join(os.tmpdir(), "govtconnect-data");
  if (!fs.existsSync(tmpDataDir)) {
    fs.mkdirSync(tmpDataDir, { recursive: true });
  }
  const tmpDbPath = path.join(tmpDataDir, "govtconnect.db");
  if (!fs.existsSync(tmpDbPath) && fs.existsSync(bundledDbPath)) {
    try {
      fs.copyFileSync(bundledDbPath, tmpDbPath);
    } catch {
      // If copying bundled DB fails, SQLite initializes and seeds a fresh DB in /tmp
    }
  }
  return tmpDbPath;
}

function getDatabase(): DatabaseSync | null {
  if (globalForDb.__govtconnect_db_init_attempted) {
    return globalForDb.__govtconnect_db ?? null;
  }

  globalForDb.__govtconnect_db_init_attempted = true;

  const DatabaseSyncClass = loadDatabaseSyncClass();
  if (!DatabaseSyncClass) {
    globalForDb.__govtconnect_db = null;
    return null;
  }

  try {
    const dbPath = resolveWritableDbPath();
    const db = new DatabaseSyncClass(dbPath);
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec("PRAGMA journal_mode = DELETE;");
    db.exec("PRAGMA synchronous = NORMAL;");
    db.exec("PRAGMA temp_store = MEMORY;");
    db.exec("PRAGMA cache_size = -8000;");
    db.exec("PRAGMA foreign_keys = ON;");

    initSchema(db);
    seedInitialData(db);

    globalForDb.__govtconnect_db = db;
    return db;
  } catch {
    try {
      const memSqlite = new DatabaseSyncClass(":memory:");
      memSqlite.exec("PRAGMA foreign_keys = ON;");
      initSchema(memSqlite);
      seedInitialData(memSqlite);
      globalForDb.__govtconnect_db = memSqlite;
      return memSqlite;
    } catch {
      globalForDb.__govtconnect_db = null;
      return null;
    }
  }
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT,
      mobile_number TEXT,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'citizen',
      preferred_language TEXT NOT NULL DEFAULT 'en',
      contact_verified INTEGER NOT NULL DEFAULT 1,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      consent_accepted INTEGER NOT NULL DEFAULT 0,
      consent_accepted_at TEXT,
      privacy_policy_accepted_at TEXT,
      terms_accepted_at TEXT,
      optional_data_consent INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      age INTEGER,
      date_of_birth TEXT DEFAULT '',
      gender TEXT DEFAULT '',
      marital_status TEXT DEFAULT '',
      state TEXT DEFAULT '',
      district TEXT DEFAULT '',
      residence_type TEXT DEFAULT '',
      occupation TEXT DEFAULT '',
      education_level TEXT DEFAULT '',
      annual_income_inr INTEGER,
      income_range TEXT DEFAULT '',
      income_category TEXT DEFAULT '',
      social_category TEXT DEFAULT '',
      has_disability INTEGER DEFAULT 0,
      disability_percentage INTEGER,
      is_student INTEGER DEFAULT 0,
      is_farmer INTEGER DEFAULT 0,
      is_entrepreneur INTEGER DEFAULT 0,
      encrypted_sensitive_notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_challenges (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      identifier TEXT NOT NULL,
      channel TEXT NOT NULL,
      purpose TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      consumed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schemes (
      id TEXT PRIMARY KEY,
      scheme_id TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      department TEXT NOT NULL,
      government_level TEXT NOT NULL,
      state_coverage TEXT NOT NULL,
      district_coverage TEXT NOT NULL,
      category TEXT NOT NULL,
      target_beneficiaries TEXT NOT NULL,
      min_age INTEGER,
      max_age INTEGER,
      gender_requirement TEXT NOT NULL DEFAULT 'Any',
      income_limit_inr INTEGER,
      income_requirement_text TEXT NOT NULL,
      education_requirement TEXT NOT NULL,
      occupation_requirement TEXT NOT NULL,
      social_category_requirement TEXT NOT NULL,
      disability_requirement TEXT NOT NULL,
      other_eligibility TEXT NOT NULL,
      benefits TEXT NOT NULL,
      financial_assistance TEXT NOT NULL,
      opening_date TEXT NOT NULL,
      deadline TEXT NOT NULL,
      required_documents TEXT NOT NULL,
      application_steps TEXT NOT NULL,
      official_url TEXT,
      official_source TEXT NOT NULL,
      verification_status TEXT NOT NULL,
      is_demonstration_data INTEGER NOT NULL DEFAULT 1,
      last_verified_date TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_schemes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      UNIQUE(user_id, scheme_id)
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
      stage TEXT NOT NULL DEFAULT 'drafting',
      reference_note TEXT DEFAULT '',
      applied_date TEXT,
      next_action TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, scheme_id)
    );

    CREATE TABLE IF NOT EXISTS document_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
      document_name TEXT NOT NULL,
      is_ready INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, scheme_id, document_name)
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT REFERENCES schemes(scheme_id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      due_date TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_centers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      service_type TEXT NOT NULL,
      government_level TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      address TEXT NOT NULL,
      timings TEXT NOT NULL,
      helpline TEXT,
      official_url TEXT,
      verification_status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback_tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      ticket_type TEXT NOT NULL,
      scheme_id TEXT,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      contact_email TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      resolution_note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verification_logs (
      id TEXT PRIMARY KEY,
      scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
      verifier_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      notes TEXT NOT NULL,
      verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      metadata TEXT DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      legacy_slug TEXT,
      title TEXT NOT NULL,
      short_title TEXT NOT NULL,
      description TEXT NOT NULL,
      intro TEXT NOT NULL,
      overview TEXT NOT NULL,
      audience TEXT NOT NULL,
      icon_name TEXT NOT NULL DEFAULT 'LayoutGrid',
      illustration_key TEXT NOT NULL DEFAULT 'civic',
      subcategories TEXT NOT NULL DEFAULT '[]',
      available_benefits TEXT NOT NULL DEFAULT '[]',
      eligibility_conditions TEXT NOT NULL DEFAULT '[]',
      financial_assistance_summary TEXT NOT NULL DEFAULT '',
      essential_documents TEXT NOT NULL DEFAULT '[]',
      faqs TEXT NOT NULL DEFAULT '[]',
      related_slugs TEXT NOT NULL DEFAULT '[]',
      match_rules TEXT NOT NULL DEFAULT '{}',
      sort_order INTEGER NOT NULL DEFAULT 100,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS eligibility_assessments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      input_json TEXT NOT NULL,
      summary_json TEXT NOT NULL,
      results_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS link_health_checks (
      id TEXT PRIMARY KEY,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_name TEXT NOT NULL,
      url TEXT NOT NULL,
      http_status INTEGER,
      health_status TEXT NOT NULL,
      latency_ms INTEGER,
      error_summary TEXT,
      checked_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_link_health_target
      ON link_health_checks(target_id, checked_at DESC);

    CREATE TABLE IF NOT EXISTS monitoring_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      route TEXT NOT NULL,
      metric_name TEXT,
      metric_value REAL,
      message TEXT NOT NULL,
      context_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_monitoring_cat_time
      ON monitoring_events(category, created_at DESC);

    CREATE TABLE IF NOT EXISTS maintenance_runs (
      id TEXT PRIMARY KEY,
      run_type TEXT NOT NULL,
      triggered_by TEXT NOT NULL,
      summary_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  migrateExistingSchema(db);
}

function migrateExistingSchema(db: DatabaseSync): void {
  const userColumns = db.prepare("PRAGMA table_info(users)").all() as Array<{
    name: string;
    notnull: number;
  }>;
  const emailCol = userColumns.find((c) => c.name === "email");
  const hasMobileCol = userColumns.some((c) => c.name === "mobile_number");

  if ((emailCol && emailCol.notnull === 1) || !hasMobileCol) {
    db.exec("PRAGMA foreign_keys = OFF;");
    db.exec("BEGIN TRANSACTION;");
    try {
      db.exec(`
        CREATE TABLE users_migrated (
          id TEXT PRIMARY KEY,
          email TEXT,
          mobile_number TEXT,
          full_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'citizen',
          preferred_language TEXT NOT NULL DEFAULT 'en',
          onboarding_completed INTEGER NOT NULL DEFAULT 0,
          consent_accepted INTEGER NOT NULL DEFAULT 0,
          consent_accepted_at TEXT,
          privacy_policy_accepted_at TEXT,
          terms_accepted_at TEXT,
          optional_data_consent INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        INSERT INTO users_migrated (
          id, email, mobile_number, full_name, password_hash, role,
          preferred_language, onboarding_completed, consent_accepted,
          consent_accepted_at, privacy_policy_accepted_at, terms_accepted_at,
          optional_data_consent, created_at, updated_at
        )
        SELECT
          id, email, NULL, full_name, password_hash, role,
          'en', 1, consent_accepted,
          consent_accepted_at, consent_accepted_at, consent_accepted_at,
          1, created_at, updated_at
        FROM users;
        DROP TABLE users;
        ALTER TABLE users_migrated RENAME TO users;
      `);
      db.exec("COMMIT;");
    } catch (err) {
      db.exec("ROLLBACK;");
      throw err;
    } finally {
      db.exec("PRAGMA foreign_keys = ON;");
    }
  } else {
    const userColNames = new Set(userColumns.map((c) => c.name));
    const additions: Array<[string, string]> = [
      ["preferred_language", "TEXT NOT NULL DEFAULT 'en'"],
      ["contact_verified", "INTEGER NOT NULL DEFAULT 1"],
      ["onboarding_completed", "INTEGER NOT NULL DEFAULT 0"],
      ["privacy_policy_accepted_at", "TEXT"],
      ["terms_accepted_at", "TEXT"],
      ["optional_data_consent", "INTEGER NOT NULL DEFAULT 1"],
    ];
    for (const [col, def] of additions) {
      if (!userColNames.has(col)) {
        db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
      }
    }
  }

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
      ON users(LOWER(email)) WHERE email IS NOT NULL AND email != '';
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_mobile_unique
      ON users(mobile_number) WHERE mobile_number IS NOT NULL AND mobile_number != '';
    CREATE INDEX IF NOT EXISTS idx_auth_challenges_lookup
      ON auth_challenges(identifier, purpose, created_at);
  `);

  const profileCols = db.prepare("PRAGMA table_info(profiles)").all() as Array<{
    name: string;
  }>;
  const profileColNames = new Set(profileCols.map((c) => c.name));
  const profileAdditions: Array<[string, string]> = [
    ["date_of_birth", "TEXT DEFAULT ''"],
    ["marital_status", "TEXT DEFAULT ''"],
    ["income_range", "TEXT DEFAULT ''"],
    ["income_category", "TEXT DEFAULT ''"],
  ];
  for (const [col, def] of profileAdditions) {
    if (!profileColNames.has(col)) {
      db.exec(`ALTER TABLE profiles ADD COLUMN ${col} ${def};`);
    }
  }

  const now = new Date().toISOString();
  const migrationSeed: Array<[string, string]> = [
    [
      "0001_initial_core_schema",
      "Core citizen accounts, schemes, applications, reminders, and governance tables",
    ],
    [
      "0002_auth_otp_categories_assessments",
      "Dual email/mobile auth, sessions, OTP challenges, data-driven categories, and eligibility snapshots",
    ],
    [
      "0003_maintenance_monitoring_tables",
      "Automated broken link checking, Web Vitals/error telemetry, and maintenance run audits",
    ],
  ];
  const insertMigration = db.prepare(`
    INSERT INTO schema_migrations (version, description, applied_at)
    VALUES (?, ?, ?)
    ON CONFLICT(version) DO NOTHING
  `);
  for (const [ver, desc] of migrationSeed) {
    insertMigration.run(ver, desc, now);
  }
}

function seedInitialData(db: DatabaseSync): void {
  const schemeCountRow = db
    .prepare("SELECT COUNT(*) as count FROM schemes")
    .get() as { count: number };

  const now = new Date().toISOString();

  if (schemeCountRow.count === 0) {
    const insertScheme = db.prepare(`
      INSERT INTO schemes (
        id, scheme_id, slug, name, description, department, government_level,
        state_coverage, district_coverage, category, target_beneficiaries,
        min_age, max_age, gender_requirement, income_limit_inr,
        income_requirement_text, education_requirement, occupation_requirement,
        social_category_requirement, disability_requirement, other_eligibility,
        benefits, financial_assistance, opening_date, deadline,
        required_documents, application_steps, official_url, official_source,
        verification_status, is_demonstration_data, last_verified_date, status,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?
      )
    `);

    for (const s of SEED_SCHEMES) {
      insertScheme.run(
        crypto.randomUUID(),
        s.scheme_id,
        s.slug,
        s.name,
        s.description,
        s.department,
        s.government_level,
        s.state_coverage,
        s.district_coverage,
        s.category,
        JSON.stringify(s.target_beneficiaries),
        s.min_age,
        s.max_age,
        s.gender_requirement,
        s.income_limit_inr,
        s.income_requirement_text,
        s.education_requirement,
        s.occupation_requirement,
        s.social_category_requirement,
        s.disability_requirement,
        JSON.stringify(s.other_eligibility),
        JSON.stringify(s.benefits),
        s.financial_assistance,
        s.opening_date,
        s.deadline,
        JSON.stringify(s.required_documents),
        JSON.stringify(s.application_steps),
        s.official_url,
        s.official_source,
        s.verification_status,
        s.is_demonstration_data ? 1 : 0,
        s.last_verified_date,
        s.status,
        now,
        now
      );
    }
    db.prepare(
      "INSERT INTO schema_migrations (version, description, applied_at) VALUES (?, ?, ?) ON CONFLICT(version) DO NOTHING"
    ).run(
      "0004_rename_lakshmir_to_annapurna_bhandar",
      "Rename Lakshmir Bhandar to Annapurna Bhandar Scheme with updated June 2026 terms",
      now
    );
    db.prepare(
      "INSERT INTO schema_migrations (version, description, applied_at) VALUES (?, ?, ?) ON CONFLICT(version) DO NOTHING"
    ).run(
      "0005_add_yuva_sathi_prakalpa",
      "Add Banglar Yuva Sathi Prakalpa (West Bengal) under employment-skills",
      now
    );
  } else {
    const renamed = db
      .prepare("SELECT version FROM schema_migrations WHERE version = ?")
      .get("0004_rename_lakshmir_to_annapurna_bhandar") as { version: string } | undefined;
    if (!renamed) {
      const updatedSeed = SEED_SCHEMES.find(
        (s) => s.scheme_id === "WB-WCD-LAKSHMIRBHANDAR-009"
      );
      if (updatedSeed) {
        db.prepare(`
          UPDATE schemes SET
            slug = ?,
            name = ?,
            description = ?,
            income_requirement_text = ?,
            social_category_requirement = ?,
            other_eligibility = ?,
            benefits = ?,
            financial_assistance = ?,
            opening_date = ?,
            deadline = ?,
            required_documents = ?,
            application_steps = ?,
            last_verified_date = ?,
            updated_at = ?
          WHERE scheme_id = ?
        `).run(
          updatedSeed.slug,
          updatedSeed.name,
          updatedSeed.description,
          updatedSeed.income_requirement_text,
          updatedSeed.social_category_requirement,
          JSON.stringify(updatedSeed.other_eligibility),
          JSON.stringify(updatedSeed.benefits),
          updatedSeed.financial_assistance,
          updatedSeed.opening_date,
          updatedSeed.deadline,
          JSON.stringify(updatedSeed.required_documents),
          JSON.stringify(updatedSeed.application_steps),
          updatedSeed.last_verified_date,
          now,
          updatedSeed.scheme_id
        );
      }
      db.prepare(
        "INSERT INTO schema_migrations (version, description, applied_at) VALUES (?, ?, ?) ON CONFLICT(version) DO NOTHING"
      ).run(
        "0004_rename_lakshmir_to_annapurna_bhandar",
        "Rename Lakshmir Bhandar to Annapurna Bhandar Scheme with updated June 2026 terms",
        now
      );
    }

    const yuvaSathiAdded = db
      .prepare("SELECT version FROM schema_migrations WHERE version = ?")
      .get("0005_add_yuva_sathi_prakalpa") as { version: string } | undefined;
    if (!yuvaSathiAdded) {
      const yuvaSeed = SEED_SCHEMES.find(
        (s) => s.scheme_id === "WB-YSS-YUVASATHI-017"
      );
      if (yuvaSeed) {
        db.prepare(`
          INSERT INTO schemes (
            id, scheme_id, slug, name, description, department, government_level,
            state_coverage, district_coverage, category, target_beneficiaries,
            min_age, max_age, gender_requirement, income_limit_inr,
            income_requirement_text, education_requirement, occupation_requirement,
            social_category_requirement, disability_requirement, other_eligibility,
            benefits, financial_assistance, opening_date, deadline,
            required_documents, application_steps, official_url, official_source,
            verification_status, is_demonstration_data, last_verified_date, status,
            created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?
          ) ON CONFLICT(scheme_id) DO NOTHING
        `).run(
          crypto.randomUUID(),
          yuvaSeed.scheme_id,
          yuvaSeed.slug,
          yuvaSeed.name,
          yuvaSeed.description,
          yuvaSeed.department,
          yuvaSeed.government_level,
          yuvaSeed.state_coverage,
          yuvaSeed.district_coverage,
          yuvaSeed.category,
          JSON.stringify(yuvaSeed.target_beneficiaries),
          yuvaSeed.min_age,
          yuvaSeed.max_age,
          yuvaSeed.gender_requirement,
          yuvaSeed.income_limit_inr,
          yuvaSeed.income_requirement_text,
          yuvaSeed.education_requirement,
          yuvaSeed.occupation_requirement,
          yuvaSeed.social_category_requirement,
          yuvaSeed.disability_requirement,
          JSON.stringify(yuvaSeed.other_eligibility),
          JSON.stringify(yuvaSeed.benefits),
          yuvaSeed.financial_assistance,
          yuvaSeed.opening_date,
          yuvaSeed.deadline,
          JSON.stringify(yuvaSeed.required_documents),
          JSON.stringify(yuvaSeed.application_steps),
          yuvaSeed.official_url,
          yuvaSeed.official_source,
          yuvaSeed.verification_status,
          yuvaSeed.is_demonstration_data ? 1 : 0,
          yuvaSeed.last_verified_date,
          yuvaSeed.status,
          now,
          now
        );
      }
      db.prepare(
        "INSERT INTO schema_migrations (version, description, applied_at) VALUES (?, ?, ?) ON CONFLICT(version) DO NOTHING"
      ).run(
        "0005_add_yuva_sathi_prakalpa",
        "Add Banglar Yuva Sathi Prakalpa (West Bengal) under employment-skills",
        now
      );
    }
  }

  const serviceCountRow = db
    .prepare("SELECT COUNT(*) as count FROM service_centers")
    .get() as { count: number };

  if (serviceCountRow.count === 0) {
    const insertService = db.prepare(`
      INSERT INTO service_centers (
        id, name, service_type, government_level, state, district,
        address, timings, helpline, official_url, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const sc of SEED_SERVICE_CENTERS) {
      insertService.run(
        crypto.randomUUID(),
        sc.name,
        sc.service_type,
        sc.government_level,
        sc.state,
        sc.district,
        sc.address,
        sc.timings,
        sc.helpline,
        sc.official_url,
        sc.verification_status
      );
    }
  }

  const userCountRow = db
    .prepare("SELECT COUNT(*) as count FROM users")
    .get() as { count: number };

  if (userCountRow.count === 0) {
    const demoUsers: Array<{
      id: string;
      email: string;
      name: string;
      role: UserRole;
    }> = [
      {
        id: "demo-citizen-001",
        email: "citizen@govtconnect.demo",
        name: "Ananya Sen (Demo Citizen)",
        role: "citizen",
      },
      {
        id: "demo-verifier-001",
        email: "verifier@govtconnect.demo",
        name: "Subhajit Roy (Content Verifier)",
        role: "verifier",
      },
      {
        id: "demo-admin-001",
        email: "admin@govtconnect.demo",
        name: "GovtConnect Platform Admin",
        role: "admin",
      },
    ];

    const demoPassHash = hashPassword("DemoPass@2026");
    const insertUser = db.prepare(`
      INSERT INTO users (
        id, email, mobile_number, full_name, password_hash, role,
        preferred_language, onboarding_completed, consent_accepted, consent_accepted_at,
        privacy_policy_accepted_at, terms_accepted_at, optional_data_consent, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, 'en', 1, 1, ?, ?, ?, 1, ?, ?)
    `);

    for (const u of demoUsers) {
      const mobile = u.id === "demo-citizen-001" ? "9830000001" : null;
      insertUser.run(u.id, u.email, mobile, u.name, demoPassHash, u.role, now, now, now, now, now);
    }

    // Seed demo citizen profile in West Bengal
    db.prepare(`
      INSERT INTO profiles (
        user_id, age, gender, state, district, residence_type, occupation,
        education_level, annual_income_inr, social_category, has_disability,
        disability_percentage, is_student, is_farmer, is_entrepreneur,
        encrypted_sensitive_notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "demo-citizen-001",
      20,
      "female",
      "West Bengal",
      "Kolkata",
      "urban",
      "Student",
      "Undergraduate (UG)",
      110000,
      "General",
      0,
      null,
      1,
      0,
      0,
      encryptSensitive("First-generation college undergraduate exploring scholarships."),
      now
    );

    // Seed demo saved scheme, application, reminder, and feedback ticket
    db.prepare(`
      INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      "demo-citizen-001",
      "WB-HED-SVMCM-002",
      "Prepare BDO income certificate before semester renewal.",
      now
    );

    db.prepare(`
      INSERT INTO applications (id, user_id, scheme_id, stage, reference_note, applied_date, next_action, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      "demo-citizen-001",
      "WB-HED-SVMCM-002",
      "documents_ready",
      "College verification pending signature",
      null,
      "Upload attested marksheet & income certificate on SVMCM portal",
      now
    );

    db.prepare(`
      INSERT INTO reminders (id, user_id, scheme_id, title, message, due_date, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      crypto.randomUUID(),
      "demo-citizen-001",
      "WB-HED-SVMCM-002",
      "Check SVMCM Renewal Window",
      "Verify annual application opening dates on svmcm.wbhed.gov.in and keep income certificate ready.",
      "2026-12-20",
      now
    );

    db.prepare(`
      INSERT INTO feedback_tickets (id, user_id, ticket_type, scheme_id, subject, description, contact_email, status, resolution_note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      "demo-citizen-001",
      "scheme_correction",
      "WB-KOL-MUNICIPAL-SKILL-016",
      "Verify Kolkata DUDA micro-grant ward schedule",
      "Requesting verification of current municipal ward schedule and official link for Kolkata urban livelihood self-help group micro-grants.",
      "citizen@govtconnect.demo",
      "open",
      null,
      now
    );

    db.prepare(`
      INSERT INTO verification_logs (id, scheme_id, verifier_id, previous_status, new_status, notes, verified_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      "WB-WCD-KANYASHREE-001",
      "demo-verifier-001",
      "unverified",
      "demo_sample",
      "Structured reference seeded from official department overview; marked demonstration sample until live API integration.",
      now
    );
  } else {
    db.prepare(
      `UPDATE users SET mobile_number = '9830000001', onboarding_completed = 1
       WHERE id = 'demo-citizen-001' AND (mobile_number IS NULL OR mobile_number = '')`
    ).run();
  }

  const catCountRow = db
    .prepare("SELECT COUNT(*) as count FROM categories")
    .get() as { count: number };

  if (catCountRow.count === 0) {
    const insertCategory = db.prepare(`
      INSERT INTO categories (
        id, slug, legacy_slug, title, short_title, description, intro, overview,
        audience, icon_name, illustration_key, subcategories, available_benefits,
        eligibility_conditions, financial_assistance_summary, essential_documents,
        faqs, related_slugs, match_rules, sort_order, is_active, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?
      )
    `);

    for (const c of SEED_DISCOVERY_CATEGORIES) {
      insertCategory.run(
        crypto.randomUUID(),
        c.slug,
        c.legacy_slug,
        c.title,
        c.short_title,
        c.description,
        c.intro,
        c.overview,
        c.audience,
        c.icon_name,
        c.illustration_key,
        JSON.stringify(c.subcategories),
        JSON.stringify(c.available_benefits),
        JSON.stringify(c.eligibility_conditions),
        c.financial_assistance_summary,
        JSON.stringify(c.essential_documents),
        JSON.stringify(c.faqs),
        JSON.stringify(c.related_slugs),
        JSON.stringify(c.match_rules),
        c.sort_order,
        c.is_active ? 1 : 0,
        now,
        now
      );
    }
  }
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapSchemeRow(row: Record<string, unknown>): Scheme {
  return {
    id: String(row.id),
    scheme_id: String(row.scheme_id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    department: String(row.department),
    government_level: row.government_level as Scheme["government_level"],
    state_coverage: String(row.state_coverage),
    district_coverage: String(row.district_coverage),
    category: row.category as Scheme["category"],
    target_beneficiaries: safeJsonParse<string[]>(String(row.target_beneficiaries), []),
    min_age: row.min_age === null ? null : Number(row.min_age),
    max_age: row.max_age === null ? null : Number(row.max_age),
    gender_requirement: row.gender_requirement as Scheme["gender_requirement"],
    income_limit_inr: row.income_limit_inr === null ? null : Number(row.income_limit_inr),
    income_requirement_text: String(row.income_requirement_text),
    education_requirement: String(row.education_requirement),
    occupation_requirement: String(row.occupation_requirement),
    social_category_requirement: String(row.social_category_requirement),
    disability_requirement: String(row.disability_requirement),
    other_eligibility: safeJsonParse<string[]>(String(row.other_eligibility), []),
    benefits: safeJsonParse<string[]>(String(row.benefits), []),
    financial_assistance: String(row.financial_assistance),
    opening_date: String(row.opening_date),
    deadline: String(row.deadline),
    required_documents: safeJsonParse<SchemeDocument[]>(String(row.required_documents), []),
    application_steps: safeJsonParse<string[]>(String(row.application_steps), []),
    official_url: sanitizeExternalUrl(
      row.official_url ? String(row.official_url) : null
    ),
    official_source: String(row.official_source),
    verification_status: row.verification_status as Scheme["verification_status"],
    is_demonstration_data: Boolean(row.is_demonstration_data),
    last_verified_date: row.last_verified_date ? String(row.last_verified_date) : null,
    status: row.status as Scheme["status"],
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

// ---------- SCHEMES ----------
export interface SchemeFilterParams {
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

function getAllSchemesCached(db: DatabaseSync): Scheme[] {
  if (globalForDb.__govtconnect_schemes_cache) {
    return globalForDb.__govtconnect_schemes_cache;
  }
  const rows = db
    .prepare("SELECT * FROM schemes ORDER BY is_demonstration_data ASC, name ASC")
    .all() as Record<string, unknown>[];
  const mapped = rows.map(mapSchemeRow);
  globalForDb.__govtconnect_schemes_cache = mapped;
  return mapped;
}

export function listSchemes(filters: SchemeFilterParams = {}): Scheme[] {
  const db = getDatabase();
  if (!db) return memDb.listSchemes(filters);

  let schemes = getAllSchemesCached(db);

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
}

export function getSchemeBySlugOrId(slugOrId: string): Scheme | null {
  const db = getDatabase();
  const normalizedSlug =
    slugOrId === "lakshmir-bhandar-west-bengal"
      ? "annapurna-bhandar-west-bengal"
      : slugOrId;
  if (!db) return memDb.getSchemeBySlugOrId(normalizedSlug);
  const cached = getAllSchemesCached(db).find(
    (s) =>
      s.slug === normalizedSlug ||
      s.scheme_id === normalizedSlug ||
      s.id === normalizedSlug
  );
  if (cached) return cached;
  const row = db
    .prepare("SELECT * FROM schemes WHERE slug = ? OR scheme_id = ? OR id = ? LIMIT 1")
    .get(normalizedSlug, normalizedSlug, normalizedSlug) as Record<string, unknown> | undefined;
  return row ? mapSchemeRow(row) : null;
}

export function createScheme(
  input: Omit<Scheme, "id" | "created_at" | "updated_at">
): Scheme {
  const db = getDatabase();
  if (!db) return memDb.createScheme(input);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO schemes (
      id, scheme_id, slug, name, description, department, government_level,
      state_coverage, district_coverage, category, target_beneficiaries,
      min_age, max_age, gender_requirement, income_limit_inr,
      income_requirement_text, education_requirement, occupation_requirement,
      social_category_requirement, disability_requirement, other_eligibility,
      benefits, financial_assistance, opening_date, deadline,
      required_documents, application_steps, official_url, official_source,
      verification_status, is_demonstration_data, last_verified_date, status,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?
    )
  `).run(
    id,
    input.scheme_id,
    input.slug,
    input.name,
    input.description,
    input.department,
    input.government_level,
    input.state_coverage,
    input.district_coverage,
    input.category,
    JSON.stringify(input.target_beneficiaries),
    input.min_age,
    input.max_age,
    input.gender_requirement,
    input.income_limit_inr,
    input.income_requirement_text,
    input.education_requirement,
    input.occupation_requirement,
    input.social_category_requirement,
    input.disability_requirement,
    JSON.stringify(input.other_eligibility),
    JSON.stringify(input.benefits),
    input.financial_assistance,
    input.opening_date,
    input.deadline,
    JSON.stringify(input.required_documents),
    JSON.stringify(input.application_steps),
    input.official_url,
    input.official_source,
    input.verification_status,
    input.is_demonstration_data ? 1 : 0,
    input.last_verified_date,
    input.status,
    now,
    now
  );
  invalidateSchemesCache();
  return getSchemeBySlugOrId(input.scheme_id)!;
}

export function updateScheme(
  schemeId: string,
  patch: Partial<Omit<Scheme, "id" | "scheme_id" | "created_at" | "updated_at">>
): Scheme | null {
  const db = getDatabase();
  if (!db) return memDb.updateScheme(schemeId, patch);
  const existing = getSchemeBySlugOrId(schemeId);
  if (!existing) return null;
  const merged = { ...existing, ...patch };
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE schemes SET
      name = ?, description = ?, department = ?, government_level = ?,
      state_coverage = ?, district_coverage = ?, category = ?,
      target_beneficiaries = ?, min_age = ?, max_age = ?,
      gender_requirement = ?, income_limit_inr = ?, income_requirement_text = ?,
      education_requirement = ?, occupation_requirement = ?,
      social_category_requirement = ?, disability_requirement = ?,
      other_eligibility = ?, benefits = ?, financial_assistance = ?,
      opening_date = ?, deadline = ?, required_documents = ?,
      application_steps = ?, official_url = ?, official_source = ?,
      verification_status = ?, is_demonstration_data = ?,
      last_verified_date = ?, status = ?, updated_at = ?
    WHERE scheme_id = ?
  `).run(
    merged.name,
    merged.description,
    merged.department,
    merged.government_level,
    merged.state_coverage,
    merged.district_coverage,
    merged.category,
    JSON.stringify(merged.target_beneficiaries),
    merged.min_age,
    merged.max_age,
    merged.gender_requirement,
    merged.income_limit_inr,
    merged.income_requirement_text,
    merged.education_requirement,
    merged.occupation_requirement,
    merged.social_category_requirement,
    merged.disability_requirement,
    JSON.stringify(merged.other_eligibility),
    JSON.stringify(merged.benefits),
    merged.financial_assistance,
    merged.opening_date,
    merged.deadline,
    JSON.stringify(merged.required_documents),
    JSON.stringify(merged.application_steps),
    merged.official_url,
    merged.official_source,
    merged.verification_status,
    merged.is_demonstration_data ? 1 : 0,
    merged.last_verified_date,
    merged.status,
    now,
    existing.scheme_id
  );

  invalidateSchemesCache();
  return getSchemeBySlugOrId(existing.scheme_id);
}

export function deleteScheme(schemeId: string): boolean {
  const db = getDatabase();
  if (!db) return memDb.deleteScheme(schemeId);
  const res = db.prepare("DELETE FROM schemes WHERE scheme_id = ?").run(schemeId);
  if (res.changes > 0) invalidateSchemesCache();
  return res.changes > 0;
}

// ---------- USERS & AUTH ----------
function mapUserRow(row: Record<string, unknown>): User {
  const lang = String(row.preferred_language || "en");
  return {
    id: String(row.id),
    email: row.email ? String(row.email) : null,
    mobile_number: row.mobile_number ? String(row.mobile_number) : null,
    full_name: String(row.full_name),
    role: row.role as UserRole,
    preferred_language: lang === "hi" || lang === "bn" ? lang : "en",
    contact_verified:
      row.contact_verified === undefined ? true : Boolean(row.contact_verified),
    onboarding_completed: Boolean(row.onboarding_completed),
    consent_accepted: Boolean(row.consent_accepted),
    consent_accepted_at: row.consent_accepted_at ? String(row.consent_accepted_at) : null,
    privacy_policy_accepted_at: row.privacy_policy_accepted_at
      ? String(row.privacy_policy_accepted_at)
      : row.consent_accepted_at
      ? String(row.consent_accepted_at)
      : null,
    terms_accepted_at: row.terms_accepted_at
      ? String(row.terms_accepted_at)
      : row.consent_accepted_at
      ? String(row.consent_accepted_at)
      : null,
    optional_data_consent:
      row.optional_data_consent === undefined ? true : Boolean(row.optional_data_consent),
    created_at: String(row.created_at),
  };
}

export function findUserByEmail(
  email: string
): (User & { password_hash: string }) | null {
  const db = getDatabase();
  if (!db) return memDb.findUserByEmail(email);
  const clean = email.trim().toLowerCase();
  if (!clean) return null;
  const row = db
    .prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1")
    .get(clean) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    ...mapUserRow(row),
    password_hash: String(row.password_hash),
  };
}

export function findUserByMobile(
  mobile: string
): (User & { password_hash: string }) | null {
  const db = getDatabase();
  if (!db) return memDb.findUserByMobile(mobile);
  const normalized = normalizeMobileNumber(mobile);
  if (!normalized) return null;
  const row = db
    .prepare("SELECT * FROM users WHERE mobile_number = ? LIMIT 1")
    .get(normalized) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    ...mapUserRow(row),
    password_hash: String(row.password_hash),
  };
}

export function findUserByIdentifier(
  identifier: string
): (User & { password_hash: string }) | null {
  const parsed = parseAuthIdentifier(identifier);
  if (!parsed.valid) return null;
  if (parsed.type === "email") {
    return findUserByEmail(parsed.normalized);
  }
  return findUserByMobile(parsed.normalized);
}

export function findUserById(userId: string): User | null {
  const db = getDatabase();
  if (!db) return memDb.findUserById(userId);
  const row = db
    .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return mapUserRow(row);
}

export function createUser(params: {
  email?: string | null;
  mobile_number?: string | null;
  full_name: string;
  password: string;
  preferred_language?: "en" | "hi" | "bn";
  contact_verified?: boolean;
  consent_accepted: boolean;
  optional_data_consent?: boolean;
}): User {
  const db = getDatabase();
  if (!db) return memDb.createUser(params);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const passHash = hashPassword(params.password);
  const cleanEmail = params.email ? params.email.trim().toLowerCase() : null;
  const cleanMobile = params.mobile_number
    ? normalizeMobileNumber(params.mobile_number)
    : null;
  const lang =
    params.preferred_language === "hi" || params.preferred_language === "bn"
      ? params.preferred_language
      : "en";
  const optionalConsent = params.optional_data_consent ?? true;
  const contactVerified = params.contact_verified ?? false;

  db.exec("BEGIN IMMEDIATE;");
  try {
    db.prepare(`
      INSERT INTO users (
        id, email, mobile_number, full_name, password_hash, role,
        preferred_language, contact_verified, onboarding_completed, consent_accepted, consent_accepted_at,
        privacy_policy_accepted_at, terms_accepted_at, optional_data_consent,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, 'citizen', ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      cleanEmail || null,
      cleanMobile || null,
      params.full_name.trim(),
      passHash,
      lang,
      contactVerified ? 1 : 0,
      params.consent_accepted ? 1 : 0,
      params.consent_accepted ? now : null,
      params.consent_accepted ? now : null,
      params.consent_accepted ? now : null,
      optionalConsent ? 1 : 0,
      now,
      now
    );

    db.prepare(`
      INSERT INTO profiles (user_id, updated_at) VALUES (?, ?)
      ON CONFLICT(user_id) DO NOTHING
    `).run(id, now);

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  return findUserById(id)!;
}

export function markUserContactVerified(userId: string): User | null {
  const db = getDatabase();
  if (!db) return memDb.markUserContactVerified(userId);
  const now = new Date().toISOString();
  db.prepare(
    "UPDATE users SET contact_verified = 1, updated_at = ? WHERE id = ?"
  ).run(now, userId);
  return findUserById(userId);
}

export function updateUserSettings(
  userId: string,
  updates: {
    full_name?: string;
    preferred_language?: "en" | "hi" | "bn";
    onboarding_completed?: boolean;
    optional_data_consent?: boolean;
    consent_accepted?: boolean;
  }
): User | null {
  const db = getDatabase();
  if (!db) return memDb.updateUserSettings(userId, updates);
  const current = findUserById(userId);
  if (!current) return null;
  const now = new Date().toISOString();

  const nextConsent =
    updates.consent_accepted !== undefined
      ? updates.consent_accepted
      : current.consent_accepted;
  const nextConsentAt =
    updates.consent_accepted === true
      ? now
      : current.consent_accepted_at;

  db.prepare(`
    UPDATE users SET
      full_name = ?,
      preferred_language = ?,
      onboarding_completed = ?,
      consent_accepted = ?,
      consent_accepted_at = ?,
      privacy_policy_accepted_at = ?,
      terms_accepted_at = ?,
      optional_data_consent = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    updates.full_name !== undefined ? updates.full_name.trim() : current.full_name,
    updates.preferred_language ?? current.preferred_language,
    updates.onboarding_completed !== undefined
      ? updates.onboarding_completed
        ? 1
        : 0
      : current.onboarding_completed
      ? 1
      : 0,
    nextConsent ? 1 : 0,
    nextConsentAt,
    nextConsentAt,
    nextConsentAt,
    updates.optional_data_consent !== undefined
      ? updates.optional_data_consent
        ? 1
        : 0
      : current.optional_data_consent
      ? 1
      : 0,
    now,
    userId
  );

  return findUserById(userId);
}

export function updateUserPassword(userId: string, newPassword: string): boolean {
  const db = getDatabase();
  if (!db) return memDb.updateUserPassword(userId, newPassword);
  const passHash = hashPassword(newPassword);
  const now = new Date().toISOString();
  const res = db
    .prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
    .run(passHash, now, userId);
  if (res.changes > 0) {
    // Revoke existing active sessions when password is changed or reset
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
    return true;
  }
  return false;
}

export function createAuthChallenge(params: {
  userId: string | null;
  identifier: string;
  channel: "email" | "mobile";
  purpose: "login_otp" | "password_reset";
}): { ok: true; code: string; expiresAt: string } | { ok: false; error: string } {
  const db = getDatabase();
  if (!db) return memDb.createAuthChallenge(params);
  const cleanId = params.identifier.trim().toLowerCase();
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

  const recentRow = db
    .prepare(
      `SELECT COUNT(*) as count FROM auth_challenges
       WHERE identifier = ? AND purpose = ? AND created_at >= ?`
    )
    .get(cleanId, params.purpose, tenMinutesAgo) as { count: number };

  if (recentRow.count >= 5) {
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

  // Invalidate prior active codes for the same identifier + purpose
  db.prepare(
    `UPDATE auth_challenges SET consumed_at = ?
     WHERE identifier = ? AND purpose = ? AND consumed_at IS NULL`
  ).run(nowIso, cleanId, params.purpose);

  db.prepare(`
    INSERT INTO auth_challenges (
      id, user_id, identifier, channel, purpose, code_hash, attempts, expires_at, consumed_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, NULL, ?)
  `).run(
    crypto.randomUUID(),
    params.userId,
    cleanId,
    params.channel,
    params.purpose,
    codeHash,
    expiresAt,
    nowIso
  );

  return { ok: true, code, expiresAt };
}

export function verifyAndConsumeAuthChallenge(params: {
  identifier: string;
  purpose: "login_otp" | "password_reset";
  code: string;
}): { ok: true; userId: string | null } | { ok: false; error: string } {
  const db = getDatabase();
  if (!db) return memDb.verifyAndConsumeAuthChallenge(params);
  const cleanId = params.identifier.trim().toLowerCase();
  const row = db
    .prepare(
      `SELECT * FROM auth_challenges
       WHERE identifier = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(cleanId, params.purpose) as Record<string, unknown> | undefined;

  if (!row) {
    return {
      ok: false,
      error: "No active verification code found. Please request a new code.",
    };
  }

  const expiresAt = String(row.expires_at);
  if (new Date(expiresAt).getTime() < Date.now()) {
    db.prepare("UPDATE auth_challenges SET consumed_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      String(row.id)
    );
    return {
      ok: false,
      error: "This verification code has expired. Please request a fresh code.",
    };
  }

  const attempts = Number(row.attempts || 0);
  if (attempts >= 5) {
    return {
      ok: false,
      error: "Maximum verification attempts exceeded. Please request a new code.",
    };
  }

  const matched = verifyChallengeCodeHash(
    params.code,
    cleanId,
    params.purpose,
    String(row.code_hash)
  );

  if (!matched) {
    const nextAttempts = attempts + 1;
    db.prepare("UPDATE auth_challenges SET attempts = ? WHERE id = ?").run(
      nextAttempts,
      String(row.id)
    );
    const remaining = Math.max(0, 5 - nextAttempts);
    return {
      ok: false,
      error:
        remaining > 0
          ? `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Maximum verification attempts exceeded. Please request a new code.",
    };
  }

  db.prepare("UPDATE auth_challenges SET consumed_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    String(row.id)
  );

  return {
    ok: true,
    userId: row.user_id ? String(row.user_id) : null,
  };
}

export function createSession(userId: string): { id: string; expires_at: string } {
  const db = getDatabase();
  if (!db) return memDb.createSession(userId);
  const id = crypto.randomUUID();
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(`
    INSERT INTO sessions (id, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(id, userId, expires, now.toISOString());
  return { id, expires_at: expires };
}

export function getUserBySessionId(sessionId: string): User | null {
  const db = getDatabase();
  if (!db) return memDb.getUserBySessionId(sessionId);
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? LIMIT 1`
    )
    .get(sessionId) as Record<string, unknown> | undefined;
  if (!row) return null;
  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
    return null;
  }
  return mapUserRow(row);
}

export function deleteSession(sessionId: string): void {
  const db = getDatabase();
  if (!db) {
    memDb.deleteSession(sessionId);
    return;
  }
  db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
}

export function deleteUserAccount(userId: string): boolean {
  const db = getDatabase();
  if (!db) return memDb.deleteUserAccount(userId);
  const res = db.prepare("DELETE FROM users WHERE id = ?").run(userId);
  return res.changes > 0;
}

// ---------- PROFILES ----------
export function getProfile(userId: string): UserProfile {
  const db = getDatabase();
  if (!db) return memDb.getProfile(userId);
  const row = db
    .prepare("SELECT * FROM profiles WHERE user_id = ? LIMIT 1")
    .get(userId) as Record<string, unknown> | undefined;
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
  return {
    user_id: String(row.user_id),
    age: row.age === null ? null : Number(row.age),
    date_of_birth: String(row.date_of_birth || ""),
    gender: (row.gender as UserProfile["gender"]) || "",
    marital_status: String(row.marital_status || ""),
    state: String(row.state || ""),
    district: String(row.district || ""),
    residence_type: (row.residence_type as UserProfile["residence_type"]) || "",
    occupation: String(row.occupation || ""),
    education_level: String(row.education_level || ""),
    annual_income_inr: row.annual_income_inr === null ? null : Number(row.annual_income_inr),
    income_range: String(row.income_range || ""),
    income_category: String(row.income_category || ""),
    social_category: String(row.social_category || ""),
    has_disability: Boolean(row.has_disability),
    disability_percentage:
      row.disability_percentage === null ? null : Number(row.disability_percentage),
    is_student: Boolean(row.is_student),
    is_farmer: Boolean(row.is_farmer),
    is_entrepreneur: Boolean(row.is_entrepreneur),
    household_context_note: decryptSensitive(
      row.encrypted_sensitive_notes ? String(row.encrypted_sensitive_notes) : ""
    ),
    updated_at: String(row.updated_at),
  };
}

export function upsertProfile(userId: string, data: Partial<UserProfile>): UserProfile {
  const db = getDatabase();
  if (!db) return memDb.upsertProfile(userId, data);
  const current = getProfile(userId);
  const merged = { ...current, ...data };
  const now = new Date().toISOString();
  const encryptedNotes = encryptSensitive(merged.household_context_note || "");

  db.prepare(`
    INSERT INTO profiles (
      user_id, age, date_of_birth, gender, marital_status, state, district,
      residence_type, occupation, education_level, annual_income_inr,
      income_range, income_category, social_category, has_disability,
      disability_percentage, is_student, is_farmer, is_entrepreneur,
      encrypted_sensitive_notes, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      age = excluded.age,
      date_of_birth = excluded.date_of_birth,
      gender = excluded.gender,
      marital_status = excluded.marital_status,
      state = excluded.state,
      district = excluded.district,
      residence_type = excluded.residence_type,
      occupation = excluded.occupation,
      education_level = excluded.education_level,
      annual_income_inr = excluded.annual_income_inr,
      income_range = excluded.income_range,
      income_category = excluded.income_category,
      social_category = excluded.social_category,
      has_disability = excluded.has_disability,
      disability_percentage = excluded.disability_percentage,
      is_student = excluded.is_student,
      is_farmer = excluded.is_farmer,
      is_entrepreneur = excluded.is_entrepreneur,
      encrypted_sensitive_notes = excluded.encrypted_sensitive_notes,
      updated_at = excluded.updated_at
  `).run(
    userId,
    merged.age,
    merged.date_of_birth || "",
    merged.gender || "",
    merged.marital_status || "",
    merged.state || "",
    merged.district || "",
    merged.residence_type || "",
    merged.occupation || "",
    merged.education_level || "",
    merged.annual_income_inr,
    merged.income_range || "",
    merged.income_category || "",
    merged.social_category || "",
    merged.has_disability ? 1 : 0,
    merged.disability_percentage,
    merged.is_student ? 1 : 0,
    merged.is_farmer ? 1 : 0,
    merged.is_entrepreneur ? 1 : 0,
    encryptedNotes,
    now
  );

  return getProfile(userId);
}

// ---------- SAVED SCHEMES ----------
export function listSavedSchemes(userId: string): SavedSchemeItem[] {
  const db = getDatabase();
  if (!db) return memDb.listSavedSchemes(userId);
  const savedRows = db
    .prepare("SELECT * FROM saved_schemes WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as Record<string, unknown>[];

  if (savedRows.length === 0) return [];

  const schemeById = new Map<string, Scheme>();
  for (const scheme of listSchemes()) {
    schemeById.set(scheme.scheme_id, scheme);
  }

  return savedRows.map((r) => {
    const schemeId = String(r.scheme_id);
    return {
      id: String(r.id),
      user_id: String(r.user_id),
      scheme_id: schemeId,
      notes: String(r.notes || ""),
      created_at: String(r.created_at),
      scheme: schemeById.get(schemeId) ?? undefined,
    };
  });
}

export function toggleSavedScheme(
  userId: string,
  schemeId: string,
  notes?: string
): { saved: boolean } {
  const db = getDatabase();
  if (!db) return memDb.toggleSavedScheme(userId, schemeId, notes);
  const existing = db
    .prepare("SELECT id FROM saved_schemes WHERE user_id = ? AND scheme_id = ?")
    .get(userId, schemeId) as { id: string } | undefined;

  if (existing && notes === undefined) {
    db.prepare("DELETE FROM saved_schemes WHERE id = ?").run(existing.id);
    return { saved: false };
  }
  if (existing && notes !== undefined) {
    db.prepare("UPDATE saved_schemes SET notes = ? WHERE id = ?").run(notes, existing.id);
    return { saved: true };
  }
  db.prepare(
    "INSERT INTO saved_schemes (id, user_id, scheme_id, notes, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(crypto.randomUUID(), userId, schemeId, notes || "", new Date().toISOString());
  return { saved: true };
}

// ---------- APPLICATIONS ----------
export function listApplications(userId: string): SchemeApplication[] {
  const db = getDatabase();
  if (!db) return memDb.listApplications(userId);
  const rows = db
    .prepare("SELECT * FROM applications WHERE user_id = ? ORDER BY updated_at DESC")
    .all(userId) as Record<string, unknown>[];

  if (rows.length === 0) return [];

  const schemeById = new Map<string, Scheme>();
  for (const scheme of listSchemes()) {
    schemeById.set(scheme.scheme_id, scheme);
  }

  return rows.map((r) => {
    const schemeId = String(r.scheme_id);
    return {
      id: String(r.id),
      user_id: String(r.user_id),
      scheme_id: schemeId,
      stage: r.stage as ApplicationStage,
      reference_note: String(r.reference_note || ""),
      applied_date: r.applied_date ? String(r.applied_date) : null,
      next_action: String(r.next_action || ""),
      updated_at: String(r.updated_at),
      scheme: schemeById.get(schemeId) ?? undefined,
    };
  });
}

export function upsertApplication(params: {
  user_id: string;
  scheme_id: string;
  stage: ApplicationStage;
  reference_note?: string;
  applied_date?: string | null;
  next_action?: string;
}): SchemeApplication {
  const db = getDatabase();
  if (!db) return memDb.upsertApplication(params);
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO applications (id, user_id, scheme_id, stage, reference_note, applied_date, next_action, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, scheme_id) DO UPDATE SET
      stage = excluded.stage,
      reference_note = excluded.reference_note,
      applied_date = excluded.applied_date,
      next_action = excluded.next_action,
      updated_at = excluded.updated_at
  `).run(
    crypto.randomUUID(),
    params.user_id,
    params.scheme_id,
    params.stage,
    params.reference_note || "",
    params.applied_date || null,
    params.next_action || "",
    now
  );

  const row = db
    .prepare("SELECT * FROM applications WHERE user_id = ? AND scheme_id = ?")
    .get(params.user_id, params.scheme_id) as Record<string, unknown>;

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    scheme_id: String(row.scheme_id),
    stage: row.stage as ApplicationStage,
    reference_note: String(row.reference_note || ""),
    applied_date: row.applied_date ? String(row.applied_date) : null,
    next_action: String(row.next_action || ""),
    updated_at: String(row.updated_at),
    scheme: getSchemeBySlugOrId(String(row.scheme_id)) ?? undefined,
  };
}

export function deleteApplication(userId: string, schemeId: string): boolean {
  const db = getDatabase();
  if (!db) return memDb.deleteApplication(userId, schemeId);
  const res = db
    .prepare("DELETE FROM applications WHERE user_id = ? AND scheme_id = ?")
    .run(userId, schemeId);
  return res.changes > 0;
}

// ---------- DOCUMENT PROGRESS ----------
export function getDocumentProgress(userId: string): Record<string, boolean> {
  const db = getDatabase();
  if (!db) return memDb.getDocumentProgress(userId);
  const rows = db
    .prepare("SELECT scheme_id, document_name, is_ready FROM document_progress WHERE user_id = ?")
    .all(userId) as Array<{ scheme_id: string; document_name: string; is_ready: number }>;

  const map: Record<string, boolean> = {};
  for (const r of rows) {
    map[`${r.scheme_id}::${r.document_name}`] = Boolean(r.is_ready);
  }
  return map;
}

export function setDocumentProgress(
  userId: string,
  schemeId: string,
  documentName: string,
  isReady: boolean
): void {
  const db = getDatabase();
  if (!db) {
    memDb.setDocumentProgress(userId, schemeId, documentName, isReady);
    return;
  }
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO document_progress (id, user_id, scheme_id, document_name, is_ready, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, scheme_id, document_name) DO UPDATE SET
      is_ready = excluded.is_ready,
      updated_at = excluded.updated_at
  `).run(crypto.randomUUID(), userId, schemeId, documentName, isReady ? 1 : 0, now);
}

// ---------- REMINDERS ----------
export function listReminders(userId: string): ReminderItem[] {
  const db = getDatabase();
  if (!db) return memDb.listReminders(userId);
  const rows = db
    .prepare(
      `SELECT r.*, s.name as scheme_name
       FROM reminders r
       LEFT JOIN schemes s ON s.scheme_id = r.scheme_id
       WHERE r.user_id = ?
       ORDER BY r.is_read ASC, r.created_at DESC`
    )
    .all(userId) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    user_id: String(r.user_id),
    scheme_id: r.scheme_id ? String(r.scheme_id) : null,
    title: String(r.title),
    message: String(r.message),
    due_date: r.due_date ? String(r.due_date) : null,
    is_read: Boolean(r.is_read),
    created_at: String(r.created_at),
    scheme_name: r.scheme_name ? String(r.scheme_name) : undefined,
  }));
}

export function createReminder(params: {
  user_id: string;
  scheme_id?: string | null;
  title: string;
  message: string;
  due_date?: string | null;
}): ReminderItem {
  const db = getDatabase();
  if (!db) return memDb.createReminder(params);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO reminders (id, user_id, scheme_id, title, message, due_date, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    id,
    params.user_id,
    params.scheme_id || null,
    params.title,
    params.message,
    params.due_date || null,
    now
  );
  return listReminders(params.user_id).find((r) => r.id === id)!;
}

export function markReminderRead(userId: string, reminderId: string, isRead = true): void {
  const db = getDatabase();
  if (!db) {
    memDb.markReminderRead(userId, reminderId, isRead);
    return;
  }
  db.prepare("UPDATE reminders SET is_read = ? WHERE id = ? AND user_id = ?").run(
    isRead ? 1 : 0,
    reminderId,
    userId
  );
}

export function deleteReminder(userId: string, reminderId: string): void {
  const db = getDatabase();
  if (!db) {
    memDb.deleteReminder(userId, reminderId);
    return;
  }
  db.prepare("DELETE FROM reminders WHERE id = ? AND user_id = ?").run(
    reminderId,
    userId
  );
}

// ---------- SERVICE CENTERS ----------
function getAllServiceCentersCached(db: DatabaseSync): ServiceCenter[] {
  if (globalForDb.__govtconnect_centers_cache) {
    return globalForDb.__govtconnect_centers_cache;
  }
  const rows = db
    .prepare("SELECT * FROM service_centers ORDER BY state ASC, district ASC, name ASC")
    .all() as Record<string, unknown>[];

  const mapped: ServiceCenter[] = rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    service_type: String(r.service_type),
    government_level: r.government_level as ServiceCenter["government_level"],
    state: String(r.state),
    district: String(r.district),
    address: String(r.address),
    timings: String(r.timings),
    helpline: r.helpline ? String(r.helpline) : null,
    official_url: sanitizeExternalUrl(
      r.official_url ? String(r.official_url) : null
    ),
    verification_status: r.verification_status as ServiceCenter["verification_status"],
  }));
  globalForDb.__govtconnect_centers_cache = mapped;
  return mapped;
}

export function listServiceCenters(filters?: {
  state?: string;
  district?: string;
  q?: string;
}): ServiceCenter[] {
  const db = getDatabase();
  if (!db) return memDb.listServiceCenters(filters);

  let items = getAllServiceCentersCached(db);

  if (filters?.state && filters.state !== "All") {
    items = items.filter(
      (i) => i.state === "All India" || i.state === filters.state
    );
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
}

// ---------- FEEDBACK & SUPPORT ----------
export function listFeedbackTickets(userId?: string): FeedbackTicket[] {
  const db = getDatabase();
  if (!db) return memDb.listFeedbackTickets(userId);
  const rows = userId
    ? (db
        .prepare("SELECT * FROM feedback_tickets WHERE user_id = ? ORDER BY created_at DESC")
        .all(userId) as Record<string, unknown>[])
    : (db
        .prepare("SELECT * FROM feedback_tickets ORDER BY created_at DESC")
        .all() as Record<string, unknown>[]);

  return rows.map((r) => ({
    id: String(r.id),
    user_id: r.user_id ? String(r.user_id) : null,
    ticket_type: r.ticket_type as FeedbackTicket["ticket_type"],
    scheme_id: r.scheme_id ? String(r.scheme_id) : null,
    subject: String(r.subject),
    description: String(r.description),
    contact_email: r.contact_email ? String(r.contact_email) : null,
    status: r.status as FeedbackTicket["status"],
    resolution_note: r.resolution_note ? String(r.resolution_note) : null,
    created_at: String(r.created_at),
  }));
}

export function createFeedbackTicket(params: {
  user_id?: string | null;
  ticket_type: FeedbackTicket["ticket_type"];
  scheme_id?: string | null;
  subject: string;
  description: string;
  contact_email?: string | null;
}): FeedbackTicket {
  const db = getDatabase();
  if (!db) return memDb.createFeedbackTicket(params);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO feedback_tickets (id, user_id, ticket_type, scheme_id, subject, description, contact_email, status, resolution_note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'open', NULL, ?)
  `).run(
    id,
    params.user_id || null,
    params.ticket_type,
    params.scheme_id || null,
    params.subject,
    params.description,
    params.contact_email || null,
    now
  );
  return listFeedbackTickets().find((t) => t.id === id)!;
}

export function updateFeedbackTicketStatus(
  ticketId: string,
  status: FeedbackTicket["status"],
  resolutionNote?: string
): void {
  const db = getDatabase();
  if (!db) {
    memDb.updateFeedbackTicketStatus(ticketId, status, resolutionNote);
    return;
  }
  db.prepare(
    "UPDATE feedback_tickets SET status = ?, resolution_note = ? WHERE id = ?"
  ).run(status, resolutionNote || null, ticketId);
}

// ---------- CONTENT VERIFICATION & ANALYTICS ----------
export function listVerificationLogs(schemeId?: string): VerificationLog[] {
  const db = getDatabase();
  if (!db) return memDb.listVerificationLogs(schemeId);
  const rows = schemeId
    ? (db
        .prepare(
          `SELECT vl.*, u.full_name as verifier_name
           FROM verification_logs vl
           LEFT JOIN users u ON u.id = vl.verifier_id
           WHERE vl.scheme_id = ?
           ORDER BY vl.verified_at DESC`
        )
        .all(schemeId) as Record<string, unknown>[])
    : (db
        .prepare(
          `SELECT vl.*, u.full_name as verifier_name
           FROM verification_logs vl
           LEFT JOIN users u ON u.id = vl.verifier_id
           ORDER BY vl.verified_at DESC
           LIMIT 50`
        )
        .all() as Record<string, unknown>[]);

  return rows.map((r) => ({
    id: String(r.id),
    scheme_id: String(r.scheme_id),
    verifier_id: r.verifier_id ? String(r.verifier_id) : null,
    verifier_name: r.verifier_name ? String(r.verifier_name) : "System",
    previous_status: r.previous_status ? String(r.previous_status) : null,
    new_status: String(r.new_status),
    notes: String(r.notes),
    verified_at: String(r.verified_at),
  }));
}

export function verifySchemeContent(params: {
  scheme_id: string;
  verifier_id: string;
  new_status: Scheme["verification_status"];
  scheme_status?: Scheme["status"];
  notes: string;
  is_demonstration_data?: boolean;
}): Scheme | null {
  const db = getDatabase();
  if (!db) return memDb.verifySchemeContent(params);

  const existing = getSchemeBySlugOrId(params.scheme_id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  db.prepare(`
    INSERT INTO verification_logs (id, scheme_id, verifier_id, previous_status, new_status, notes, verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    existing.scheme_id,
    params.verifier_id,
    existing.verification_status,
    params.new_status,
    params.notes,
    now
  );

  return updateScheme(existing.scheme_id, {
    verification_status: params.new_status,
    status: params.scheme_status ?? existing.status,
    last_verified_date: params.new_status === "unverified" ? existing.last_verified_date : today,
    is_demonstration_data:
      params.is_demonstration_data ?? (params.new_status !== "verified_official"),
  });
}

export function recordAnalyticsEvent(
  eventType: string,
  metadata: Record<string, unknown> = {}
): void {
  try {
    const db = getDatabase();
    if (!db) {
      memDb.recordAnalyticsEvent(eventType, metadata);
      return;
    }
    db.prepare(
      "INSERT INTO analytics_events (event_type, metadata, created_at) VALUES (?, ?, ?)"
    ).run(eventType, JSON.stringify(metadata), new Date().toISOString());
  } catch {
    // Non-blocking analytics
  }
}

export function getAdminAnalytics() {
  const db = getDatabase();
  if (!db) return memDb.getAdminAnalytics();
  const schemes = listSchemes();
  const usersCount = (
    db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }
  ).c;
  const applicationsCount = (
    db.prepare("SELECT COUNT(*) as c FROM applications").get() as { c: number }
  ).c;
  const openTicketsCount = (
    db
      .prepare("SELECT COUNT(*) as c FROM feedback_tickets WHERE status != 'resolved'")
      .get() as { c: number }
  ).c;
  const recentEvents = db
    .prepare("SELECT event_type, COUNT(*) as count FROM analytics_events GROUP BY event_type")
    .all() as Array<{ event_type: string; count: number }>;

  const byCategory: Record<string, number> = {};
  const byVerification: Record<string, number> = {};
  for (const s of schemes) {
    byCategory[s.category] = (byCategory[s.category] || 0) + 1;
    byVerification[s.verification_status] =
      (byVerification[s.verification_status] || 0) + 1;
  }

  return {
    totalSchemes: schemes.length,
    totalUsers: usersCount,
    totalApplications: applicationsCount,
    openTicketsCount,
    byCategory,
    byVerification,
    recentEvents,
  };
}

export function exportUserData(userId: string) {
  const user = findUserById(userId);
  if (!user) return null;
  return {
    exportedAt: new Date().toISOString(),
    platformNotice:
      "GovtConnect Personal Data Export. Never share passwords or sensitive IDs.",
    account: user,
    profile: getProfile(userId),
    savedSchemes: listSavedSchemes(userId).map((s) => ({
      scheme_id: s.scheme_id,
      scheme_name: s.scheme?.name,
      notes: s.notes,
      saved_at: s.created_at,
    })),
    applications: listApplications(userId).map((a) => ({
      scheme_id: a.scheme_id,
      scheme_name: a.scheme?.name,
      stage: a.stage,
      reference_note: a.reference_note,
      applied_date: a.applied_date,
      next_action: a.next_action,
    })),
    reminders: listReminders(userId),
    feedbackTickets: listFeedbackTickets(userId),
  };
}

// ---------- DISCOVERY CATEGORIES (DATA-DRIVEN) ----------

function mapCategoryRow(row: Record<string, unknown>): DiscoveryCategory {
  return {
    id: String(row.id),
    slug: String(row.slug),
    legacy_slug: row.legacy_slug ? String(row.legacy_slug) : null,
    title: String(row.title),
    short_title: String(row.short_title),
    description: String(row.description),
    intro: String(row.intro),
    overview: String(row.overview),
    audience: String(row.audience),
    icon_name: String(row.icon_name || "LayoutGrid"),
    illustration_key: String(row.illustration_key || "civic"),
    subcategories: safeJsonParse<CategorySubcategory[]>(
      String(row.subcategories || "[]"),
      []
    ),
    available_benefits: safeJsonParse<string[]>(
      String(row.available_benefits || "[]"),
      []
    ),
    eligibility_conditions: safeJsonParse<string[]>(
      String(row.eligibility_conditions || "[]"),
      []
    ),
    financial_assistance_summary: String(row.financial_assistance_summary || ""),
    essential_documents: safeJsonParse<string[]>(
      String(row.essential_documents || "[]"),
      []
    ),
    faqs: safeJsonParse<CategoryFAQ[]>(String(row.faqs || "[]"), []),
    related_slugs: safeJsonParse<string[]>(String(row.related_slugs || "[]"), []),
    match_rules: safeJsonParse<CategoryMatchRules>(
      String(row.match_rules || "{}"),
      {}
    ),
    sort_order: Number(row.sort_order ?? 100),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function getAllCategoriesCached(db: DatabaseSync): DiscoveryCategory[] {
  if (globalForDb.__govtconnect_categories_cache) {
    return globalForDb.__govtconnect_categories_cache;
  }
  const rows = db
    .prepare("SELECT * FROM categories ORDER BY sort_order ASC, title ASC")
    .all() as Record<string, unknown>[];
  const mapped = rows.map(mapCategoryRow);
  globalForDb.__govtconnect_categories_cache = mapped;
  return mapped;
}

export function listDiscoveryCategories(
  includeInactive = false
): DiscoveryCategory[] {
  const db = getDatabase();
  if (!db) return memDb.listDiscoveryCategories(includeInactive);
  const all = getAllCategoriesCached(db);
  return includeInactive ? all : all.filter((c) => c.is_active);
}

export function getDiscoveryCategoryBySlug(
  slug: string
): DiscoveryCategory | null {
  const db = getDatabase();
  if (!db) return memDb.getDiscoveryCategoryBySlug(slug);
  return (
    getAllCategoriesCached(db).find(
      (c) => c.is_active && (c.slug === slug || c.legacy_slug === slug)
    ) ?? null
  );
}

export function createDiscoveryCategory(
  input: SeedDiscoveryCategory
): DiscoveryCategory {
  const db = getDatabase();
  if (!db) return memDb.createDiscoveryCategory(input);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO categories (
      id, slug, legacy_slug, title, short_title, description, intro, overview,
      audience, icon_name, illustration_key, subcategories, available_benefits,
      eligibility_conditions, financial_assistance_summary, essential_documents,
      faqs, related_slugs, match_rules, sort_order, is_active, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?
    )
  `).run(
    id,
    input.slug,
    input.legacy_slug ?? null,
    input.title,
    input.short_title,
    input.description,
    input.intro,
    input.overview,
    input.audience,
    input.icon_name,
    input.illustration_key,
    JSON.stringify(input.subcategories),
    JSON.stringify(input.available_benefits),
    JSON.stringify(input.eligibility_conditions),
    input.financial_assistance_summary,
    JSON.stringify(input.essential_documents),
    JSON.stringify(input.faqs),
    JSON.stringify(input.related_slugs),
    JSON.stringify(input.match_rules),
    input.sort_order,
    input.is_active ? 1 : 0,
    now,
    now
  );

  invalidateCategoriesCache();
  const created = db
    .prepare("SELECT * FROM categories WHERE id = ? LIMIT 1")
    .get(id) as Record<string, unknown>;
  return mapCategoryRow(created);
}

export function deleteDiscoveryCategory(slugOrId: string): boolean {
  const db = getDatabase();
  if (!db) return memDb.deleteDiscoveryCategory(slugOrId);
  const res = db
    .prepare("DELETE FROM categories WHERE id = ? OR slug = ?")
    .run(slugOrId, slugOrId);
  if (res.changes > 0) invalidateCategoriesCache();
  return res.changes > 0;
}

// ---------- SAVED ELIGIBILITY ASSESSMENTS ----------
export function saveEligibilityAssessment(params: {
  userId: string;
  title: string;
  input: EligibilityInput;
  results: EligibilityResult[];
}): SavedEligibilityAssessment {
  const db = getDatabase();
  if (!db) return memDb.saveEligibilityAssessment(params);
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

  db.prepare(`
    INSERT INTO eligibility_assessments (
      id, user_id, title, input_json, summary_json, results_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.userId,
    params.title.trim() || "Eligibility Assessment",
    JSON.stringify(params.input),
    JSON.stringify(summary),
    JSON.stringify(snapshot),
    now
  );

  return {
    id,
    user_id: params.userId,
    title: params.title.trim() || "Eligibility Assessment",
    input: params.input,
    summary,
    results_snapshot: snapshot,
    created_at: now,
  };
}

export function listEligibilityAssessments(
  userId: string
): SavedEligibilityAssessment[] {
  const db = getDatabase();
  if (!db) return memDb.listEligibilityAssessments(userId);
  const rows = db
    .prepare(
      "SELECT * FROM eligibility_assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 20"
    )
    .all(userId) as Record<string, unknown>[];

  return rows.map((row) => ({
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title),
    input: safeJsonParse<EligibilityInput>(String(row.input_json), {
      age: null,
      gender: "",
      state: "",
      district: "",
      residence_type: "",
      occupation: "",
      education_level: "",
      annual_income_inr: null,
      social_category: "",
      has_disability: false,
      disability_percentage: null,
      is_student: false,
      is_farmer: false,
      is_entrepreneur: false,
    }),
    summary: safeJsonParse<SavedEligibilityAssessment["summary"]>(
      String(row.summary_json),
      { eligible: 0, potential: 0, ineligible: 0, undetermined: 0 }
    ),
    results_snapshot: safeJsonParse<
      SavedEligibilityAssessment["results_snapshot"]
    >(String(row.results_json), []),
    created_at: String(row.created_at),
  }));
}

export function deleteEligibilityAssessment(
  userId: string,
  id: string
): boolean {
  const db = getDatabase();
  if (!db) return memDb.deleteEligibilityAssessment(userId, id);
  const res = db
    .prepare("DELETE FROM eligibility_assessments WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return res.changes > 0;
}

// ---------- MONITORING, MIGRATIONS & MAINTENANCE ----------
export interface SchemaMigrationRecord {
  version: string;
  description: string;
  applied_at: string;
}

export function listAppliedMigrations(): SchemaMigrationRecord[] {
  const db = getDatabase();
  if (!db) return memDb.listAppliedMigrations();
  const rows = db
    .prepare("SELECT version, description, applied_at FROM schema_migrations ORDER BY version ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    version: String(r.version),
    description: String(r.description),
    applied_at: String(r.applied_at),
  }));
}

export function getDatabaseHealthCheck(): {
  ok: boolean;
  engine: "sqlite" | "postgresql";
  latencyMs: number;
  latestMigration: string | null;
  schemeCount: number;
  serviceCenterCount: number;
} {
  const start = Date.now();
  const db = getDatabase();
  if (!db) return memDb.getDatabaseHealthCheck();
  const schemeCount = (
    db.prepare("SELECT COUNT(*) as c FROM schemes").get() as { c: number }
  ).c;
  const serviceCenterCount = (
    db.prepare("SELECT COUNT(*) as c FROM service_centers").get() as { c: number }
  ).c;
  const latestMig = db
    .prepare("SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1")
    .get() as { version?: string } | undefined;

  return {
    ok: true,
    engine: process.env.DATABASE_URL ? "postgresql" : "sqlite",
    latencyMs: Date.now() - start,
    latestMigration: latestMig?.version || null,
    schemeCount,
    serviceCenterCount,
  };
}

export interface LinkHealthCheckRecord {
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

export function recordLinkHealthCheck(
  entry: Omit<LinkHealthCheckRecord, "id" | "checked_at">
): LinkHealthCheckRecord {
  const db = getDatabase();
  if (!db) return memDb.recordLinkHealthCheck(entry);
  const id = crypto.randomUUID();
  const checked_at = new Date().toISOString();
  db.prepare(`
    INSERT INTO link_health_checks (
      id, target_type, target_id, target_name, url, http_status,
      health_status, latency_ms, error_summary, checked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    entry.target_type,
    entry.target_id,
    entry.target_name,
    entry.url,
    entry.http_status,
    entry.health_status,
    entry.latency_ms,
    entry.error_summary,
    checked_at
  );
  return { id, ...entry, checked_at };
}

export function listLatestLinkHealthChecks(): LinkHealthCheckRecord[] {
  const db = getDatabase();
  if (!db) return memDb.listLatestLinkHealthChecks();
  const rows = db
    .prepare(`
      SELECT lhc.*
      FROM link_health_checks lhc
      INNER JOIN (
        SELECT target_id, MAX(checked_at) AS max_checked
        FROM link_health_checks
        GROUP BY target_id
      ) latest
      ON lhc.target_id = latest.target_id AND lhc.checked_at = latest.max_checked
      ORDER BY lhc.checked_at DESC, lhc.target_name ASC
    `)
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    target_type: r.target_type as "scheme" | "service_center",
    target_id: String(r.target_id),
    target_name: String(r.target_name),
    url: String(r.url),
    http_status: r.http_status === null ? null : Number(r.http_status),
    health_status: r.health_status as LinkHealthCheckRecord["health_status"],
    latency_ms: r.latency_ms === null ? null : Number(r.latency_ms),
    error_summary: r.error_summary ? String(r.error_summary) : null,
    checked_at: String(r.checked_at),
  }));
}

export interface MonitoringEventRecord {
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

export function insertMonitoringEvent(params: {
  category: "error" | "performance" | "security";
  severity: "info" | "warn" | "error" | "critical";
  route: string;
  metric_name?: string | null;
  metric_value?: number | null;
  message: string;
  context?: Record<string, unknown>;
}): void {
  try {
    const db = getDatabase();
    if (!db) {
      memDb.insertMonitoringEvent(params);
      return;
    }
    db.prepare(`
      INSERT INTO monitoring_events (
        category, severity, route, metric_name, metric_value, message, context_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      params.category,
      params.severity,
      params.route.slice(0, 120),
      params.metric_name || null,
      params.metric_value ?? null,
      params.message.slice(0, 500),
      JSON.stringify(params.context || {}),
      new Date().toISOString()
    );
  } catch {
    // Monitoring writes must remain non-blocking
  }
}

export function listMonitoringEvents(limit = 40): MonitoringEventRecord[] {
  const db = getDatabase();
  if (!db) return memDb.listMonitoringEvents(limit);
  const rows = db
    .prepare("SELECT * FROM monitoring_events ORDER BY id DESC LIMIT ?")
    .all(limit) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    category: r.category as MonitoringEventRecord["category"],
    severity: r.severity as MonitoringEventRecord["severity"],
    route: String(r.route),
    metric_name: r.metric_name ? String(r.metric_name) : null,
    metric_value: r.metric_value === null ? null : Number(r.metric_value),
    message: String(r.message),
    context: safeJsonParse<Record<string, unknown>>(String(r.context_json || "{}"), {}),
    created_at: String(r.created_at),
  }));
}

export function getPerformanceMetricsSummary() {
  const db = getDatabase();
  if (!db) return memDb.getPerformanceMetricsSummary();
  const rows = db
    .prepare(`
      SELECT metric_name, COUNT(*) as samples, AVG(metric_value) as avg_value, MAX(metric_value) as max_value
      FROM monitoring_events
      WHERE category = 'performance' AND metric_name IS NOT NULL AND metric_value IS NOT NULL
      GROUP BY metric_name
    `)
    .all() as Array<{
      metric_name: string;
      samples: number;
      avg_value: number;
      max_value: number;
    }>;

  const errorCount24h = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM monitoring_events
         WHERE category = 'error' AND created_at >= ?`
      )
      .get(new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) as { c: number }
  ).c;

  return {
    metrics: rows.map((r) => ({
      name: r.metric_name,
      samples: Number(r.samples),
      avgValue: Math.round(Number(r.avg_value) * 100) / 100,
      maxValue: Math.round(Number(r.max_value) * 100) / 100,
    })),
    errorCount24h,
  };
}

export interface MaintenanceRunRecord {
  id: string;
  run_type: "link_check" | "catalog_audit" | "cron_sweep" | "backup_export";
  triggered_by: string;
  summary: Record<string, unknown>;
  status: "completed" | "partial" | "failed";
  created_at: string;
}

export function recordMaintenanceRun(params: {
  run_type: MaintenanceRunRecord["run_type"];
  triggered_by: string;
  summary: Record<string, unknown>;
  status: MaintenanceRunRecord["status"];
}): MaintenanceRunRecord {
  const db = getDatabase();
  if (!db) return memDb.recordMaintenanceRun(params);
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();
  db.prepare(`
    INSERT INTO maintenance_runs (id, run_type, triggered_by, summary_json, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.run_type,
    params.triggered_by,
    JSON.stringify(params.summary),
    params.status,
    created_at
  );
  return { id, ...params, created_at };
}

export function listMaintenanceRuns(limit = 15): MaintenanceRunRecord[] {
  const db = getDatabase();
  if (!db) return memDb.listMaintenanceRuns(limit);
  const rows = db
    .prepare("SELECT * FROM maintenance_runs ORDER BY created_at DESC LIMIT ?")
    .all(limit) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    run_type: r.run_type as MaintenanceRunRecord["run_type"],
    triggered_by: String(r.triggered_by),
    summary: safeJsonParse<Record<string, unknown>>(String(r.summary_json || "{}"), {}),
    status: r.status as MaintenanceRunRecord["status"],
    created_at: String(r.created_at),
  }));
}



