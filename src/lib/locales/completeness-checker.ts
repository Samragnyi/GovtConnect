import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import {
  SUPPORTED_LANGUAGES,
  TRANSLATION_MODULES,
  isPluralForms,
  type SupportedLanguage,
  type TranslationModule,
} from "./engine";
import { UI_EN } from "./ui-en";
import { UI_HI } from "./ui-hi";
import { UI_BN } from "./ui-bn";

export interface DuplicateKeyFinding {
  file: string;
  path: string;
  line: number;
}

export interface MissingKeyFinding {
  key: string;
  presentIn: SupportedLanguage[];
  missingIn: SupportedLanguage[];
}

export interface EmptyValueFinding {
  lang: SupportedLanguage;
  key: string;
}

export interface PlaceholderMismatchFinding {
  key: string;
  byLanguage: Record<SupportedLanguage, string[]>;
}

export interface DuplicateValueWithinModuleFinding {
  lang: SupportedLanguage;
  module: string;
  value: string;
  keys: string[];
}

export interface ModuleStats {
  module: string;
  en: number;
  hi: number;
  bn: number;
  missingInEn: number;
  missingInHi: number;
  missingInBn: number;
}

export interface CompletenessReport {
  passed: boolean;
  requiredModules: readonly TranslationModule[];
  missingModules: Record<SupportedLanguage, string[]>;
  extraModules: Record<SupportedLanguage, string[]>;
  totalKeysByLanguage: Record<SupportedLanguage, number>;
  moduleStats: ModuleStats[];
  missingKeys: MissingKeyFinding[];
  duplicateKeys: DuplicateKeyFinding[];
  emptyValues: EmptyValueFinding[];
  placeholderMismatches: PlaceholderMismatchFinding[];
  duplicateValuesWithinModule: DuplicateValueWithinModuleFinding[];
}

function getPropertyNameText(name: ts.PropertyName): string | null {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNumericLiteral(name) ||
    ts.isNoSubstitutionTemplateLiteral(name)
  ) {
    return name.text;
  }
  return null;
}

/**
 * Parses a TypeScript source file using the TypeScript AST parser and detects
 * any duplicate object literal property keys at any nesting level.
 */
export function findDuplicateKeysInSource(
  sourceText: string,
  fileLabel = "dictionary.ts"
): DuplicateKeyFinding[] {
  const sourceFile = ts.createSourceFile(
    fileLabel,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );
  const findings: DuplicateKeyFinding[] = [];

  function inspectObjectLiteral(
    node: ts.ObjectLiteralExpression,
    pathPrefix: string
  ) {
    const seen = new Set<string>();
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) {
        const keyName = getPropertyNameText(prop.name);
        if (!keyName) continue;
        const fullPath = pathPrefix ? `${pathPrefix}.${keyName}` : keyName;
        if (seen.has(keyName)) {
          const { line } = sourceFile.getLineAndCharacterOfPosition(
            prop.name.getStart(sourceFile)
          );
          findings.push({
            file: fileLabel,
            path: fullPath,
            line: line + 1,
          });
        } else {
          seen.add(keyName);
        }

        if (ts.isPropertyAssignment(prop) && ts.isObjectLiteralExpression(prop.initializer)) {
          inspectObjectLiteral(prop.initializer, fullPath);
        }
      } else if (ts.isMethodDeclaration(prop)) {
        const keyName = getPropertyNameText(prop.name);
        if (keyName) {
          const fullPath = pathPrefix ? `${pathPrefix}.${keyName}` : keyName;
          if (seen.has(keyName)) {
            const { line } = sourceFile.getLineAndCharacterOfPosition(
              prop.name.getStart(sourceFile)
            );
            findings.push({
              file: fileLabel,
              path: fullPath,
              line: line + 1,
            });
          } else {
            seen.add(keyName);
          }
        }
      } else if (ts.isSpreadAssignment(prop)) {
        if (ts.isObjectLiteralExpression(prop.expression)) {
          inspectObjectLiteral(prop.expression, pathPrefix);
        }
      }
    }
  }

  function walk(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.initializer) {
      if (ts.isObjectLiteralExpression(node.initializer)) {
        inspectObjectLiteral(node.initializer, "");
        return;
      }
    }
    ts.forEachChild(node, walk);
  }

  walk(sourceFile);
  return findings;
}

function collectLeafEntries(
  obj: unknown,
  prefix = ""
): Array<{ key: string; value: unknown }> {
  if (typeof obj === "string" || isPluralForms(obj)) {
    return prefix ? [{ key: prefix, value: obj }] : [];
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return [];
  }
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    collectLeafEntries(v, prefix ? `${prefix}.${k}` : k)
  );
}

function extractPlaceholdersFromString(str: string): string[] {
  const found = new Set<string>();
  const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g;
  let match: RegExpExecArray | null = regex.exec(str);
  while (match) {
    const varName = match[1] || match[2];
    if (varName) found.add(varName);
    match = regex.exec(str);
  }
  return Array.from(found).sort();
}

