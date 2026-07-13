import { readFile } from "node:fs/promises";
import path from "node:path";
import { redactText } from "../core/redaction.js";

export async function collectEvidence(options = {}) {
  const evidence = [];
  const warnings = [];

  if (options.testCommand || options.testStatus || options.testResultFile) {
    const testEvidence = await collectTestEvidence(options);
    evidence.push(testEvidence);
    warnings.push(...(testEvidence.warnings || []));
  } else {
    warnings.push("evidence.tests.missing");
  }

  evidence.push(await collectOptionalEvidence("security", options.securityEvidence));
  evidence.push(await collectOptionalEvidence("ci", options.ciEvidence));
  evidence.push(await collectOptionalEvidence("review", options.reviewEvidence));

  return {
    evidence: evidence.filter(Boolean),
    warnings: [...new Set(warnings)].sort()
  };
}

function hasPassingTestEvidence(evidence) {
  return evidence.some((item) => item.kind === "test" && item.status === "passed");
}

export { hasPassingTestEvidence };

async function collectTestEvidence(options) {
  const warnings = [];
  let status = normalizeStatus(options.testStatus);
  let summary = options.testCommand ? `Command recorded: ${options.testCommand}` : "Test evidence supplied.";
  let redactedSnippet;

  if (options.testResultFile) {
    const fileEvidence = await readEvidenceFile(options.testResultFile);
    redactedSnippet = fileEvidence.redactedSnippet;
    summary = fileEvidence.summary;
    if (status === "unknown") {
      status = inferStatus(fileEvidence.text);
    }
  }

  if (options.testCommand && status !== "passed") {
    warnings.push("evidence.tests.commandWithoutPassedStatus");
  }

  return {
    kind: "test",
    source: options.testResultFile ? path.resolve(options.testResultFile) : "cli",
    status,
    capturedAt: new Date().toISOString(),
    summary,
    redactedSnippet,
    warnings
  };
}

async function collectOptionalEvidence(kind, filePath) {
  if (!filePath) {
    return {
      kind,
      source: "not supplied",
      status: "unknown",
      capturedAt: new Date().toISOString(),
      summary: `${kind} evidence was not supplied.`,
      redactedSnippet: "",
      warnings: [`evidence.${kind}.missing`]
    };
  }
  const fileEvidence = await readEvidenceFile(filePath);
  return {
    kind,
    source: path.resolve(filePath),
    status: inferStatus(fileEvidence.text),
    capturedAt: new Date().toISOString(),
    summary: fileEvidence.summary,
    redactedSnippet: fileEvidence.redactedSnippet,
    warnings: []
  };
}

async function readEvidenceFile(filePath) {
  const text = await readFile(path.resolve(filePath), "utf8");
  const snippet = redactText(text.slice(0, 1200));
  return {
    text,
    redactedSnippet: snippet,
    summary: snippet.split(/\r?\n/).find(Boolean) || "Evidence file supplied."
  };
}

function normalizeStatus(value) {
  const normalized = String(value || "unknown").toLowerCase();
  if (normalized === "passed" || normalized === "failed" || normalized === "unknown") {
    return normalized;
  }
  return "unknown";
}

function inferStatus(text) {
  const lower = String(text || "").toLowerCase();
  if (/\b(fail|failed|error)\b/.test(lower)) {
    return "failed";
  }
  if (/\b(pass|passed|ok|success)\b/.test(lower)) {
    return "passed";
  }
  return "unknown";
}
