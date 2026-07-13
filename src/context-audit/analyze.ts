import os from "node:os";
import path from "node:path";
import { runAudit, createAuditReport } from "../commands/audit.js";
import { loadConfig } from "../core/config.js";
import { SCHEMA_VERSION } from "../core/schema.js";
import { collectContextSources } from "./sources.js";
import { collectToolInventory } from "./tools.js";

export async function analyzeContextAudit(options = {}) {
  const projectPath = path.resolve(options.pathArg || options.projectPath || process.cwd());
  const configResult = await loadConfig({
    configPath: options.config,
    cwd: projectPath,
    cliOverrides: {
      outputDir: options.outputDir
    }
  });
  const includeHome = options.includeHome !== false;
  const auditResult = await runAudit({
    projectPath,
    homeDir: os.homedir(),
    includeHomeChecks: includeHome
  });
  const auditReport = createAuditReport(auditResult);
  const contextSources = await collectContextSources({
    projectPath,
    homeDir: os.homedir(),
    includeHome
  });
  const toolResult = await collectToolInventory({ projectPath });
  const startupContextTax = summarizeContextTax(contextSources, toolResult.toolInventory);
  const warnings = [
    ...(configResult.warnings || []),
    ...(toolResult.warnings || [])
  ];

  return {
    schemaVersion: SCHEMA_VERSION.contextAudit,
    generatedAt: new Date().toISOString(),
    command: "context-audit",
    path: auditReport.path,
    input: {
      path: projectPath,
      includeHome
    },
    score: auditReport.score,
    findings: auditReport.findings,
    checked: auditReport.checked,
    contextSources,
    toolInventory: toolResult.toolInventory,
    startupContextTax,
    toolSummary: summarizeTools(toolResult.toolInventory),
    recommendations: buildRecommendations(contextSources, toolResult.toolInventory, auditReport.findings),
    sourceConfidence: toolResult.warnings.some((warning) => warning.startsWith("schemaUnavailable")) ? "medium" : "high",
    warnings,
    notes: [
      "Local-only startup context and Bill of Tools audit.",
      "MCP schema token estimates are reported only when schemas are locally available."
    ],
    artifacts: {
      written: []
    },
    privacy: {
      localOnly: true,
      sourceContentPersisted: false,
      credentialValuesPersisted: false,
      redactionApplied: true
    }
  };
}

function summarizeContextTax(contextSources, toolInventory) {
  const sourceTokens = contextSources.reduce((sum, source) => sum + (source.estimatedTokens || 0), 0);
  const schemaTokens = toolInventory.reduce((sum, item) => sum + (item.estimatedSchemaTokens || 0), 0);
  return {
    estimatedTokens: sourceTokens + schemaTokens,
    contextSourceTokens: sourceTokens,
    toolSchemaTokens: schemaTokens,
    sourceCount: contextSources.length,
    toolRows: toolInventory.length
  };
}

function summarizeTools(toolInventory) {
  const byVisibility = {};
  let schemaUnavailable = 0;
  for (const item of toolInventory) {
    byVisibility[item.visibility] = (byVisibility[item.visibility] || 0) + 1;
    if ((item.warnings || []).includes("schemaUnavailable")) {
      schemaUnavailable += 1;
    }
  }
  return {
    totalRows: toolInventory.length,
    byVisibility,
    schemaUnavailable,
    estimatedSchemaTokens: toolInventory.reduce((sum, item) => sum + (item.estimatedSchemaTokens || 0), 0)
  };
}

function buildRecommendations(contextSources, toolInventory, findings) {
  const recs = new Set();
  const topSource = [...contextSources].sort((left, right) => (right.estimatedTokens || 0) - (left.estimatedTokens || 0))[0];
  if (topSource && topSource.estimatedTokens > 2000) {
    recs.add(`Trim or split ${topSource.path}; it is the largest startup context source.`);
  }
  if (toolInventory.some((item) => item.visibility === "config_only")) {
    recs.add("Export or inspect MCP schemas when available; current config-only tools cannot be assigned precise schema tax.");
  }
  for (const finding of findings || []) {
    if (finding.recommendation) {
      recs.add(finding.recommendation);
    }
  }
  return [...recs].slice(0, 8);
}