function extractPlaceholders(value: unknown): string[] {
  if (typeof value === "string") {
    return extractPlaceholdersFromString(value);
  }
  if (isPluralForms(value)) {
    const combined = new Set<string>();
    for (const part of [value.zero, value.one, value.other]) {
      if (typeof part === "string") {
        for (const v of extractPlaceholdersFromString(part)) {
          combined.add(v);
        }
      }
    }
    return Array.from(combined).sort();
  }
  return [];
}

function isLeafEmpty(value: unknown): boolean {
  if (typeof value === "string") {
    return value.trim().length === 0;
  }
  if (isPluralForms(value)) {
    if (value.one.trim().length === 0 || value.other.trim().length === 0) {
      return true;
    }
    if (typeof value.zero === "string" && value.zero.trim().length === 0) {
      return true;
    }
    return false;
  }
  return true;
}

export function checkTranslationCompleteness(options?: {
  dictionaries?: Record<SupportedLanguage, Record<string, unknown>>;
  sourceFiles?: Partial<Record<SupportedLanguage, { label: string; content: string }>>;
}): CompletenessReport {
  const dictionaries: Record<SupportedLanguage, Record<string, unknown>> =
    options?.dictionaries ?? {
      en: UI_EN as unknown as Record<string, unknown>,
      hi: UI_HI as unknown as Record<string, unknown>,
      bn: UI_BN as unknown as Record<string, unknown>,
    };

  const requiredModuleSet = new Set<string>(TRANSLATION_MODULES);
  const missingModules: Record<SupportedLanguage, string[]> = {
    en: [],
    hi: [],
    bn: [],
  };
  const extraModules: Record<SupportedLanguage, string[]> = {
    en: [],
    hi: [],
    bn: [],
  };

  for (const lang of SUPPORTED_LANGUAGES) {
    const dict = dictionaries[lang] || {};
    const presentModules = Object.keys(dict);
    for (const req of TRANSLATION_MODULES) {
      if (!Object.prototype.hasOwnProperty.call(dict, req)) {
        missingModules[lang].push(req);
      }
    }
    for (const mod of presentModules) {
      if (!requiredModuleSet.has(mod)) {
        extraModules[lang].push(mod);
      }
    }
  }

  const maps: Record<SupportedLanguage, Map<string, unknown>> = {
    en: new Map(),
    hi: new Map(),
    bn: new Map(),
  };

  const emptyValues: EmptyValueFinding[] = [];
  const duplicateValuesWithinModule: DuplicateValueWithinModuleFinding[] = [];

  for (const lang of SUPPORTED_LANGUAGES) {
    const entries = collectLeafEntries(dictionaries[lang]);
    for (const { key, value } of entries) {
      maps[lang].set(key, value);
      if (isLeafEmpty(value)) {
        emptyValues.push({ lang, key });
      }
    }

    // Informational scan for identical string values within the same module
    const dictObj = dictionaries[lang] || {};
    for (const modName of TRANSLATION_MODULES) {
      const modVal = dictObj[modName];
      if (!modVal || typeof modVal !== "object") continue;
      const modLeaves = collectLeafEntries(modVal, modName);
      const valueToKeys = new Map<string, string[]>();
      for (const { key, value } of modLeaves) {
        if (typeof value !== "string") continue;
        const normalized = value.trim();
        const arr = valueToKeys.get(normalized) ?? [];
        arr.push(key);
        valueToKeys.set(normalized, arr);
      }
      for (const [val, keys] of valueToKeys) {
        if (keys.length > 1) {
          duplicateValuesWithinModule.push({
            lang,
            module: modName,
            value: val,
            keys,
          });
        }
      }
    }
  }

  const allKeys = new Set<string>();
  for (const lang of SUPPORTED_LANGUAGES) {
    for (const k of maps[lang].keys()) {
      allKeys.add(k);
    }
  }

  const missingKeys: MissingKeyFinding[] = [];
  const placeholderMismatches: PlaceholderMismatchFinding[] = [];

  for (const key of Array.from(allKeys).sort()) {
    const presentIn = SUPPORTED_LANGUAGES.filter((l) => maps[l].has(key));
    const missingIn = SUPPORTED_LANGUAGES.filter((l) => !maps[l].has(key));
    if (missingIn.length > 0) {
      missingKeys.push({ key, presentIn, missingIn });
      continue;
    }

    const byLanguage = {
      en: extractPlaceholders(maps.en.get(key)),
      hi: extractPlaceholders(maps.hi.get(key)),
      bn: extractPlaceholders(maps.bn.get(key)),
    };
    const enSig = JSON.stringify(byLanguage.en);
    if (
      JSON.stringify(byLanguage.hi) !== enSig ||
      JSON.stringify(byLanguage.bn) !== enSig
    ) {
      placeholderMismatches.push({ key, byLanguage });
    }
  }

  const moduleStats: ModuleStats[] = TRANSLATION_MODULES.map((mod) => {
    const prefix = `${mod}.`;
    const modAllKeys = Array.from(allKeys).filter((k) => k.startsWith(prefix));
    const enCount = Array.from(maps.en.keys()).filter((k) =>
      k.startsWith(prefix)
    ).length;
    const hiCount = Array.from(maps.hi.keys()).filter((k) =>
      k.startsWith(prefix)
    ).length;
    const bnCount = Array.from(maps.bn.keys()).filter((k) =>
      k.startsWith(prefix)
    ).length;

    return {
      module: mod,
      en: enCount,
      hi: hiCount,
      bn: bnCount,
      missingInEn: modAllKeys.filter((k) => !maps.en.has(k)).length,
      missingInHi: modAllKeys.filter((k) => !maps.hi.has(k)).length,
      missingInBn: modAllKeys.filter((k) => !maps.bn.has(k)).length,
    };
  });

  // AST duplicate property key checks on dictionary source files
  const duplicateKeys: DuplicateKeyFinding[] = [];
  const defaultSourcePaths: Record<SupportedLanguage, string> = {
    en: path.join(process.cwd(), "src/lib/locales/ui-en.ts"),
    hi: path.join(process.cwd(), "src/lib/locales/ui-hi.ts"),
    bn: path.join(process.cwd(), "src/lib/locales/ui-bn.ts"),
  };

  for (const lang of SUPPORTED_LANGUAGES) {
    const custom = options?.sourceFiles?.[lang];
    if (custom) {
      duplicateKeys.push(
        ...findDuplicateKeysInSource(custom.content, custom.label)
      );
    } else if (!options?.dictionaries) {
      const filePath = defaultSourcePaths[lang];
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, "utf8");
        duplicateKeys.push(
          ...findDuplicateKeysInSource(
            content,
            path.relative(process.cwd(), filePath)
          )
        );
      }
    }
  }

  const hasMissingModules = SUPPORTED_LANGUAGES.some(
    (l) => missingModules[l].length > 0
  );
  const hasExtraModules = SUPPORTED_LANGUAGES.some(
    (l) => extraModules[l].length > 0
  );

  const passed =
    !hasMissingModules &&
    !hasExtraModules &&
    missingKeys.length === 0 &&
    duplicateKeys.length === 0 &&
    emptyValues.length === 0 &&
    placeholderMismatches.length === 0;

  return {
    passed,
    requiredModules: TRANSLATION_MODULES,
    missingModules,
    extraModules,
    totalKeysByLanguage: {
      en: maps.en.size,
      hi: maps.hi.size,
      bn: maps.bn.size,
    },
    moduleStats,
    missingKeys,
    duplicateKeys,
    emptyValues,
    placeholderMismatches,
    duplicateValuesWithinModule,
  };
}

