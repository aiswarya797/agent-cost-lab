import path from "node:path";
import { parseUsageFile } from "../token-blame/parser.js";
import { analyzeTokenUsage } from "../token-blame/analyze.js";
import { parseVendorSnapshot, reconcileVendorSnapshot } from "../token-blame/vendor-snapshot.js";
import { loadConfig } from "../core/config.js";
import { artifactWarnings, normalizeArtifactFormat, planArtifact, writePlannedArtifact } from "../core/artifacts.js";
import { pricingCatalogMetadata } from "../core/pricing.js";
import { redactObject } from "../core/redaction.js";
import { attachArtifact, SCHEMA_VERSION } from "../core/schema.js";
import {
  formatTokenBlameCsv,
  formatTokenBlameJson,
  formatTokenBlameMarkdown,
  formatTokenBlameDashboard,
  formatTokenBlameTable,
  formatTokenBlameText
} from "../token-blame/format.js";

const DEFAULT_TOP_N = 8;
const TOKEN_BLAME_REPORT_SCHEMA = SCHEMA_VERSION.tokenBlame;

export async function runTokenBlameCommand(options) {
  const inputPath = path.resolve(options.input);
  const configResult = await loadConfig({
    configPath: options.config,
    cliOverrides: {
      outputDir: options.outputDir
    }
  });
  const parsed = await parseUsageFile(inputPath);
  const analysis = analyzeTokenUsage(parsed, {
    noCost: options.noCost,
    config: configResult.config,
    filters: {
      project: options.project,
      model: options.model,
      since: options.since,
      until: options.until
    },
    minScore: options.minScore
  });
  const vendorSnapshot = options.vendorSnapshot ? await parseVendorSnapshot(options.vendorSnapshot) : undefined;
  const vendorReconciliation = vendorSnapshot ? reconcileVendorSnapshot(vendorSnapshot, analysis.sessions) : undefined;
  const report = createTokenBlameReport({
    inputPath,
    sessions: analysis.sessions,
    summary: analysis.summary,
    drivers: analysis.drivers,
    driversBySession: analysis.driversBySession,
    healthySignals: analysis.healthySignals,
    warnings: [
      ...(parsed.warnings ?? []),
      ...(configResult.warnings ?? []),
      ...(analysis.pricingWarnings ?? []),
      ...(vendorReconciliation?.warnings ?? [])
    ],
    verbose: options.verbose,
    noCost: options.noCost,
    unknownSessionAttribution: analysis.attributionCounts,
    topN: options.topN,
    quiet: options.quiet,
    config: configResult.config,
    vendorReconciliation
  });

  const format = options.format || (options.json ? "json" : "dashboard");
  let safeReport = redactObject(report);
  const artifactDir = options.outputDir || configResult.config.outputDir;
  if (artifactDir) {
    const artifactFormat = normalizeArtifactFormat(format);
    const planned = await planArtifact({
      outputDir: artifactDir,
      inputName: `token-blame-${inputPath}`,
      format: artifactFormat
    });
    const warnings = await artifactWarnings(planned.outputDir);
    safeReport.warnings = [...new Set([...(safeReport.warnings || []), ...warnings])];
    attachArtifact(safeReport, {
      path: planned.path,
      format: planned.format
    });
    const artifactContents = planned.format === "md"
      ? formatTokenBlameMarkdown(safeReport)
      : formatTokenBlameJson(safeReport);
    await writePlannedArtifact(planned, artifactContents);
  }

  let output;
  if (format === "json" || format === "dashboard-json") {
    output = formatTokenBlameJson(safeReport);
  } else if (format === "dashboard") {
    output = formatTokenBlameDashboard(safeReport);
  } else if (format === "table") {
    output = formatTokenBlameTable(safeReport);
  } else if (format === "md" || format === "markdown") {
    output = formatTokenBlameMarkdown(safeReport);
  } else if (format === "csv") {
    output = formatTokenBlameCsv(safeReport);
  } else {
    output = formatTokenBlameText(safeReport);
  }

  return {
    output,
    exitCode: safeReport.drivers.length > 0 ? 1 : 0,
    reportFormat: format
  };
}

