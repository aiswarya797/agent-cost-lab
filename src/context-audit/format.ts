export function formatContextAuditJson(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function formatContextAuditMarkdown(report, options = {}) {
  const lines = [];
  if (options.deprecationNote) {
    lines.push("> `audit` is a compatibility alias. Use `context-audit` for the MVP report shape.", "");
  }
  lines.push(
    "# Agent Cost Lab context-audit",
    `- Path: ${report.path}`,
    `- Schema: ${report.schemaVersion}`,
    `- Startup context tax: ${report.startupContextTax.estimatedTokens} estimated tokens`,
    `- Findings: ${report.findings.length}`,
    "",
    "## Top Context Sources",
    "| Path | Type | Bytes | Est. tokens |",
    "| --- | --- | ---: | ---: |"
  );
  for (const source of [...(report.contextSources || [])].sort((left, right) => (right.estimatedTokens || 0) - (left.estimatedTokens || 0)).slice(0, 10)) {
    lines.push(`| ${source.path} | ${source.sourceType} | ${source.bytes} | ${source.estimatedTokens} |`);
  }

  lines.push(
    "",
    "## Bill Of Tools",
    "| Server | Tool | Visibility | Schema tokens | Sensitive categories | Warnings |",
    "| --- | --- | --- | ---: | --- | --- |"
  );
  for (const item of report.toolInventory || []) {
    lines.push(`| ${item.serverName} | ${item.toolName || ""} | ${item.visibility} | ${item.estimatedSchemaTokens ?? "unknown"} | ${(item.sensitiveCategories || []).join(", ")} | ${(item.warnings || []).join(", ")} |`);
  }

  lines.push("", "## Recommendations");
  for (const recommendation of report.recommendations || []) {
    lines.push(`- ${recommendation}`);
  }

  if (Array.isArray(report.warnings) && report.warnings.length > 0) {
    lines.push("", "## Warnings");
    for (const warning of report.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  if (Array.isArray(report.artifacts?.written) && report.artifacts.written.length > 0) {
    lines.push("", "## Artifacts");
    for (const artifact of report.artifacts.written) {
      lines.push(`- ${artifact.format}: ${artifact.path}`);
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}
