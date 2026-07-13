import path from "node:path";
import { parseUsageFile } from "../token-blame/parser.js";
import { analyzeTokenUsage } from "../token-blame/analyze.js";

export async function linkSessions(options = {}) {
  const input = options.usageInput || options.sourceDir;
  if (!input) {
    return {
      linkedSessions: [],
      costSummary: emptyCostSummary(),
      warnings: ["changeContract.missingUsageLogs"]
    };
  }

  const parsed = await parseUsageFile(path.resolve(input));
  const analysis = analyzeTokenUsage(parsed, {
    config: options.config,
    filters: {
      project: options.sessionId ? undefined : options.projectPath,
      since: options.since,
      until: options.until
    }
  });
  const warnings = [...(parsed.warnings || [])];
  let sessions = analysis.sessions || [];
  if (options.sessionId) {
    sessions = sessions.filter((session) => session.sessionId === options.sessionId);
    if (sessions.length === 0) {
      warnings.push(`changeContract.sessionIdNotFound:${options.sessionId}`);
    }
    for (const session of sessions) {
      if (options.projectPath && session.projectPath && !sameProjectPath(session.projectPath, options.projectPath)) {
        warnings.push(`changeContract.sessionProjectMismatch:${session.sessionId}`);
      }
    }
  } else if (sessions.length === 0) {
    warnings.push("changeContract.noUsageSessionsMatchedProjectOrTime");
  }
  const pricingWarnings = collectLinkedPricingWarnings(sessions);

  return {
    linkedSessions: sessions.map((session) => ({
      sessionId: session.sessionId,
      projectPath: session.projectPath,
      modelList: session.modelList,
      totalTokens: session.totalTokens,
      estimatedCost: session.estimatedCost,
      costConfidence: session.costConfidence,
      startTime: session.startTime,
      endTime: session.endTime
    })),
    costSummary: {
      totalSessions: sessions.length,
      totalTokens: sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0),
      totalEstimatedCost: sessions.reduce((sum, session) => sum + (Number.isFinite(session.estimatedCost) ? session.estimatedCost : 0), 0),
      drivers: analysis.drivers || [],
      driversBySession: analysis.driversBySession || {},
      sourceConfidence: linkedCostConfidence(sessions, pricingWarnings),
      warnings: pricingWarnings
    },
    warnings
  };
}

function emptyCostSummary() {
  return {
    totalSessions: 0,
    totalTokens: 0,
    totalEstimatedCost: 0,
    drivers: [],
    driversBySession: {},
    sourceConfidence: "low",
    warnings: ["No local usage logs were supplied."]
  };
}

function sameProjectPath(left, right) {
  const leftResolved = path.resolve(String(left));
  const rightResolved = path.resolve(String(right));
  return leftResolved === rightResolved;
}

function collectLinkedPricingWarnings(sessions) {
  const warnings = [];
  for (const session of sessions) {
    warnings.push(...(session.pricingWarnings || []));
  }
  return [...new Set(warnings)].sort();
}

function linkedCostConfidence(sessions, warnings) {
  if (sessions.some((session) => session.costConfidence === "low") || warnings.some((warning) => warning.includes("pricing.unknownModel"))) {
    return "low";
  }
  if (sessions.some((session) => session.costConfidence === "medium") || warnings.length > 0) {
    return "medium";
  }
  return "high";
}
