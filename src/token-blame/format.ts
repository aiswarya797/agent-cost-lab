export function formatTokenBlameText(report) {
  const lines = [
    "Agent Cost Lab token-blame",
    `Path: ${report.input.path}`,
    `Blame score: ${report.score.score}/${report.score.maxScore}`,
    `Summary sessions: ${report.summary.totalSessions}`,
    `Summary events: ${report.summary.totalEvents}`,
    `Drivers: ${report.drivers.length}`,
    "Totals:",
    `  inputTokens: ${report.summary.totalInputTokens}`,
    `  outputTokens: ${report.summary.totalOutputTokens}`,
    `  cacheWriteTokens: ${report.summary.totalCacheWriteTokens}`,
    `  cacheReadTokens: ${report.summary.totalCacheReadTokens}`,
    `  toolResultTokens: ${report.summary.totalToolResultTokens || 0}`,
    `  estimatedCost: ${typeof report.summary.totalEstimatedCost === "number" ? report.summary.totalEstimatedCost : "n/a"}`,
    `  estimatedCostWithoutCache: ${typeof report.summary.totalEstimatedCostWithoutCache === "number" ? report.summary.totalEstimatedCostWithoutCache : "n/a"}`,
    `  estimatedCacheSavings: ${typeof report.summary.totalEstimatedCacheSavings === "number" ? report.summary.totalEstimatedCacheSavings : "n/a"}`,
  "",
    "Findings:"
  ];

  if (Array.isArray(report.topSessions) && report.topSessions.length > 0) {
    lines.push("");
    lines.push("Top sessions by estimated cost:");
    for (const topSession of report.topSessions.slice(0, 3)) {
      lines.push(`  - ${topSession.sessionId}: ${typeof topSession.estimatedCost === "number" ? topSession.estimatedCost : topSession.totalTokens}`);
    }
  }

  if (Array.isArray(report.topProjectsByEstimatedCost) && report.topProjectsByEstimatedCost.length > 0) {
    lines.push("");
    lines.push("Top projects by estimated cost:");
    for (const topProject of report.topProjectsByEstimatedCost.slice(0, 3)) {
      lines.push(`  - ${topProject.projectPath}: ${typeof topProject.estimatedCost === "number" ? topProject.estimatedCost : topProject.totalTokens}`);
    }
  }

  if (Array.isArray(report.topModelsByEstimatedCost) && report.topModelsByEstimatedCost.length > 0) {
    lines.push("");
    lines.push("Top models by estimated cost:");
    for (const topModel of report.topModelsByEstimatedCost.slice(0, 3)) {
      lines.push(`  - ${topModel.model}: ${typeof topModel.estimatedCost === "number" ? topModel.estimatedCost : topModel.totalTokens}`);
    }
  }

  if (Array.isArray(report.topToolsByEstimatedCost) && report.topToolsByEstimatedCost.length > 0) {
    lines.push("");
    lines.push("Top tools by estimated cost:");
    for (const topTool of report.topToolsByEstimatedCost.slice(0, 3)) {
      lines.push(`  - ${topTool.toolName}: ${typeof topTool.estimatedCost === "number" ? topTool.estimatedCost : topTool.score}`);
    }
  }

  if (Array.isArray(report.topToolCategories) && report.topToolCategories.length > 0) {
    lines.push("");
    lines.push("Top tool categories:");
    for (const category of report.topToolCategories.slice(0, 3)) {
      lines.push(`  - ${category.category}: ${category.score}`);
    }
  }

  if (report.drivers.length === 0) {
    lines.push("  No high-confidence drivers were detected in this file.");
  } else {
    for (const driver of report.drivers) {
      lines.push(`  [${driver.severity}] ${driver.title}`);
      lines.push(`    id: ${driver.id}`);
      lines.push(`    scoreContribution: ${driver.scoreContribution}`);
      lines.push(`    affectedSessions (${driver.sampleSize}): ${driver.affectedSessions.join(", ") || "none"}`);
      lines.push(`    confidence: ${driver.confidence}`);
      lines.push(`    why: ${driver.why}`);
      lines.push(`    likelyFix: ${driver.likelyFix}`);
    }
  }

  if (report.drivers.length > 0) {
    lines.push("");
    lines.push("Top drivers:");
    const top = [...report.drivers]
      .sort((left, right) => right.scoreContribution - left.scoreContribution)
      .slice(0, 3);
    for (const driver of top) {
      lines.push(`  - ${driver.id}: ${driver.likelyFix}`);
    }
  }

  if (Array.isArray(report.healthySignals) && report.healthySignals.length > 0) {
    lines.push("");
    lines.push("Healthy signals:");
    for (const signal of report.healthySignals) {
      lines.push(`  [${signal.severity}] ${signal.title}`);
      lines.push(`    id: ${signal.id}`);
      lines.push(`    sessions (${signal.affectedSessions.length}): ${signal.affectedSessions.join(", ") || "none"}`);
      lines.push(`    confidence: ${signal.confidence}`);
      lines.push(`    why: ${signal.why}`);
    }
  }

  lines.push("");
  lines.push("Recommendations:");
  for (const recommendation of report.recommendations) {
    lines.push(`  - ${recommendation}`);
  }
  lines.push("");
  lines.push("Note: local parsing-only diagnostics, no external API calls.");

  if (Array.isArray(report.warnings) && report.warnings.length > 0) {
    lines.push("");
    lines.push("Warnings:");
    for (const warning of report.warnings) {
      lines.push(`  - ${warning}`);
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function formatTokenBlameTable(report) {
  const lines = [
    "# Agent Cost Lab token-blame",
    `Path: ${report.input.path}`,
    `Score: ${report.score.score}/${report.score.maxScore}`,
    `Findings: ${report.drivers.length}`,
    "",
    [
      "Session ID",
      "Project",
      "Models",
      "Input",
      "Output",
      "Cache Write",
      "Cache Read",
      "Total",
      "Est. Cost"
    ].join("\t")
  ];

  const sessions = Array.isArray(report.topSessions) ? report.topSessions : report.sessions;
  for (const session of sessions || []) {
    lines.push([
      session.sessionId,
      session.projectPath,
      Array.isArray(session.modelList) ? session.modelList.join(",") : "",
      session.inputTokens || 0,
      session.outputTokens || 0,
      session.cacheWriteTokens || 0,
      session.cacheReadTokens || 0,
      session.totalTokens || 0,
      Number.isFinite(session.estimatedCost) ? session.estimatedCost : "n/a"
    ].join("\t"));
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function formatTokenBlameMarkdown(report) {
  const lines = [
    "# Agent Cost Lab token-blame",
    `- Path: ${report.input.path}`,
    `- Schema: ${report.schemaVersion || "token-blame-report-unknown"}`,
    `- Score: ${report.score.score}/${report.score.maxScore}`,
    `- Findings: ${report.drivers.length}`,
    "",
    "## Summary",
    "| Metric | Value |",
    "| --- | --- |",
    `| inputTokens | ${report.summary.totalInputTokens} |`,
    `| outputTokens | ${report.summary.totalOutputTokens} |`,
    `| cacheWriteTokens | ${report.summary.totalCacheWriteTokens} |`,
    `| cacheReadTokens | ${report.summary.totalCacheReadTokens} |`,
    `| toolResultTokens | ${report.summary.totalToolResultTokens || 0} |`,
    `| estimatedCost | ${typeof report.summary.totalEstimatedCost === "number" ? report.summary.totalEstimatedCost : "n/a"} |`,
    "",
    "## Top Sessions",
    "| sessionId | project | models | totalTokens | estCost |",
    "| --- | --- | --- | ---:| ---:|"
  ];

  for (const session of (report.topSessions || [])) {
    lines.push(`| ${session.sessionId} | ${session.projectPath} | ${(session.modelList || []).join(",")} | ${session.totalTokens || 0} | ${Number.isFinite(session.estimatedCost) ? session.estimatedCost : "n/a" } |`);
  }

  lines.push("", "## Findings");
  for (const driver of report.drivers) {
    lines.push(`- **${driver.id}** (${driver.severity}, +${driver.scoreContribution})`);
    if (driver.why) {
      lines.push(`  - ${driver.why}`);
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function formatTokenBlameDashboard(report) {
  const commandTabs = Array.isArray(report.summary?.commandTabs) ? report.summary.commandTabs : [];
  const visibleTabs = [...commandTabs]
    .filter((tab) => {
      const impact = Number.isFinite(tab.estimatedCost) ? tab.estimatedCost : (tab.totalTokens || 0);
      return impact > 0;
    })
    .sort((left, right) => {
      const leftImpact = Number.isFinite(left.estimatedCost) ? left.estimatedCost : (left.totalTokens || 0);
      const rightImpact = Number.isFinite(right.estimatedCost) ? right.estimatedCost : (right.totalTokens || 0);
      if (rightImpact !== leftImpact) {
        return rightImpact - leftImpact;
      }
      return (right.totalTokens || 0) - (left.totalTokens || 0);
    })
    .slice(0, 8);

  const lines = [
    "# Token-blame dashboard",
    `Path: ${report.input.path}`,
    `Schema: ${report.schemaVersion || "token-blame-report-unknown"}`,
    `Score: ${report.score.score}/${report.score.maxScore}`,
    `Sessions: ${report.summary.totalSessions}`,
    `Events: ${report.summary.totalEvents}`,
    `Drivers: ${report.drivers.length}`,
    "",
    "## Top findings",
    ...report.drivers
      .slice(0, 3)
      .map((driver) => `- ${driver.id} (${driver.severity}, +${driver.scoreContribution})`)
  ];

  lines.push("");
  lines.push("## Command tabs");
  if (visibleTabs.length === 0) {
    lines.push("- no command groups with measurable impact");
  } else {
    for (const tab of visibleTabs) {
      const impact = Number.isFinite(tab.estimatedCost) ? tab.estimatedCost : (tab.totalTokens || 0);
      lines.push(`### ${tab.displayLabel || tab.key}`);
      lines.push(`- key: ${tab.key}`);
      lines.push(`- sessions: ${tab.sessionCount || 0}`);
      lines.push(`- events: ${tab.eventCount || 0}`);
      lines.push(`- inputTokens: ${tab.inputTokens || 0}`);
      lines.push(`- outputTokens: ${tab.outputTokens || 0}`);
      lines.push(`- cacheWriteTokens: ${tab.cacheWriteTokens || 0}`);
      lines.push(`- cacheReadTokens: ${tab.cacheReadTokens || 0}`);
      lines.push(`- totalTokens: ${tab.totalTokens || 0}`);
      lines.push(`- impact: ${typeof impact === "number" ? impact : 0}`);
      if (Array.isArray(tab.topSessions) && tab.topSessions.length > 0) {
        lines.push("- top sessions:");
        for (const topSession of tab.topSessions.slice(0, 3)) {
          lines.push(`  - ${topSession.sessionId} (${topSession.projectPath}) tokens=${topSession.totalTokens}`);
        }
      }
      lines.push("");
    }
  }

  if (Array.isArray(report.topToolsByEstimatedCost) && report.topToolsByEstimatedCost.length > 0) {
    const impactfulTools = report.topToolsByEstimatedCost
      .filter((tool) => {
        const impact = Number.isFinite(tool.estimatedCost) ? tool.estimatedCost : (tool.score || 0);
        return impact > 0;
      });
    if (impactfulTools.length > 0) {
      lines.push("## Top tools by estimated cost");
      for (const topTool of impactfulTools.slice(0, 4)) {
        lines.push(`- ${topTool.toolName}: ${typeof topTool.estimatedCost === "number" ? topTool.estimatedCost : topTool.score}`);
      }
      lines.push("");
    }
  }

  if (Array.isArray(report.topProjectsByEstimatedCost) && report.topProjectsByEstimatedCost.length > 0) {
    const impactfulProjects = report.topProjectsByEstimatedCost
      .filter((project) => {
        const impact = Number.isFinite(project.estimatedCost) ? project.estimatedCost : (project.totalTokens || 0);
        return impact > 0;
      });
    if (impactfulProjects.length > 0) {
      lines.push("## Top projects");
      for (const topProject of impactfulProjects.slice(0, 4)) {
        lines.push(`- ${topProject.projectPath}: ${typeof topProject.estimatedCost === "number" ? topProject.estimatedCost : topProject.totalTokens}`);
      }
    }
  }

  if (Array.isArray(report.topModelsByEstimatedCost) && report.topModelsByEstimatedCost.length > 0) {
    const impactfulModels = report.topModelsByEstimatedCost
      .filter((model) => {
        const impact = Number.isFinite(model.estimatedCost) ? model.estimatedCost : (model.totalTokens || 0);
        return impact > 0;
      });
    if (impactfulModels.length > 0) {
      lines.push("## Top models");
      for (const topModel of impactfulModels.slice(0, 4)) {
        lines.push(`- ${topModel.model}: ${typeof topModel.estimatedCost === "number" ? topModel.estimatedCost : topModel.totalTokens}`);
      }
      lines.push("");
    }
  }

  lines.push("", "Recommendations:");
  for (const recommendation of report.recommendations) {
    lines.push(`- ${recommendation}`);
  }

  if (Array.isArray(report.warnings) && report.warnings.length > 0) {
    lines.push("", "Warnings:");
    for (const warning of report.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function formatTokenBlameCsv(report) {
  const rows = [
    "sessionId,projectPath,models,inputTokens,outputTokens,cacheWriteTokens,cacheReadTokens,toolResultTokens,totalTokens,estimatedCost,estimatedCostWithoutCache,estimatedCacheSavings,durationMs"
  ];

  const sessions = Array.isArray(report.topSessions) && report.topSessions.length > 0 ? report.topSessions : report.sessions || [];
  for (const session of sessions) {
    rows.push([
      session.sessionId,
      session.projectPath || "",
      Array.isArray(session.modelList) ? session.modelList.join("|") : "",
      session.inputTokens || 0,
      session.outputTokens || 0,
      session.cacheWriteTokens || 0,
      session.cacheReadTokens || 0,
      session.toolResultTokens || 0,
      session.totalTokens || 0,
      session.estimatedCost,
      session.estimatedCostWithoutCache,
      session.estimatedCacheSavings,
      session.durationMs
    ].map((value) => toCsvCell(value)).join(","));
  }

  return `${rows.join("\n").trimEnd()}\n`;
}

function toCsvCell(value) {
  if (value === undefined || value === null) {
    return "";
  }
  const text = String(value);
  if (text.includes(",") || text.includes("\"") || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function formatTokenBlameJson(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}