export function createTokenBlameReport(result) {
  const verbose = Boolean(result.verbose);
  const includeCost = result.noCost !== true;
  const includeWarnings = result.quiet !== true;
  const topLimit = Number.isFinite(result.topN) ? Math.max(1, Math.min(Math.floor(result.topN), 100)) : DEFAULT_TOP_N;
  const sortedDrivers = sortDrivers(result.drivers);
  const blameScore = clampNumber(sortedDrivers.reduce((total, driver) => total + driver.scoreContribution, 0), 0, 100);
  const compactSessions = (result.sessions || []).map((session) => compactSessionSummary(session, includeCost));
  const costAwareSessionSort = (left, right) => {
    const leftCost = Number.isFinite(left.estimatedCost) ? left.estimatedCost : Number.NEGATIVE_INFINITY;
    const rightCost = Number.isFinite(right.estimatedCost) ? right.estimatedCost : Number.NEGATIVE_INFINITY;
    if (rightCost !== leftCost) {
      return rightCost - leftCost;
    }
    return (right.totalTokens || 0) - (left.totalTokens || 0);
  };
  const topSessions = [...compactSessions]
    .sort(includeCost ? costAwareSessionSort : (left, right) => (right.totalTokens || 0) - (left.totalTokens || 0))
    .slice(0, topLimit)
    .map((session) => ({
      sessionId: session.sessionId,
      projectPath: session.projectPath,
      modelList: session.modelList,
      totalTokens: session.totalTokens,
      eventCount: session.eventCount,
      durationMs: session.durationMs,
      estimatedCost: session.estimatedCost,
      estimatedCostWithoutCache: session.estimatedCostWithoutCache,
      estimatedCacheSavings: session.estimatedCacheSavings
    }));

  const unknownSessionAttribution = result.unknownSessionAttribution || { project: 0, model: 0 };
  const warnings = [...(result.warnings || [])];
  if (unknownSessionAttribution.project > 0) {
    warnings.push(`unknownSessionAttribution.project=${unknownSessionAttribution.project}`);
  }
  if (unknownSessionAttribution.model > 0) {
    warnings.push(`unknownSessionAttribution.model=${unknownSessionAttribution.model}`);
  }

  const report = {
    schemaVersion: TOKEN_BLAME_REPORT_SCHEMA,
    command: "token-blame",
    input: {
      path: result.inputPath
    },
    score: {
      score: blameScore,
      maxScore: 100,
      contributors: sortedDrivers.length
    },
    summary: {
      ...result.summary,
      drivers: sortedDrivers.length
    },
    sessions: verbose ? result.sessions : compactSessions,
    drivers: sortedDrivers,
    topSessions,
    topProjectsByEstimatedCost: pickTopOffenders(result.summary?.byProject || [], topLimit),
    topModelsByEstimatedCost: pickTopOffenders(result.summary?.byModel || [], topLimit),
    topToolsByEstimatedCost: pickTopOffenders(result.summary?.topTools || [], topLimit),
    topTools: result.summary?.topTools || [],
    topToolCategories: result.summary?.topToolCategories || result.summary?.commandCategories || [],
    driversBySession: result.driversBySession || {},
    healthySignals: result.healthySignals || [],
    recommendations: buildRecommendations(sortedDrivers),
    pricing: pricingCatalogMetadata(result.config || {}),
    vendorReconciliation: result.vendorReconciliation,
    unknownSessionAttribution,
    notes: [
      "This is a local parsing-only diagnostics report.",
      "No API calls or network uploads are performed."
    ],
    warnings: includeWarnings ? warnings : [],
    artifacts: {
      written: []
    },
    privacy: {
      localOnly: true,
      rawPromptsPersisted: false,
      fullToolOutputsPersisted: false,
      redactionApplied: true
    }
  };

  return report;
}

function compactSessionSummary(session) {
  return {
    sessionId: session.sessionId,
    projectPath: session.projectPath,
    modelList: session.modelList,
    inputTokens: session.inputTokens,
    outputTokens: session.outputTokens,
    cacheWriteTokens: session.cacheWriteTokens,
    cacheReadTokens: session.cacheReadTokens,
    toolResultTokens: session.toolResultTokens,
    totalCost: Number.isFinite(session.totalCost) ? session.totalCost : undefined,
    totalTokens: session.totalTokens,
    eventCount: session.eventCount,
    startTimeMs: session.startTimeMs,
    endTimeMs: session.endTimeMs,
    startTime: session.startTime,
    endTime: session.endTime,
    durationMs: session.durationMs,
    outputRatio: session.outputRatio,
    cacheReadRatio: session.cacheReadRatio,
    estimatedCost: session.estimatedCost,
    estimatedCostWithoutCache: session.estimatedCostWithoutCache,
    estimatedCacheSavings: session.estimatedCacheSavings,
    estimatedCacheSavingsRatio: session.estimatedCacheSavingsRatio,
    costConfidence: session.costConfidence,
    pricingWarnings: session.pricingWarnings,
    modelBreakdowns: session.modelBreakdowns
  };
}

function buildRecommendations(drivers) {
  const byId = new Map();
  for (const driver of drivers) {
    if (driver.likelyFix && !byId.has(driver.id)) {
      byId.set(driver.id, driver.likelyFix);
    }
  }
  return [...byId.values()];
}

function sortDrivers(drivers) {
  return [...drivers].sort((left, right) => {
    if (right.scoreContribution !== left.scoreContribution) {
      return right.scoreContribution - left.scoreContribution;
    }

    const severityRank = { high: 0, medium: 1, low: 2 };
    return severityRank[left.severity] - severityRank[right.severity];
  });
}

function pickTopOffenders(items, limit = 8) {
  if (!Array.isArray(items)) {
    return [];
  }

  const withCost = [...items]
    .filter((item) => Number.isFinite(item.estimatedCost))
    .sort((left, right) => right.estimatedCost - left.estimatedCost)
    .slice(0, limit)
    .map((item) => ({
      ...item,
      estimatedCost: Number.isFinite(item.estimatedCost) ? item.estimatedCost : 0
    }));

  if (withCost.length > 0) {
    return withCost;
  }

  return [...items].slice(0, limit);
}

function clampNumber(value, min, max) {
  if (!Number.isFinite(value)) {
    return min;
  }
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}
