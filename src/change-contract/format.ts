export function formatChangeContractJson(contract) {
  return `${JSON.stringify(contract, null, 2)}\n`;
}

export function formatChangeContractMarkdown(contract) {
  const lines = [
    "# AI Change Contract",
    `- Intent: ${contract.intent || "unspecified"}`,
    `- Branch: ${contract.branch}`,
    `- Base: ${contract.baseRef}`,
    `- Readiness: ${contract.readiness.status}`,
    `- Generated: ${contract.generatedAt}`,
    "",
    "## Changed Files",
    "| Path | Status | + | - | Risk |",
    "| --- | --- | ---: | ---: | --- |"
  ];
  for (const file of contract.changedFiles || []) {
    lines.push(`| ${file.path} | ${file.status} | ${file.additions || 0} | ${file.deletions || 0} | ${(file.riskFlags || []).join(", ")} |`);
  }

  lines.push("", "## Linked Sessions");
  if ((contract.linkedSessions || []).length === 0) {
    lines.push("- No local usage sessions linked.");
  } else {
    for (const session of contract.linkedSessions) {
      lines.push(`- ${session.sessionId}: ${session.totalTokens || 0} tokens, est cost ${Number.isFinite(session.estimatedCost) ? session.estimatedCost : "unknown"}`);
    }
  }

  lines.push(
    "",
    "## Cost Summary",
    `- Total sessions: ${contract.costSummary.totalSessions}`,
    `- Total tokens: ${contract.costSummary.totalTokens}`,
    `- Estimated cost: ${contract.costSummary.totalEstimatedCost}`,
    "",
    "## Context And Tools",
    `- Startup context tax: ${contract.contextSummary.startupContextTax.estimatedTokens} estimated tokens`,
    `- Tool rows: ${contract.toolSummary.totalRows}`,
    `- Tool schema tokens: ${contract.toolSummary.estimatedSchemaTokens}`,
    "",
    "## Evidence"
  );
  for (const item of contract.evidence || []) {
    lines.push(`- ${item.kind}: ${item.status} (${item.source})`);
    if (item.summary) {
      lines.push(`  ${item.summary}`);
    }
  }

  lines.push("", "## Policies");
  for (const policy of contract.policyResults || []) {
    lines.push(`- ${policy.id}: ${policy.status} (${policy.severity}) - ${policy.message}`);
  }

  if (Array.isArray(contract.warnings) && contract.warnings.length > 0) {
    lines.push("", "## Warnings");
    for (const warning of contract.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  if (Array.isArray(contract.artifacts?.written) && contract.artifacts.written.length > 0) {
    lines.push("", "## Artifacts");
    for (const artifact of contract.artifacts.written) {
      lines.push(`- ${artifact.format}: ${artifact.path}`);
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}
