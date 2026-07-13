import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { estimateTokensFromText } from "./sources.js";

const MCP_CONFIG_CANDIDATES = [
  ".mcp.json",
  ".claude/settings.json",
  ".cursor/mcp.json",
  ".continue/mcp.json"
];

export async function collectToolInventory(options = {}) {
  const projectPath = path.resolve(options.projectPath || process.cwd());
  const items = [];
  const warnings = [];

  for (const relative of MCP_CONFIG_CANDIDATES) {
    const filePath = path.join(projectPath, relative);
    if (!(await exists(filePath))) {
      continue;
    }
    let config;
    try {
      config = JSON.parse(await readFile(filePath, "utf8"));
    } catch {
      warnings.push(`mcpConfig.unparseable:${relative}`);
      continue;
    }
    const parsed = inventoryFromMcpConfig(config, {
      source: relative
    });
    items.push(...parsed.items);
    warnings.push(...parsed.warnings);
  }

  return {
    toolInventory: stableItems(items),
    warnings: [...new Set(warnings)].sort()
  };
}

export function inventoryFromMcpConfig(config, context = {}) {
  const entries = parseMcpEntries(config);
  const items = [];
  const warnings = [];
  for (const entry of entries) {
    const rowItems = rowsFromServer(entry, context.source || "mcp-config");
    items.push(...rowItems);
    if (rowItems.some((item) => item.visibility === "config_only")) {
      warnings.push(`schemaUnavailable:${entry.name}`);
    }
  }
  return { items, warnings };
}

export function parseMcpEntries(config) {
  if (!isObject(config)) {
    return [];
  }
  if (isObject(config.mcpServers)) {
    return Object.entries(config.mcpServers).map(([name, cfg]) => ({ name, cfg: isObject(cfg) ? cfg : {} }));
  }
  if (Array.isArray(config.servers)) {
    return config.servers.map((item, index) => ({ name: item?.name || `server-${index + 1}`, cfg: isObject(item) ? item : {} }));
  }
  if (isObject(config.servers)) {
    return Object.entries(config.servers).map(([name, cfg]) => ({ name, cfg: isObject(cfg) ? cfg : {} }));
  }
  return [];
}

function rowsFromServer(entry, source) {
  const cfg = entry.cfg || {};
  const schemas = extractToolSchemas(cfg);
  if (schemas.length === 0) {
    return [makeInventoryItem({
      serverName: entry.name,
      toolName: null,
      visibility: "config_only",
      schemaText: "",
      cfg,
      source,
      warnings: ["schemaUnavailable"]
    })];
  }
  return schemas.map((tool) => makeInventoryItem({
    serverName: entry.name,
    toolName: tool.name,
    visibility: "embedded_schema",
    schemaText: JSON.stringify(tool.schema || tool),
    cfg,
    source,
    warnings: []
  }));
}

function extractToolSchemas(cfg) {
  const candidates = [];
  for (const key of ["tools", "toolSchemas", "tool_schemas", "schemas"]) {
    const value = cfg[key];
    if (Array.isArray(value)) {
      candidates.push(...value);
    } else if (isObject(value)) {
      candidates.push(...Object.entries(value).map(([name, schema]) => ({ name, schema })));
    }
  }
  return candidates
    .filter((item) => item && typeof item === "object")
    .map((item, index) => ({
      name: item.name || item.toolName || item.id || `tool-${index + 1}`,
      schema: item.schema || item.inputSchema || item.parameters || item
    }));
}

function makeInventoryItem({ serverName, toolName, visibility, schemaText, cfg, source, warnings }) {
  const schemaBytes = Buffer.byteLength(schemaText || "", "utf8");
  const categories = classifySensitiveCategories(`${serverName} ${toolName || ""} ${cfg.command || ""} ${cfg.url || ""}`);
  return {
    serverName,
    toolName,
    visibility,
    schemaBytes,
    estimatedSchemaTokens: schemaBytes > 0 ? estimateTokensFromText(schemaText) : null,
    sensitiveCategories: categories,
    toolRisk: {
      origin: cfg.package || cfg.command || cfg.url || "unknown",
      transport: cfg.url ? "remote" : "local",
      executionLocation: cfg.url ? "remote" : "local",
      credentialRef: credentialRefs(cfg),
      declaredScopes: Array.isArray(cfg.scopes) ? cfg.scopes.map(String) : [],
      mutatesState: categories.some((category) => ["file_write", "deploy", "package_publish", "scm_mutation"].includes(category)),
      egress: Boolean(cfg.url) || categories.includes("network"),
      allowlistStatus: hasAllowList(cfg) ? "declared" : "unknown",
      packageProvenance: cfg.package || cfg.command ? "declared" : "unknown",
      promptInjectionSignals: [],
      toolPoisoningSignals: []
    },
    lastUsedAt: null,
    source,
    warnings
  };
}

function classifySensitiveCategories(text) {
  const lower = String(text || "").toLowerCase();
  const categories = [];
  if (/\bshell|bash|exec|terminal|command\b/.test(lower)) categories.push("shell");
  if (/\bwrite|edit|patch|filesystem|file\b/.test(lower)) categories.push("file_write");
  if (/\bhttp|url|web|fetch|curl|browser|network\b/.test(lower)) categories.push("network");
  if (/\bsecret|credential|token|keychain|vault\b/.test(lower)) categories.push("secrets");
  if (/\bdeploy|release|publish\b/.test(lower)) categories.push("deploy");
  if (/\bnpm|package|registry|pypi\b/.test(lower)) categories.push("package_publish");
  if (/\bgit|github|pull request|commit|branch\b/.test(lower)) categories.push("scm_mutation");
  if (/\bbrowser|chrome|playwright\b/.test(lower)) categories.push("browser");
  return [...new Set(categories)].sort();
}

function credentialRefs(cfg) {
  const refs = [];
  for (const [key, value] of Object.entries(cfg || {})) {
    if (/key|token|secret|password|credential/i.test(key)) {
      refs.push(key);
      continue;
    }
    if (key === "env" && isObject(value)) {
      for (const envKey of Object.keys(value)) {
        if (/key|token|secret|password|credential/i.test(envKey)) {
          refs.push(envKey);
        }
      }
    }
  }
  return [...new Set(refs)].sort();
}

function hasAllowList(cfg) {
  return ["toolAllowlist", "tool_allowlist", "allowedTools", "allowed_tools", "toolFilters"].some((key) => Array.isArray(cfg[key]) && cfg[key].length > 0);
}

function stableItems(items) {
  return items.sort((left, right) => left.serverName.localeCompare(right.serverName) || String(left.toolName || "").localeCompare(String(right.toolName || "")));
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
