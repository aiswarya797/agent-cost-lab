import { hasPassingTestEvidence } from "./evidence.js";

export function evaluatePolicies(contract, config = {}) {
  const policy = config.policy || {};
  const budgets = config.budgets || {};
  const sources = config.policySources || {};
  return [
    testsRequired(contract, policy.tests_required || "warn", sources.tests_required || "default"),
    securityEvidenceRequired(contract, config, policy.security_evidence_required || "warn", sources.security_evidence_required || "default"),
    budgetSessionUsd(contract, budgets.sessionUsd, policy.budget_session_usd || "warn", sources.budget_session_usd || "default"),
    mcpSchemaTokens(contract, budgets.mcpSchemaTokens, policy.mcp_schema_tokens || "warn", sources.mcp_schema_tokens || "default"),
    largeChange(contract, budgets, policy.large_change || "warn", sources.large_change || "default"),
    aiDisclosureRequired(contract, policy.ai_disclosure_required || "off", sources.ai_disclosure_required || "default")
  ];
}

function testsRequired(contract, severity, configuredBy) {
  const evidence = contract.evidence || [];
  const passed = hasPassingTestEvidence(evidence);
  const commandOnly = evidence.some((item) => item.kind === "test" && item.summary?.includes("Command recorded") && item.status !== "passed");
  if (passed) {
    return result("tests_required", severity, "pass", "Passing test evidence was supplied.", evidence.filter((item) => item.kind === "test"), configuredBy);
  }
  return result("tests_required", severity, severityToStatus(severity), commandOnly
    ? "--test-command records intent but is not proof without --test-status passed or passing result output."
    : "No passing local test evidence was supplied.", evidence.filter((item) => item.kind === "test"), configuredBy);
}

function securityEvidenceRequired(contract, config, severity, configuredBy) {
  const sensitive = sensitiveChangedFiles(contract.changedFiles || [], config.sensitivePaths || []);
  const securityEvidence = (contract.evidence || []).filter((item) => item.kind === "security" && item.source !== "not supplied");
  if (sensitive.length === 0 || securityEvidence.length > 0) {
    return result("security_evidence_required", severity, "pass", sensitive.length === 0 ? "No sensitive paths changed." : "Security evidence was supplied.", securityEvidence, configuredBy);
  }
  return result("security_evidence_required", severity, severityToStatus(severity), `Sensitive paths changed without security evidence: ${sensitive.slice(0, 5).join(", ")}`, [], configuredBy);
}

function budgetSessionUsd(contract, limit, severity, configuredBy) {
  const total = contract.costSummary?.totalEstimatedCost;
  const unknownPricing = hasUnknownPricing(contract.costSummary);
  if (unknownPricing) {
    return result("budget_session_usd", severity, severityToStatus(severity), "Unknown model pricing lowers budget confidence for linked sessions.", [], configuredBy);
  }
  if (!Number.isFinite(limit) || !Number.isFinite(total)) {
    return result("budget_session_usd", severity, "pass", "No session budget threshold was configured or no cost was available.", [], configuredBy);
  }
  if (total <= limit) {
    return result("budget_session_usd", severity, "pass", `Estimated linked session cost ${total} is within budget ${limit}.`, [], configuredBy);
  }
  return result("budget_session_usd", severity, severityToStatus(severity), `Estimated linked session cost ${total} exceeds budget ${limit}.`, [], configuredBy);
}

function mcpSchemaTokens(contract, limit, severity, configuredBy) {
  const total = contract.toolSummary?.estimatedSchemaTokens || 0;
  const unavailable = contract.toolSummary?.schemaUnavailable || 0;
  if (unavailable > 0) {
    return result("mcp_schema_tokens", severity, severityToStatus(severity), `${unavailable} configured tool row(s) do not expose schemas.`, [], configuredBy);
  }
  if (!Number.isFinite(limit) || total <= limit) {
    return result("mcp_schema_tokens", severity, "pass", `Known MCP schema tax ${total} is within threshold.`, [], configuredBy);
  }
  return result("mcp_schema_tokens", severity, severityToStatus(severity), `Known MCP schema tax ${total} exceeds threshold ${limit}.`, [], configuredBy);
}

function largeChange(contract, budgets, severity, configuredBy) {
  const files = contract.git?.totals?.filesChanged || 0;
  const loc = contract.git?.totals?.changedLoc || 0;
  const fileLimit = budgets.changedFilesWarn || 20;
  const locLimit = budgets.changedLocWarn || 800;
  if (files <= fileLimit && loc <= locLimit) {
    return result("large_change", severity, "pass", "Change size is below configured thresholds.", [], configuredBy);
  }
  return result("large_change", severity, severityToStatus(severity), `Change size exceeds threshold: files=${files}/${fileLimit}, loc=${loc}/${locLimit}.`, [], configuredBy);
}

function aiDisclosureRequired(contract, severity, configuredBy) {
  if (severity === "off") {
    return result("ai_disclosure_required", severity, "not_applicable", "AI disclosure policy is disabled.", [], configuredBy);
  }
  const text = `${contract.intent || ""} ${contract.metadata?.aiDisclosure || ""}`.toLowerCase();
  if (text.includes("ai") || text.includes("agent") || text.includes("codex") || text.includes("claude")) {
    return result("ai_disclosure_required", severity, "pass", "AI assistance disclosure is present.", [], configuredBy);
  }
  return result("ai_disclosure_required", severity, severityToStatus(severity), "AI assistance disclosure is missing.", [], configuredBy);
}

function sensitiveChangedFiles(files, configuredPaths) {
  return files
    .filter((file) => {
      const lower = file.path.toLowerCase();
      const risk = (file.riskFlags || []).length > 0;
      return risk || configuredPaths.some((pattern) => matchesPathPattern(lower, pattern));
    })
    .map((file) => file.path);
}

function matchesPathPattern(filePath, pattern) {
  const normalized = String(pattern || "").toLowerCase().replace(/\\/g, "/");
  if (!normalized) {
    return false;
  }
  if (normalized.endsWith("/**")) {
    return filePath.startsWith(normalized.slice(0, -3));
  }
  return filePath === normalized || filePath.includes(`/${normalized}/`) || filePath.includes(normalized);
}

function severityToStatus(severity) {
  if (severity === "off") {
    return "not_applicable";
  }
  return severity === "block" ? "block" : "warn";
}

function hasUnknownPricing(costSummary = {}) {
  const warnings = costSummary.warnings || [];
  return costSummary.sourceConfidence === "low" && warnings.some((warning) => warning.includes("pricing.unknownModel"))
    || warnings.some((warning) => warning.includes("pricing.unknownModel"));
}

function result(id, severity, status, message, evidence, configuredBy) {
  return {
    id,
    severity,
    status,
    evidence,
    message,
    configuredBy,
    exitCodeImpact: status === "block" ? 1 : 0
  };
}