export function formatCompletenessReport(report: CompletenessReport): string {
  const lines: string[] = [];
  lines.push("====================================================");
  lines.push("GovtConnect Translation Completeness Report (en/hi/bn)");
  lines.push("====================================================");
  lines.push(
    `Totals: en=${report.totalKeysByLanguage.en}, hi=${report.totalKeysByLanguage.hi}, bn=${report.totalKeysByLanguage.bn}`
  );
  lines.push(`Canonical Modules (${report.requiredModules.length}):`);

  for (const m of report.moduleStats) {
    const status =
      m.missingInEn === 0 && m.missingInHi === 0 && m.missingInBn === 0
        ? "OK"
        : `MISSING (en:${m.missingInEn}, hi:${m.missingInHi}, bn:${m.missingInBn})`;
    lines.push(
      `  - ${m.module.padEnd(15)} en=${String(m.en).padStart(3)} | hi=${String(
        m.hi
      ).padStart(3)} | bn=${String(m.bn).padStart(3)}  [${status}]`
    );
  }

  lines.push("");
  lines.push(`Missing Keys: ${report.missingKeys.length}`);
  for (const mk of report.missingKeys) {
    lines.push(
      `  - ${mk.key} (missing in: ${mk.missingIn.join(", ")})`
    );
  }

  lines.push(`Duplicate Keys (AST): ${report.duplicateKeys.length}`);
  for (const dk of report.duplicateKeys) {
    lines.push(`  - ${dk.file}:${dk.line} -> ${dk.path}`);
  }

  lines.push(`Empty Values: ${report.emptyValues.length}`);
  for (const ev of report.emptyValues) {
    lines.push(`  - [${ev.lang}] ${ev.key}`);
  }

  lines.push(`Placeholder Mismatches: ${report.placeholderMismatches.length}`);
  for (const pm of report.placeholderMismatches) {
    lines.push(
      `  - ${pm.key}: en=${JSON.stringify(pm.byLanguage.en)}, hi=${JSON.stringify(
        pm.byLanguage.hi
      )}, bn=${JSON.stringify(pm.byLanguage.bn)}`
    );
  }

  lines.push(
    `Same-Value Keys Within Module (Info): ${report.duplicateValuesWithinModule.length}`
  );
  for (const dv of report.duplicateValuesWithinModule) {
    lines.push(
      `  - [${dv.lang}:${dv.module}] "${dv.value}" -> ${dv.keys.join(", ")}`
    );
  }

  lines.push("");
  lines.push(`Status: ${report.passed ? "PASS (100% Complete)" : "FAIL"}`);
  lines.push("====================================================");
  return lines.join("\n");
}
