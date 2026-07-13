import { access, readFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_CONFIG_FILE = "agent-cost-lab.config.json";

const DEFAULT_CONFIG = {
  budgets: {
    sessionUsd: 5,
    mcpSchemaTokens: 12000,
    changedFilesWarn: 20,
    changedLocWarn: 800
  },
  github: {
    mode: "off"
  },
  policy: {
    tests_required: "warn",
    security_evidence_required: "warn",
    budget_session_usd: "warn",
    mcp_schema_tokens: "warn",
    large_change: "warn",
    ai_disclosure_required: "off"
  },
  pricing: {
    currency: "USD",
    models: {}
  },
  testCommands: [],
  sensitivePaths: ["auth", "secrets", ".github", "mcp", "package.json", "package-lock.json"],
  outputDir: undefined
};

export async function loadConfig(options = {}) {
  const cwd = path.resolve(options.cwd || process.cwd());
  const explicitPath = options.configPath ? path.resolve(cwd, options.configPath) : undefined;
  const configPath = explicitPath || path.join(cwd, DEFAULT_CONFIG_FILE);
  const warnings = [];
  let fileConfig = {};
  let loadedPath;

  if (await exists(configPath)) {
    try {
      fileConfig = JSON.parse(await readFile(configPath, "utf8"));
      loadedPath = configPath;
    } catch (error) {
      warnings.push(`config.unparseable:${configPath}`);
      fileConfig = {};
    }
  } else if (explicitPath) {
    warnings.push(`config.missing:${configPath}`);
  }

  const merged = normalizeConfig(deepMerge(DEFAULT_CONFIG, fileConfig || {}));
  const cliOverrides = options.cliOverrides || {};
  const withCli = normalizeConfig(applyCliOverrides(merged, cliOverrides));
  withCli.policySources = buildPolicySources(fileConfig, cliOverrides);

  return {
    config: withCli,
    path: loadedPath,
    warnings,
    source: loadedPath ? "config" : "default"
  };
}

function buildPolicySources(fileConfig = {}, cliOverrides = {}) {
  const sources = {};
  for (const id of Object.keys(DEFAULT_CONFIG.policy)) {
    sources[id] = "default";
    if (hasOwn(fileConfig?.policy, id)) {
      sources[id] = "config";
    }
    if (hasOwn(cliOverrides?.policy, id)) {
      sources[id] = "cli";
    }
  }
  return sources;
}

export function normalizeConfig(input = {}) {
  const output = deepMerge(DEFAULT_CONFIG, input || {});
  output.budgets = {
    sessionUsd: finiteNumber(output.budgets?.sessionUsd, DEFAULT_CONFIG.budgets.sessionUsd),
    mcpSchemaTokens: finiteNumber(output.budgets?.mcpSchemaTokens, DEFAULT_CONFIG.budgets.mcpSchemaTokens),
    changedFilesWarn: finiteNumber(output.budgets?.changedFilesWarn, DEFAULT_CONFIG.budgets.changedFilesWarn),
    changedLocWarn: finiteNumber(output.budgets?.changedLocWarn, DEFAULT_CONFIG.budgets.changedLocWarn)
  };
  output.github = {
    mode: normalizeGithubMode(output.github?.mode)
  };
  output.policy = normalizePolicyMap(output.policy);
  output.pricing = {
    currency: typeof output.pricing?.currency === "string" && output.pricing.currency.trim()
      ? output.pricing.currency.trim()
      : "USD",
    models: isPlainObject(output.pricing?.models) ? output.pricing.models : {}
  };
  output.testCommands = Array.isArray(output.testCommands)
    ? output.testCommands.map((item) => String(item)).filter(Boolean)
    : [];
  output.sensitivePaths = Array.isArray(output.sensitivePaths)
    ? output.sensitivePaths.map((item) => String(item)).filter(Boolean)
    : [...DEFAULT_CONFIG.sensitivePaths];
  output.outputDir = typeof output.outputDir === "string" && output.outputDir.trim()
    ? output.outputDir.trim()
    : undefined;
  return output;
}

export function applyCliOverrides(config, overrides = {}) {
  const next = deepMerge({}, config || {});
  if (overrides.githubMode !== undefined) {
    next.github = { ...(next.github || {}), mode: overrides.githubMode };
  }
  if (overrides.outputDir !== undefined) {
    next.outputDir = overrides.outputDir;
  }
  if (overrides.testCommands !== undefined) {
    next.testCommands = Array.isArray(overrides.testCommands) ? overrides.testCommands : [overrides.testCommands];
  }
  if (overrides.policy && isPlainObject(overrides.policy)) {
    next.policy = { ...(next.policy || {}), ...overrides.policy };
  }
  if (overrides.budgets && isPlainObject(overrides.budgets)) {
    next.budgets = { ...(next.budgets || {}), ...overrides.budgets };
  }
  return next;
}

export function normalizePolicySeverity(value, fallback = "warn") {
  const normalized = String(value || fallback).toLowerCase();
  if (normalized === "off" || normalized === "warn" || normalized === "block") {
    return normalized;
  }
  return fallback;
}

function normalizePolicyMap(policy = {}) {
  const defaults = DEFAULT_CONFIG.policy;
  const result = {};
  for (const id of Object.keys(defaults)) {
    result[id] = normalizePolicySeverity(policy?.[id], defaults[id]);
  }
  return result;
}

function normalizeGithubMode(value) {
  const normalized = String(value || "off").toLowerCase();
  if (normalized === "off" || normalized === "read" || normalized === "write") {
    return normalized;
  }
  return "off";
}

function finiteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function deepMerge(base, override) {
  if (!isPlainObject(base)) {
    return isPlainObject(override) ? deepMerge({}, override) : override;
  }
  const result = { ...base };
  if (!isPlainObject(override)) {
    return result;
  }
  for (const [key, value] of Object.entries(override)) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else if (Array.isArray(value)) {
      result[key] = [...value];
    } else {
      result[key] = value;
    }
  }
  return result;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOwn(value, key) {
  return isPlainObject(value) && Object.prototype.hasOwnProperty.call(value, key);
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
