import { artifactWarnings, normalizeArtifactFormat, planArtifact, writePlannedArtifact } from "../core/artifacts.js";
import { attachArtifact } from "../core/schema.js";
import { redactObject } from "../core/redaction.js";
import { analyzeContextAudit } from "../context-audit/analyze.js";
import { formatContextAuditJson, formatContextAuditMarkdown } from "../context-audit/format.js";

export async function runContextAuditCommand(options = {}) {
  const report = await analyzeContextAudit(options);
  let safeReport = redactObject(report);
  const format = options.json ? "json" : (options.format || "md");
  const artifactDir = options.outputDir;

  if (artifactDir) {
    const artifactFormat = normalizeArtifactFormat(format);
    const planned = await planArtifact({
      outputDir: artifactDir,
      inputName: `context-audit-${safeReport.input.path}`,
      format: artifactFormat
    });
    const warnings = await artifactWarnings(planned.outputDir);
    safeReport.warnings = [...new Set([...(safeReport.warnings || []), ...warnings])];
    attachArtifact(safeReport, {
      path: planned.path,
      format: planned.format
    });
    await writePlannedArtifact(
      planned,
      planned.format === "md"
        ? formatContextAuditMarkdown(safeReport, { deprecationNote: options.alias === "audit" })
        : formatContextAuditJson(safeReport)
    );
  }

  const output = format === "json"
    ? formatContextAuditJson(safeReport)
    : formatContextAuditMarkdown(safeReport, { deprecationNote: options.alias === "audit" });

  return {
    output,
    exitCode: 0,
    report: safeReport
  };
}
