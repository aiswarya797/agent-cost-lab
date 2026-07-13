export const SCHEMA_VERSION = {
  tokenBlame: "token-blame-report-v1",
  contextAudit: "context-audit-report-v1",
  changeContract: "change-contract-v1"
};

export function createReportEnvelope({ schemaVersion, command, input = {}, warnings = [], sourceConfidence = "medium", privacy = {} }) {
  return {
    schemaVersion,
    generatedAt: new Date().toISOString(),
    command,
    input,
    warnings: Array.isArray(warnings) ? warnings : [],
    sourceConfidence,
    artifacts: {
      written: []
    },
    privacy: {
      localOnly: true,
      rawPromptsPersisted: false,
      fullToolOutputsPersisted: false,
      redactionApplied: true,
      ...privacy
    }
  };
}

export function attachArtifact(report, artifact) {
  if (!report.artifacts || typeof report.artifacts !== "object") {
    report.artifacts = { written: [] };
  }
  if (!Array.isArray(report.artifacts.written)) {
    report.artifacts.written = [];
  }
  report.artifacts.written.push(artifact);
  return report;
}
