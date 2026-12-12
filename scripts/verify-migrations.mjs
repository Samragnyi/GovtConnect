#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const migrationsDir = path.join(root, "database", "migrations");
const rollbacksDir = path.join(root, "database", "rollbacks");

const migrations = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();
const rollbacks = fs
  .readdirSync(rollbacksDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (migrations.length === 0) {
  console.error("No migration SQL files found in database/migrations");
  process.exit(1);
}

for (const file of migrations) {
  const prefix = file.split("_")[0];
  const matchingRollback = rollbacks.find((r) => r.startsWith(`${prefix}_rollback`));
  if (!matchingRollback) {
    console.error(`Missing corresponding rollback script for migration ${file}`);
    process.exit(1);
  }
  const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
  if (!sql.includes("BEGIN;") || !sql.includes("COMMIT;")) {
    console.error(`Migration ${file} must be wrapped in BEGIN; ... COMMIT;`);
    process.exit(1);
  }
  if (!sql.includes("schema_migrations")) {
    console.error(`Migration ${file} must record its version in schema_migrations`);
    process.exit(1);
  }

  const rbSql = fs.readFileSync(path.join(rollbacksDir, matchingRollback), "utf8");
  if (!rbSql.includes("BEGIN;") || !rbSql.includes("COMMIT;")) {
    console.error(`Rollback ${matchingRollback} must be wrapped in BEGIN; ... COMMIT;`);
    process.exit(1);
  }
}

console.log(
  `Verified ${migrations.length} migration/rollback pairs successfully:`,
  migrations.join(", ")
);
