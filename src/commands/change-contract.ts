import path from "node:path";
import { loadConfig } from "../core/config.js";
import { artifactWarnings, normalizeArtifactFormat, planArtifact, writePlannedArtifact } from "../core/artifacts.js";
import { redactObject } from "../core/redaction.js";
import { attachArtifact, SCHEMA_VERSION } from "../core/schema.js";
import { analyzeContextAudit } from "../context-audit/analyze.js";
import { collectGitState } from "../change-contract/git.js";
import { linkSessions } from "../change-contract/sessions.js";
import { collectEvidence } from "../change-contract/evidence.js";
import { evaluatePolicies } from "../change-contract/policy.js";
import { collapseReadiness } from "../change-contract/readiness.js";
import { formatChangeContractJson, formatChangeContractMarkdown } from "../change-contract/format.js";

export async function runChangeContractCommand(options = {}) {
  const cwd = path.resolve(options.pathArg || process.cwd());
  const configResult = await loadConfig({
    cwd,
    configPath: options.config,
    cliOverrides: {
      githubMode: options.githubMode,
      outputDir: options.outputDir
    }
  });
  const config = configResult.config;
  const githubMode = options.githubMode || config.github.mode || "off";
  const warnings = [...(configResult.warnings || [])];
  if (githubMode !== "off") {
    warnings.push(`github.${githubMode}.notImplementedMvp`);
  }

  const git = await collectGitState({
    cwd,
    base: options.base
  });
  const sessions = await linkSessions({
    usageInput: options.usageInput,
    sourceDir: options.sourceDir,
    sessionId: options.sessionId,
    since: options.since,
    until: options.until,
    projectPath: cwd,
    config
  });
  const evidenceResult = await collectEvidence(options);
  const contextReport = await analyzeContextAudit({
    projectPath: cwd,
    includeHome: false,
    config: options.config
  });

  const contract = {
    schemaVersion: SCHEMA_VERSION.changeContract,
    generatedAt: new Date().toISOString(),
    command: "change-contract",
    intent: options.intent || "unspecified",
    branch: git.branch,
    baseRef: git.baseRef,
    input: {
      path: cwd,
      githubMode
    },
    git,
    changedFiles: git.changedFiles,
    linkedSessions: sessions.linkedSessions,
    costSummary: sessions.costSummary,
    contextSummary: {
      startupContextTax: contextReport.startupContextTax,
      topSources: [...contextReport.contextSources].sort((left, right) => (right.estimatedTokens || 0) - (left.estimatedTokens || 0)).slice(0, 8)
    },
    toolSummary: contextReport.toolSummary,
    evidence: evidenceResult.evidence,
    policyResults: [],
    readiness: {
      status: "warn",
      reason: "Policies have not been evaluated."
    },
    sourceConfidence: sessions.costSummary.sourceConfidence || "medium",
    warnings: [...new Set([
      ...warnings,
      ...(sessions.warnings || []),
      ...(sessions.costSummary.warnings || []),
      ...(evidenceResult.warnings || []),
      ...(contextReport.warnings || [])
    ])].sort(),
    notes: [
      "Local-only AI Change Contract.",
      "Default GitHub mode is off; MVP does not invoke gh or network services."
    ],
    artifacts: {
      written: []
    },
    privacy: {
      localOnly: true,
      githubMode,
      ghInvoked: false,
      networkInvoked: false,
      rawPromptsPersisted: false,
      fullToolOutputsPersisted: false,
      redactionApplied: true
    },
    metadata: {
      aiDisclosure: options.aiDisclosure
    }
  };
  contract.policyResults = evaluatePolicies(contract, config);
  contract.readiness = collapseReadiness(contract.policyResults, contract.evidence);

  let safeContract = redactObject(contract);
  const format = options.format || "md";
  const artifactDir = options.outputDir || config.outputDir || ".agent-cost-lab/change-contract";
  const planned = await planArtifact({
    outputDir: artifactDir,
    inputName: `change-contract-${git.branch}-${options.intent || "contract"}`,
    format: normalizeArtifactFormat(format)
  });
  const artifactGitWarnings = await artifactWarnings(planned.outputDir);
  safeContract.warnings = [...new Set([...(safeContract.warnings || []), ...artifactGitWarnings])].sort();
  attachArtifact(safeContract, {
    path: planned.path,
    format: planned.format
  });
  await writePlannedArtifact(
    planned,
    planned.format === "md" ? formatChangeContractMarkdown(safeContract) : formatChangeContractJson(safeContract)
  );

  const output = format === "json"
    ? formatChangeContractJson(safeContract)
    : formatChangeContractMarkdown(safeContract);

  return {
    output,
    exitCode: safeContract.readiness.status === "block" ? 1 : 0,
    report: safeContract
  };
}
