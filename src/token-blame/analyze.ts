import { estimateTokenCost } from "../core/pricing.js";

const LONG_SESSION_DURATION_MS = 120 * 60 * 1000;
const SHORT_SESSION_DURATION_MS = 10 * 60 * 1000;
const FRAGMENTED_WINDOW_MS = 90 * 60 * 1000;
const RETRY_GAP_MS = 3 * 60 * 1000;

const LOW_TIER_MODELS = new Set([
  "gpt-4o-mini",
  "gpt-3.5-turbo",
  "gpt-3.5-turbo-0125",
  "claude-3-haiku-20240307",
  "claude-3-haiku"
]);

const MODEL_RATES = {
  "gpt-4": { input: 0.00000003, output: 0.00000006 },
  "gpt-4o": { input: 0.00000005, output: 0.0000001 },
  "gpt-4o-mini": { input: 0.00000015, output: 0.0000006 },
  "gpt-4.1-mini": { input: 0.00000015, output: 0.0000006 },
  "gpt-3.5-turbo": { input: 0.0000005, output: 0.0000015 },
  "claude-3-haiku": { input: 0.00000025, output: 0.00000125 },
  "claude-3-haiku-20240307": { input: 0.00000025, output: 0.00000125 },
  "claude-3-5-sonnet-20240620": { input: 0.0000003, output: 0.0000015 },
  "claude-3-opus": { input: 0.0000015, output: 0.000006 },
  "claude-3-opus-20240229": { input: 0.0000015, output: 0.000006 }
};

const DEFAULT_COST_RATE = { input: 0.0000004, output: 0.0000015 };

const DRIVER_ORDER = [
  "token-blame.long-sessions",
  "token-blame.repeated-retries",
  "token-blame.expensive-model-choice",
  "token-blame.high-output-ratio",
  "token-blame.cache-miss",
  "token-blame.cache-write-pressure",
  "token-blame.tool-result-bloat",
  "token-blame.cost-inefficiency-without-cache",
  "token-blame.noisy-tool-loop",
  "token-blame.short-fragmented-sessions"
];

export function analyzeTokenUsage(parsed, options = {}) {
  const includeCost = options.noCost !== true;
  const { sessions: aggregatedSessions } = summarizeEventsToSessions(parsed.sessions || [], { includeCost, config: options.config });
  const filters = options.filters || {};
  const sessions = applySessionFilters(aggregatedSessions, filters);
  const filteredSessionIds = new Set(sessions.map((session) => session.sessionId));
  const filteredEvents = (parsed.sessions || []).filter((event) => filteredSessionIds.has(event.sessionId));
  const summary = buildSummary(filteredEvents, sessions, { includeCost, config: options.config });
  const healthySignals = detectHealthyCacheSignals(sessions);
  const rawDrivers = [
    ...detectLongSessions(sessions),
    ...detectRepeatedRetries(filteredEvents),
    ...detectExpensiveModelChoice(sessions),
    ...detectHighOutputRatio(sessions),
    ...detectCacheMiss(sessions),
    ...detectCacheWritePressure(sessions),
    ...detectToolResultBloat(sessions),
    ...(includeCost ? [...detectCostInefficiencyWithoutCache(sessions)] : []),
    ...(includeCost ? [...detectNoisyToolLoop(sessions)] : []),
    ...detectShortFragmentedSessions(sessions)
  ];

  const minScore = Number.isFinite(options.minScore) ? clamp(options.minScore, 0, 100) : undefined;
  const drivers = minScore === undefined ? rawDrivers : rawDrivers.filter((driver) => driver.scoreContribution >= minScore);

  const attributionCounts = {
    project: sessions.filter((session) => session.projectPath === "unknown-project").length,
    model: sessions.filter((session) => session.modelList.length === 1 && session.modelList[0] === "unknown-model").length
  };

  return {
    sessions,
    summary,
    drivers,
    driversBySession: mapDriversBySession(drivers),
    healthySignals,
    attributionCounts,
    pricingWarnings: collectPricingWarnings(sessions, summary)
  };
}

function applySessionFilters(sessions, filters = {}) {
  const projectFilters = normalizeFilterValues(filters.project);
  const modelFilters = normalizeFilterValues(filters.model);
  const since = Number.isFinite(filters.since) ? filters.since : undefined;
  const until = Number.isFinite(filters.until) ? filters.until : undefined;

  if (!projectFilters.length && !modelFilters.length && since === undefined && until === undefined) {
    return sessions;
  }

  return sessions.filter((session) => {
    if (projectFilters.length > 0 && !matchesFilter(session.projectPath, projectFilters)) {
      return false;
    }

    if (modelFilters.length > 0 && !session.modelList.some((model) => matchesFilter(model, modelFilters))) {
      return false;
    }

    const anchorTime = session.startTimeMs ?? session.endTimeMs;
    if (Number.isFinite(anchorTime)) {
      if (since !== undefined && anchorTime < since) {
        return false;
      }

      if (until !== undefined && anchorTime > until) {
        return false;
      }
    }

    return true;
  });
}

function normalizeFilterValues(value) {
  if (!value) {
    return [];
  }

  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((item) => String(item).split(",").map((part) => part.trim()).filter(Boolean))
    .map((item) => item.toLowerCase());
}

function matchesFilter(value, patterns) {
  if (!value || !Array.isArray(patterns) || patterns.length === 0) {
    return false;
  }

  const valueLower = String(value).toLowerCase();
  return patterns.some((pattern) => valueLower === pattern || valueLower.includes(pattern));
}

function summarizeEventsToSessions(events, options = {}) {
  const includeCost = options.includeCost !== false;
  const config = options.config || {};
  const attributionCounts = {
    project: 0,
    model: 0
  };

  const sessionsById = new Map();
  for (const event of events) {
    if (!event || !event.sessionId) {
      continue;
    }

    const session = sessionsById.get(event.sessionId) || {
      sessionId: event.sessionId,
      projectPath: event.projectPath || "unknown-project",
      modelList: [...new Set((event.modelList && event.modelList.length > 0 ? event.modelList : ["unknown-model"]))],
      eventProjectValues: [],
      eventModelValues: [],
      inputTokens: 0,
      outputTokens: 0,
      cacheWriteTokens: 0,
      cacheReadTokens: 0,
      totalTokens: 0,
      totalCost: 0,
      eventCount: 0,
      events: [],
      modelBreakdowns: [],
      commandSignatures: [],
      toolResultTokens: 0,
      toolLoopSignals: {},
      toolLoopDisplayNames: {},
      estimatedCost: undefined,
      estimatedCostWithoutCache: undefined,
      estimatedCacheSavings: undefined,
      estimatedCacheSavingsRatio: undefined,
      startTimeMs: undefined,
      endTimeMs: undefined
    };

    session.eventCount += 1;
    if (event.projectPath) {
      session.eventProjectValues.push(event.projectPath);
    }
    if (Array.isArray(event.modelList)) {
      for (const model of event.modelList) {
        session.eventModelValues.push(model);
      }
    }

    session.events.push({
      time: event.startTimeMs,
      signature: event.raw?.commandSignature,
      commandLike: Boolean(event.raw?.commandLike),
      toolSignature: event.raw?.toolCallSignature,
      projectPath: event.projectPath,
      modelList: event.modelList,
      inputTokens: event.inputTokens
    });

    session.inputTokens += event.inputTokens;
    session.outputTokens += event.outputTokens;
    session.cacheWriteTokens += event.cacheWriteTokens;
    session.cacheReadTokens += event.cacheReadTokens;
    session.totalTokens += event.totalTokens;
    session.totalCost += event.totalCost ?? 0;
    session.toolResultTokens += event.toolResultTokens ?? 0;

    for (const item of event.modelList || []) {
      if (!session.modelList.includes(item)) {
        session.modelList.push(item);
      }
    }

    for (const breakdown of event.modelBreakdowns || []) {
    session.modelBreakdowns.push(breakdown);
    }

    session.commandSignatures.push(event.raw?.commandSignature);
    const eventToolSignals = new Map();
    if (event.raw?.tool) {
      const normalizedTool = normalizeToolSignal(event.raw.tool);
      if (normalizedTool) {
        eventToolSignals.set(normalizedTool, event.raw.tool);
      }
    }
    if (event.raw?.toolCallSignature) {
      const normalizedTool = normalizeToolSignal(event.raw.toolCallSignature);
      if (normalizedTool) {
        eventToolSignals.set(normalizedTool, event.raw.toolCallSignature);
      }
    }
    for (const [normalizedTool, displayName] of eventToolSignals.entries()) {
      session.toolLoopSignals[normalizedTool] = (session.toolLoopSignals[normalizedTool] || 0) + 1;
      if (!session.toolLoopDisplayNames[normalizedTool]) {
        session.toolLoopDisplayNames[normalizedTool] = formatToolDisplayName(displayName, normalizedTool);
      }
    }

    const eventStart = event.startTimeMs ?? event.endTimeMs;
    if (eventStart !== undefined) {
      session.startTimeMs = chooseEarlierTime(session.startTimeMs, eventStart);
      session.endTimeMs = chooseLaterTime(session.endTimeMs, eventStart);
    }
    if (event.endTimeMs !== undefined) {
      session.endTimeMs = chooseLaterTime(session.endTimeMs, event.endTimeMs);
    }

    sessionsById.set(event.sessionId, session);
  }

  const sessions = [...sessionsById.values()].map((session) => {
    const resolvedProject = reconcileDominantValue(session.eventProjectValues, session.projectPath, "unknown-project");
    if (resolvedProject === "unknown-project") {
      attributionCounts.project += 1;
    }
    session.projectPath = resolvedProject;

    const resolvedModels = resolveSessionModels(session.eventModelValues);
    if (resolvedModels.length === 0 || (resolvedModels.length === 1 && resolvedModels[0] === "unknown-model")) {
      attributionCounts.model += 1;
      session.modelList = ["unknown-model"];
    } else {
      session.modelList = resolvedModels;
    }

    if (session.startTimeMs !== undefined && session.endTimeMs !== undefined) {
      const durationMs = session.endTimeMs - session.startTimeMs;
      if (durationMs >= 0) {
        session.durationMs = durationMs;
      }
    }
    if (includeCost) {
      const costs = estimateSessionCost(session, config);
      session.estimatedCost = costs.estimatedCost;
      session.estimatedCostWithoutCache = costs.estimatedCostWithoutCache;
      session.estimatedCacheSavings = costs.estimatedCacheSavings;
      session.estimatedCacheSavingsRatio = costs.estimatedCacheSavingsRatio;
      session.costConfidence = costs.sourceConfidence;
      session.pricingWarnings = costs.warnings;
    }

    session.modelList = [...new Set(session.modelList)].sort();
    const outputBase = session.inputTokens + session.cacheReadTokens + session.cacheWriteTokens;
    session.effectiveInputTokens = outputBase;
    session.outputRatio = outputBase > 0 ? session.outputTokens / outputBase : null;
    session.cacheReadRatio = session.inputTokens + session.cacheWriteTokens + session.cacheReadTokens > 0
      ? session.cacheReadTokens / (session.inputTokens + session.cacheWriteTokens + session.cacheReadTokens)
      : null;

    session.modelBreakdowns = aggregateModelBreakdowns(session.modelBreakdowns);
    return session;
  });

  for (const session of sessions) {
    session.startTime = session.startTimeMs === undefined ? null : new Date(session.startTimeMs).toISOString();
    session.endTime = session.endTimeMs === undefined ? null : new Date(session.endTimeMs).toISOString();
  }

  for (const session of sessions) {
    delete session.eventProjectValues;
    delete session.eventModelValues;
  }

  return { sessions, attributionCounts };
}

function buildSummary(rawEvents, sessions, options = {}) {
  const includeCost = options.includeCost !== false;
  const config = options.config || {};
  const byProject = new Map();
  const byModel = new Map();
  const byTool = new Map();
  const byCommandCategory = new Map();
  const byCommandTab = new Map();

  for (const session of sessions) {
    const projectBucket = byProject.get(session.projectPath) || {
      projectPath: session.projectPath,
      eventCount: 0,
      sessionCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      cacheWriteTokens: 0,
      cacheReadTokens: 0,
      totalTokens: 0,
      estimatedCost: 0,
      estimatedCostWithoutCache: 0,
      estimatedCacheSavings: 0
    };
    projectBucket.sessionCount += 1;
    projectBucket.eventCount += session.eventCount || 0;
    projectBucket.inputTokens += session.inputTokens || 0;
    projectBucket.outputTokens += session.outputTokens || 0;
    projectBucket.cacheWriteTokens += session.cacheWriteTokens || 0;
    projectBucket.cacheReadTokens += session.cacheReadTokens || 0;
    projectBucket.totalTokens += session.totalTokens || 0;
    if (includeCost && Number.isFinite(session.estimatedCost)) {
      projectBucket.estimatedCost += session.estimatedCost;
      projectBucket.estimatedCostWithoutCache += session.estimatedCostWithoutCache || 0;
      projectBucket.estimatedCacheSavings += session.estimatedCacheSavings || 0;
    }
    byProject.set(session.projectPath, projectBucket);

    const modelBreakdowns = Array.isArray(session.modelBreakdowns) && session.modelBreakdowns.length > 0
      ? session.modelBreakdowns
      : [{
        model: session.modelList && session.modelList.length > 0 ? session.modelList[0] : "unknown-model",
        inputTokens: session.inputTokens,
        outputTokens: session.outputTokens,
        cacheWriteTokens: session.cacheWriteTokens,
        cacheReadTokens: session.cacheReadTokens
      }];

    for (const breakdown of modelBreakdowns) {
      const modelKey = breakdown.model || "unknown-model";
      const modelBucket = byModel.get(modelKey) || {
        model: modelKey,
        sessions: 0,
        inputTokens: 0,
        outputTokens: 0,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        totalTokens: 0,
        estimatedCost: 0,
        estimatedCostWithoutCache: 0,
        estimatedCacheSavings: 0,
        costConfidence: "high",
        pricingWarnings: []
      };
      modelBucket.sessions += 1;
      modelBucket.inputTokens += breakdown.inputTokens ?? 0;
      modelBucket.outputTokens += breakdown.outputTokens ?? 0;
      modelBucket.cacheWriteTokens += breakdown.cacheWriteTokens ?? 0;
      modelBucket.cacheReadTokens += breakdown.cacheReadTokens ?? 0;
      modelBucket.totalTokens += (breakdown.inputTokens ?? 0) + (breakdown.outputTokens ?? 0) + (breakdown.cacheWriteTokens ?? 0) + (breakdown.cacheReadTokens ?? 0);
      if (includeCost) {
        const cost = estimateCostFromTokens(
          breakdown.model || "unknown-model",
          breakdown.inputTokens ?? 0,
          breakdown.outputTokens ?? 0,
          breakdown.cacheWriteTokens ?? 0,
          breakdown.cacheReadTokens ?? 0,
          config
        );
        modelBucket.estimatedCost += cost.estimatedCost;
        modelBucket.estimatedCostWithoutCache += cost.estimatedCostWithoutCache;
        modelBucket.estimatedCacheSavings += cost.estimatedCacheSavings;
        modelBucket.costConfidence = lowerConfidence(modelBucket.costConfidence, cost.sourceConfidence);
        modelBucket.pricingWarnings.push(...(cost.warnings || []));
      }
      byModel.set(modelKey, modelBucket);
    }

    for (const event of session.events || []) {
      const category = inferCommandCategory(event.signature);
      if (!category) {
        continue;
      }
      byCommandCategory.set(category, (byCommandCategory.get(category) || 0) + (event.inputTokens || 0) + (session.toolResultTokens || 0));
    }

    for (const [toolName, count] of Object.entries(session.toolLoopSignals || {})) {
      if (!toolName) {
        continue;
      }

      const byName = byTool.get(toolName) || {
        toolName: session.toolLoopDisplayNames?.[toolName] || formatToolDisplayName(toolName),
        signalCount: 0,
        weightedTokens: 0,
        weightedCost: 0,
        weightedCostWithoutCache: 0
      };
      byName.signalCount += count;
      byName.weightedTokens += count * (session.totalTokens || 0);
      if (includeCost && Number.isFinite(session.estimatedCost)) {
        byName.weightedCost += session.estimatedCost * (count || 1);
        byName.weightedCostWithoutCache += (session.estimatedCostWithoutCache || 0) * (count || 1);
      }
      byTool.set(toolName, byName);
    }

    const commandTab = inferSessionCommandTab(session);
    if (commandTab) {
      const commandName = commandTab.key;
      const commandEntry = byCommandTab.get(commandName) || {
        key: commandTab.key,
        displayLabel: commandTab.displayLabel,
        sessionCount: 0,
        eventCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        totalTokens: 0,
        estimatedCost: 0,
        estimatedCostWithoutCache: 0,
        estimatedCacheSavings: 0,
        topSessions: new Map(),
        topDrivers: []
      };

      commandEntry.sessionCount += 1;
      commandEntry.eventCount += session.eventCount || 0;
      commandEntry.inputTokens += session.inputTokens || 0;
      commandEntry.outputTokens += session.outputTokens || 0;
      commandEntry.cacheWriteTokens += session.cacheWriteTokens || 0;
      commandEntry.cacheReadTokens += session.cacheReadTokens || 0;
      commandEntry.totalTokens += session.totalTokens || 0;
      commandEntry.estimatedCost += session.estimatedCost || 0;
      commandEntry.estimatedCostWithoutCache += session.estimatedCostWithoutCache || 0;
      commandEntry.estimatedCacheSavings += session.estimatedCacheSavings || 0;
      commandEntry.topSessions.set(session.sessionId, {
        sessionId: session.sessionId,
        projectPath: session.projectPath,
        modelList: session.modelList,
        totalTokens: session.totalTokens || 0,
        eventCount: session.eventCount || 0,
        durationMs: session.durationMs,
        estimatedCost: session.estimatedCost,
        estimatedCostWithoutCache: session.estimatedCostWithoutCache,
        estimatedCacheSavings: session.estimatedCacheSavings
      });
      byCommandTab.set(commandName, commandEntry);
    }
  }

  const totalTokens = sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0);
  const projectTotals = [...byProject.values()].map((project) => {
    const ratio = project.inputTokens + project.cacheWriteTokens + project.cacheReadTokens > 0
      ? project.cacheReadTokens / (project.inputTokens + project.cacheWriteTokens + project.cacheReadTokens)
      : 0;
    return {
      ...project,
      cacheReadRatio: ratio,
      estimatedCost: includeCost ? project.estimatedCost : undefined,
      estimatedCostWithoutCache: includeCost ? project.estimatedCostWithoutCache : undefined,
      estimatedCacheSavings: includeCost ? project.estimatedCacheSavings : undefined,
      shareByTokens: totalTokens > 0 ? project.totalTokens / totalTokens : 0
    };
  });

  const modelTotals = [...byModel.values()].map((model) => ({
    ...model,
    pricingWarnings: [...new Set(model.pricingWarnings || [])].sort(),
    estimatedCost: includeCost ? model.estimatedCost : undefined,
    estimatedCostWithoutCache: includeCost ? model.estimatedCostWithoutCache : undefined,
    estimatedCacheSavings: includeCost ? model.estimatedCacheSavings : undefined,
    shareByTokens: totalTokens > 0 ? model.totalTokens / totalTokens : 0
  }));

  const totalEstimatedCost = sessions.reduce((sum, session) => sum + (Number.isFinite(session.estimatedCost) ? session.estimatedCost : 0), 0);
  const toolTotals = [...byTool.values()].map((entry) => {
    const costShare = totalEstimatedCost > 0 ? entry.weightedCost / totalEstimatedCost : 0;
    return {
      ...entry,
      score: entry.weightedTokens,
      estimatedCost: includeCost ? entry.weightedCost : undefined,
      estimatedCostWithoutCache: includeCost ? entry.weightedCostWithoutCache : undefined,
      costShare
    };
  }).sort((left, right) => {
    if (right.estimatedCost !== left.estimatedCost) {
      return (right.estimatedCost || 0) - (left.estimatedCost || 0);
    }
    return right.score - left.score;
  });

  const commandCategoryTotals = [...byCommandCategory.entries()]
    .map(([category, score]) => ({ category, score }))
    .sort((left, right) => right.score - left.score);

  const commandTabTotals = [...byCommandTab.values()].map((entry) => {
    const topSessions = [...entry.topSessions.values()]
      .sort((left, right) => {
        const leftCost = Number.isFinite(left.estimatedCost) ? left.estimatedCost : Number.NEGATIVE_INFINITY;
        const rightCost = Number.isFinite(right.estimatedCost) ? right.estimatedCost : Number.NEGATIVE_INFINITY;
        if (rightCost !== leftCost) {
          return rightCost - leftCost;
        }
        return (right.totalTokens || 0) - (left.totalTokens || 0);
      })
      .slice(0, 3)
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

    return {
      key: entry.key,
      displayLabel: entry.displayLabel,
      sessionCount: entry.sessionCount,
      eventCount: entry.eventCount,
      inputTokens: entry.inputTokens,
      outputTokens: entry.outputTokens,
      cacheWriteTokens: entry.cacheWriteTokens,
      cacheReadTokens: entry.cacheReadTokens,
      totalTokens: entry.totalTokens,
      estimatedCost: entry.estimatedCost,
      estimatedCostWithoutCache: entry.estimatedCostWithoutCache,
      estimatedCacheSavings: entry.estimatedCacheSavings,
      topSessions,
      topDrivers: entry.topDrivers
    };
  }).sort((left, right) => {
    const leftImpact = Number.isFinite(left.estimatedCost) ? left.estimatedCost : left.totalTokens;
    const rightImpact = Number.isFinite(right.estimatedCost) ? right.estimatedCost : right.totalTokens;
    if (rightImpact !== leftImpact) {
      return rightImpact - leftImpact;
    }
    return (right.totalTokens || 0) - (left.totalTokens || 0);
  });

  return {
    totalEvents: rawEvents.length,
    totalSessions: sessions.length,
    totalInputTokens: sessions.reduce((sum, session) => sum + (session.inputTokens || 0), 0),
    totalOutputTokens: sessions.reduce((sum, session) => sum + (session.outputTokens || 0), 0),
    totalCacheWriteTokens: sessions.reduce((sum, session) => sum + (session.cacheWriteTokens || 0), 0),
    totalCacheReadTokens: sessions.reduce((sum, session) => sum + (session.cacheReadTokens || 0), 0),
    totalToolResultTokens: sessions.reduce((sum, session) => sum + (session.toolResultTokens || 0), 0),
    totalEstimatedCost: includeCost ? sessions.reduce((sum, session) => sum + (Number.isFinite(session.estimatedCost) ? session.estimatedCost : 0), 0) : undefined,
    totalEstimatedCostWithoutCache: includeCost ? sessions.reduce((sum, session) => sum + (Number.isFinite(session.estimatedCostWithoutCache) ? session.estimatedCostWithoutCache : 0), 0) : undefined,
    totalEstimatedCacheSavings: includeCost ? sessions.reduce((sum, session) => sum + (Number.isFinite(session.estimatedCacheSavings) ? session.estimatedCacheSavings : 0), 0) : undefined,
    totalCacheReadRatio: sessions.length > 0
      ? sessions.reduce((sum, session) => sum + (Number.isFinite(session.cacheReadRatio) ? session.cacheReadRatio : 0), 0) / sessions.length
      : 0,
    byProject: projectTotals.sort((left, right) => right.totalTokens - left.totalTokens),
    byModel: modelTotals.sort((left, right) => right.totalTokens - left.totalTokens),
    commandTabs: commandTabTotals,
    topTools: toolTotals.slice(0, 8),
    topToolCategories: commandCategoryTotals.slice(0, 8),
    commandCategories: commandCategoryTotals.slice(0, 8)
  };
}

function estimateSessionCost(session, config = {}) {
  let estimatedCost = 0;
  let estimatedCostWithoutCache = 0;
  let estimatedCacheSavings = 0;
  let sourceConfidence = "high";
  const warnings = [];

  if (!Array.isArray(session.modelBreakdowns) || session.modelBreakdowns.length === 0) {
    const breakdown = {
      model: session.modelList && session.modelList.length > 0 ? session.modelList[0] : "unknown-model",
      inputTokens: session.inputTokens,
      outputTokens: session.outputTokens,
      cacheWriteTokens: session.cacheWriteTokens,
      cacheReadTokens: session.cacheReadTokens
    };
    const costEstimate = estimateCostFromTokens(
      breakdown.model,
      breakdown.inputTokens,
      breakdown.outputTokens,
      breakdown.cacheWriteTokens,
      breakdown.cacheReadTokens,
      config
    );
    return {
      estimatedCost: costEstimate.estimatedCost,
      estimatedCostWithoutCache: costEstimate.estimatedCostWithoutCache,
      estimatedCacheSavings: costEstimate.estimatedCacheSavings,
      estimatedCacheSavingsRatio: costEstimate.estimatedCostWithoutCache > 0
        ? costEstimate.estimatedCacheSavings / costEstimate.estimatedCostWithoutCache
        : 0,
      sourceConfidence: costEstimate.sourceConfidence,
      warnings: costEstimate.warnings || []
    };
  }

  for (const breakdown of session.modelBreakdowns) {
    const inputTokens = Number.isFinite(breakdown.inputTokens) ? breakdown.inputTokens : 0;
    const outputTokens = Number.isFinite(breakdown.outputTokens) ? breakdown.outputTokens : 0;
    const cacheWriteTokens = Number.isFinite(breakdown.cacheWriteTokens) ? breakdown.cacheWriteTokens : 0;
    const cacheReadTokens = Number.isFinite(breakdown.cacheReadTokens) ? breakdown.cacheReadTokens : 0;
    const costEstimate = estimateCostFromTokens(
      breakdown.model || "unknown-model",
      inputTokens,
      outputTokens,
      cacheWriteTokens,
      cacheReadTokens,
      config
    );
    estimatedCost += costEstimate.estimatedCost;
    estimatedCostWithoutCache += costEstimate.estimatedCostWithoutCache;
    estimatedCacheSavings += costEstimate.estimatedCacheSavings;
    sourceConfidence = lowerConfidence(sourceConfidence, costEstimate.sourceConfidence);
    warnings.push(...(costEstimate.warnings || []));
  }

  return {
    estimatedCost,
    estimatedCostWithoutCache,
    estimatedCacheSavings,
    estimatedCacheSavingsRatio: estimatedCostWithoutCache > 0
      ? estimatedCacheSavings / estimatedCostWithoutCache
      : 0,
    sourceConfidence,
    warnings: [...new Set(warnings)]
  };
}

function estimateCostFromTokens(model, inputTokens, outputTokens, cacheWriteTokens, cacheReadTokens, config = {}) {
  return estimateTokenCost({
    model,
    inputTokens,
    outputTokens,
    cacheWriteTokens,
    cacheReadTokens
  }, config);
}

function inferCommandCategory(signature) {
  if (!signature || typeof signature !== "string") {
    return undefined;
  }

  const head = signature.toLowerCase().trim().split(/\s+/)[0] || "";
  if (head === "git") {
    return "version-control";
  }
  if (["npm", "pnpm", "yarn", "bun", "npx", "node", "python", "go", "pytest"].includes(head)) {
    return "runtime-orchestrator";
  }
  if (head === "curl") {
    return "network";
  }
  if (["ls", "find", "cat", "grep", "sed", "awk"].includes(head)) {
    return "shell";
  }
  return "other";
}

function normalizeToolSignal(toolName) {
  if (!toolName || typeof toolName !== "string") {
    return undefined;
  }

  const normalized = toolName.trim();
  if (!normalized) {
    return undefined;
  }

  return normalized.toLowerCase();
}

function formatToolDisplayName(toolName, fallback) {
  const name = typeof toolName === "string" ? toolName.trim() : "";
  if (!name) {
    return fallback && fallback.toLowerCase() === "" ? "" : (fallback || "unknown");
  }
  return name
    .trim()
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((segment) => segment[0].toUpperCase() + segment.slice(1))
    .join(" ");
}

function inferSessionCommandTab(session) {
  const events = Array.isArray(session?.events) ? session.events : [];
  for (const event of events) {
    const commandTab = deriveCommandTabFromSignature(event?.signature);
    if (commandTab) {
      return commandTab;
    }
  }

  for (const event of events) {
    const toolName = event?.toolSignature || event?.tool;
    const commandTab = deriveCommandTabFromTool(toolName);
    if (commandTab) {
      return commandTab;
    }
  }

  return undefined;
}

function deriveCommandTabFromSignature(signature) {
  if (!signature || typeof signature !== "string") {
    return undefined;
  }

  const firstToken = signature.trim().split(/\s+/)[0];
  if (!firstToken) {
    return undefined;
  }

  const key = firstToken.toLowerCase();
  return {
    key,
    displayLabel: toDisplayLabel(firstToken)
  };
}

function deriveCommandTabFromTool(toolName) {
  const key = normalizeToolSignal(toolName);
  if (!key) {
    return undefined;
  }

  return {
    key,
    displayLabel: toDisplayLabel(key)
  };
}

function toDisplayLabel(token) {
  const normalized = String(token || "").trim();
  if (!normalized) {
    return "unknown";
  }

  return normalized
    .toLowerCase()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((segment) => segment[0].toUpperCase() + segment.slice(1))
    .join(" ");
}

function detectLongSessions(sessions) {
  const withDurations = sessions.filter((session) => Number.isFinite(session.durationMs) && session.durationMs >= LONG_SESSION_DURATION_MS);

  if (withDurations.length === 0) {
    return [];
  }

  const maxDurationRatio = withDurations.reduce((maxValue, session) => Math.max(maxValue, (session.durationMs / LONG_SESSION_DURATION_MS)), 1);
  const affected = withDurations.map((session) => session.sessionId);
  const scoreContribution = scoreForDriver({
    baseScore: 18,
    affectedCount: affected.length,
    totalSessions: sessions.length,
    distanceToThreshold: maxDurationRatio - 1,
    affectedTokens: withDurations.reduce((total, session) => total + session.totalTokens, 0),
    totalTokens: sessions.reduce((total, session) => total + session.totalTokens, 0)
  });

  if (affected.length === 0) {
    return [];
  }

  return [
    {
      id: "token-blame.long-sessions",
      title: "Long or oversized sessions",
      severity: pickSeverity(affected.length, 12),
      scoreContribution,
      sampleSize: affected.length,
      affectedSessions: [...new Set(affected)].slice(0, 8),
      confidence: clamp(0.3 + affected.length / 20, 0, 0.95),
      why: `${affected.length} session(s) lasted 120m or longer.`,
      likelyFix: "Batch work into cleaner checkpoints and reset context between long stretches.",
      evidenceSummary: `Top sessions: ${affected.slice(0, 4).join(", ")}`
    }
  ];
}

function detectRepeatedRetries(events) {
  const timedEvents = events.filter((event) => Number.isFinite(event.startTimeMs ?? event.endTimeMs));
  const sortedEvents = [...timedEvents].sort((left, right) => {
    const leftTime = left.startTimeMs ?? left.endTimeMs;
    const rightTime = right.startTimeMs ?? right.endTimeMs;
    return leftTime - rightTime;
  });

  const repeated = [];
  for (let index = 1; index < sortedEvents.length; index += 1) {
    const previous = sortedEvents[index - 1];
    const current = sortedEvents[index];

    const projectMatch = (previous.projectPath || "unknown-project") === (current.projectPath || "unknown-project");
    const gap = timeDiffMs(current, previous);
    const duplicateCommand = hasNearDuplicateSignature(previous, current);

    if (projectMatch && Number.isFinite(gap) && gap <= RETRY_GAP_MS && duplicateCommand) {
      repeated.push({
        current,
        previous,
        gap
      });
    }
  }

  if (repeated.length < 2) {
    return [];
  }

  const bySession = new Map();
  for (const match of repeated) {
    const sessionId = match.current.sessionId || "unknown-session";
    const sessions = bySession.get(sessionId) || [];
    sessions.push(match.current);
    sessions.push(match.previous);
    bySession.set(sessionId, sessions);
  }

  const affected = [...bySession.entries()].filter(([, matches]) => matches.length >= 2);
  if (affected.length === 0) {
    return [];
  }

  const sessions = summarizeEventsForScoring(events);
  const affectedSessions = affected.map(([sessionId]) => sessionId);
  const repeatedCount = repeated.length;
  const totalGap = repeated.reduce((sum, match) => sum + Math.max(0, match.gap), 0);
  const avgGap = repeatedCount > 0 ? totalGap / repeatedCount : RETRY_GAP_MS;
  const distance = clamp((RETRY_GAP_MS - avgGap) / RETRY_GAP_MS, 0, 1);
  const affectedTokenShare = affected.reduce((sum, [sessionId]) => sum + sessionTokenTotal(sessions, sessionId), 0);
  const scoreContribution = scoreForDriver({
    baseScore: 20,
    affectedCount: affectedSessions.length,
    totalSessions: sessions.length,
    distanceToThreshold: distance,
    affectedTokens: affectedTokenShare,
    totalTokens: sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.repeated-retries",
      title: "Likely repeated retries",
      severity: "medium",
      scoreContribution,
      sampleSize: affected.length,
      affectedSessions,
      confidence: 0.8,
      why: "Consecutive short-gap entries show near-duplicate prompt or tool payloads.",
      likelyFix: "Keep command/result de-duping rules and avoid reissuing unchanged prompts.",
      evidenceSummary: `Matched pairs across ${affected.length} session(s) with close retry timing.`
    }
  ];
}

function detectExpensiveModelChoice(sessions) {
  const affected = [];
  const details = [];

  for (const session of sessions) {
    const modelCost = {};
    let totalCost = 0;
    for (const breakdown of session.modelBreakdowns || []) {
      const cost = Number.isFinite(breakdown.cost) ? breakdown.cost : undefined;
      const contribution = cost ?? breakdown.inputTokens + breakdown.outputTokens + breakdown.cacheWriteTokens + breakdown.cacheReadTokens;
      if (contribution > 0) {
        modelCost[breakdown.model] = (modelCost[breakdown.model] || 0) + contribution;
        totalCost += contribution;
      }
    }

    if (totalCost === 0 || Object.keys(modelCost).length === 0) {
      continue;
    }

    const entries = Object.entries(modelCost).sort((left, right) => right[1] - left[1]);
    const [winnerModel, winnerValue] = entries[0];
    const ratio = winnerValue / totalCost;

    if (ratio >= 0.7 && !LOW_TIER_MODELS.has(winnerModel.toLowerCase())) {
      affected.push(session.sessionId);
      details.push({
        sessionId: session.sessionId,
        ratio,
        contribution: winnerValue
      });
    }
  }

  if (affected.length === 0) {
    return [];
  }

  const maxRatio = details.reduce((maxValue, detail) => Math.max(maxValue, detail.ratio), 0);
  const scoreContribution = scoreForDriver({
    baseScore: 16,
    affectedCount: affected.length,
    totalSessions: sessions.length,
    distanceToThreshold: maxRatio - 0.7,
    affectedTokens: details.reduce((sum, detail) => sum + detail.contribution, 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.expensive-model-choice",
      title: "Dominant expensive model usage",
      severity: "high",
      scoreContribution,
      sampleSize: affected.length,
      affectedSessions: affected,
      confidence: 0.88,
      why: "One model dominates session cost-share above 70%, suggesting higher spend per token profile.",
      likelyFix: "Pin a lower-cost fallback model for non-complex tasks.",
      evidenceSummary: `Dominant models in sessions: ${affected.join(", ")}`
    }
  ];
}

function detectHighOutputRatio(sessions) {
  const byProject = new Map();
  for (const session of sessions) {
    if (session.outputRatio === null || session.outputRatio <= 0 || session.inputTokens < 20) {
      continue;
    }
    const list = byProject.get(session.projectPath) || [];
    list.push(session);
    byProject.set(session.projectPath, list);
  }

  const affected = [];
  const details = [];
  for (const [projectPath, sessionsForProject] of byProject.entries()) {
    const ratios = sessionsForProject.map((session) => session.outputRatio).filter((ratio) => ratio !== null && Number.isFinite(ratio)).sort((a, b) => a - b);
    if (ratios.length === 0) {
      continue;
    }
    const projectMedian = quantile(ratios, 0.5);
    const project95 = quantile(ratios, 0.95);
    for (const session of sessionsForProject) {
      const ratio = session.outputRatio;
      const absoluteHigh = ratio >= 1 && ratio >= projectMedian * 1.5;
      const baselineHigh = ratios.length >= 3 && ratio > project95 * 1.1 && ratio >= projectMedian * 2;
      if (ratio > 0 && (absoluteHigh || baselineHigh)) {
        affected.push(session.sessionId);
        details.push({
          sessionId: session.sessionId,
          ratio,
          outputTokens: session.outputTokens,
          threshold: Math.max(1, project95 * 1.1, projectMedian * 2),
          projectPath
        });
      }
    }
  }

  if (affected.length === 0) {
    return [];
  }

  const unique = [...new Set(affected)];
  const maxDistance = Math.max(
    ...details.map((detail) => detail.ratio / Math.max(0.0001, detail.threshold) - 1),
    0
  );
  const scoreContribution = scoreForDriver({
    baseScore: unique.length > 3 ? 14 : 9,
    affectedCount: unique.length,
    totalSessions: sessions.length,
    distanceToThreshold: maxDistance,
    affectedTokens: details.reduce((sum, detail) => sum + detail.outputTokens, 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.outputTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.high-output-ratio",
      title: "Output-heavy interaction pattern",
      severity: unique.length > 3 ? "high" : "medium",
      scoreContribution,
      sampleSize: unique.length,
      affectedSessions: unique,
      confidence: 0.75,
      why: "Output tokens are high relative to inputs compared with project baseline.",
      likelyFix: "Trim verbose outputs, prefer summaries, and cap diagnostic detail by default.",
      evidenceSummary: `High ratios in ${unique.length} session(s).`
    }
  ];
}

function detectCacheMiss(sessions) {
  const ratios = sessions
    .filter((session) => session.cacheWriteTokens > 0 || session.cacheReadTokens > 0)
    .map((session) => session.cacheReadRatio)
    .filter((ratio) => ratio !== null && Number.isFinite(ratio));
  const projectMedian = quantile(ratios, 0.5);
  if (ratios.length === 0 || !Number.isFinite(projectMedian)) {
    return [];
  }

  const affected = sessions.filter((session) => {
    if (!(session.cacheWriteTokens > 0 || session.cacheReadTokens > 0)) {
      return false;
    }
    if (session.cacheReadRatio === null) {
      return false;
    }
    if (session.cacheReadRatio > 0.25) {
      return false;
    }
    return session.cacheReadRatio < Math.max(0.08, projectMedian * 0.4);
  });

  if (affected.length === 0) {
    return [];
  }

  const affectedIds = affected.map((session) => session.sessionId);
  const scoreContribution = scoreForDriver({
    baseScore: 12,
    affectedCount: affected.length,
    totalSessions: sessions.length,
    distanceToThreshold: projectMedian > 0 ? (projectMedian - Math.min(...affected.map((session) => session.cacheReadRatio || projectMedian))) / Math.max(0.001, projectMedian) : 0,
    affectedTokens: affected.reduce((sum, session) => sum + session.cacheWriteTokens + session.cacheReadTokens, 0),
    totalTokens: sessions.reduce((sum, session) => sum + session.totalTokens, 0)
  });

  return [
    {
      id: "token-blame.cache-miss",
      title: "Likely cache-miss pattern",
      severity: "medium",
      scoreContribution,
      sampleSize: affected.length,
      affectedSessions: affectedIds,
      confidence: 0.67,
      why: "Session cache-read shares are much lower than project baseline while cache writes stay non-trivial.",
      likelyFix: "Stabilize prompt structure and repeated sections to increase cache reuse.",
      evidenceSummary: `Cache-read ratio is under project norm in ${affected.length} session(s).`
    }
  ];
}

function detectCacheWritePressure(sessions) {
  const byProjectModel = new Map();
  for (const session of sessions) {
    for (const model of session.modelList) {
      const key = `${session.projectPath}|${model}`;
      const list = byProjectModel.get(key) || [];
      list.push(session);
      byProjectModel.set(key, list);
    }
  }

  const affected = [];
  for (const sessionsWithKey of byProjectModel.values()) {
    if (sessionsWithKey.length < 2) {
      continue;
    }
    const writeValues = sessionsWithKey.map((session) => session.cacheWriteTokens).filter((value) => value > 0).sort((a, b) => a - b);
    if (writeValues.length < 2) {
      continue;
    }
    const threshold = quantile(writeValues, 0.9);
    for (const session of sessionsWithKey) {
      if (session.cacheWriteTokens >= threshold && session.cacheWriteTokens > 100) {
        affected.push(session.sessionId);
      }
    }
  }

  if (affected.length === 0) {
    return [];
  }

  const unique = [...new Set(affected)];
  const scoreContribution = scoreForDriver({
    baseScore: 10,
    affectedCount: unique.length,
    totalSessions: sessions.length,
    distanceToThreshold: 0.4,
    affectedTokens: affected.reduce((sum, sessionId) => {
      const match = sessions.find((session) => session.sessionId === sessionId);
      return sum + (match ? match.cacheWriteTokens : 0);
    }, 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.cacheWriteTokens + session.cacheReadTokens), 0)
  });

  return [
    {
      id: "token-blame.cache-write-pressure",
      title: "Sustained cache-write pressure",
      severity: "low",
      scoreContribution,
      sampleSize: unique.length,
      affectedSessions: unique,
      confidence: 0.6,
      why: "Repeated sessions under same project/model pair write large amounts of cache tokens.",
      likelyFix: "Reduce short prompt churn and keep reusable context blocks stable.",
      evidenceSummary: `High cache-write sessions for shared project/model pairing: ${unique.join(", ")}`
    }
  ];
}

function detectToolResultBloat(sessions) {
  const ratios = sessions
    .map((session) => session.outputRatio)
    .filter((ratio) => ratio !== null && Number.isFinite(ratio));
  const outputP95 = quantile(ratios, 0.95);
  const affected = [];

  for (const session of sessions) {
    const toolSignal = session.toolResultTokens > 0;
    const ratio = session.outputRatio ?? 0;
    const highOutput = outputP95 > 0 && ratio > outputP95;

    if (toolSignal && session.toolResultTokens >= session.inputTokens * 2) {
      affected.push(session.sessionId);
      continue;
    }

    if (toolSignal && session.toolResultTokens > 0 && ratio >= 2.5) {
      affected.push(session.sessionId);
      continue;
    }

    if (!toolSignal && highOutput && session.inputTokens < 200 && ratio >= 5) {
      affected.push(session.sessionId);
    }
  }

  if (affected.length === 0) {
    return [];
  }

  const unique = [...new Set(affected)];
  const scoreContribution = scoreForDriver({
    baseScore: 12,
    affectedCount: unique.length,
    totalSessions: sessions.length,
    distanceToThreshold: 1.5,
    affectedTokens: affected.reduce((sum, sessionId) => {
      const match = sessions.find((session) => session.sessionId === sessionId);
      return sum + (match ? match.toolResultTokens : 0);
    }, 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.toolResultTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.tool-result-bloat",
      title: "Possible tool result bloat",
      severity: "medium",
      scoreContribution,
      sampleSize: unique.length,
      affectedSessions: unique,
      confidence: 0.7,
      why: "Detected tool output-heavy sessions with low input compared to output.",
      likelyFix: "Trim tool output payloads or request summary-mode tool results.",
      evidenceSummary: `${unique.length} session(s) show tool-result-heavy token patterns.`
    }
  ];
}

function detectCostInefficiencyWithoutCache(sessions) {
  const affected = [];
  for (const session of sessions) {
    if (!Number.isFinite(session.estimatedCost) || !Number.isFinite(session.estimatedCacheSavings)) {
      continue;
    }
    if (session.estimatedCost <= 0 || session.estimatedCacheSavings <= 0) {
      continue;
    }
    if ((session.cacheReadRatio ?? 0) > 0.2) {
      continue;
    }
    if (session.totalTokens < 2000) {
      continue;
    }
    if (session.estimatedCacheSavingsRatio === undefined || session.estimatedCacheSavingsRatio < 0.02) {
      continue;
    }
    affected.push(session.sessionId);
  }

  if (affected.length === 0) {
    return [];
  }

  const unique = [...new Set(affected)];
  const scoreContribution = scoreForDriver({
    baseScore: 12,
    affectedCount: unique.length,
    totalSessions: sessions.length,
    distanceToThreshold: 0.55,
    affectedTokens: unique.reduce((sum, sessionId) => sum + sessionTokenTotal(sessions, sessionId), 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.cost-inefficiency-without-cache",
      title: "Large cost impact from low cache reuse",
      severity: "medium",
      scoreContribution,
      sampleSize: unique.length,
      affectedSessions: unique,
      confidence: 0.74,
      why: "Estimated cache savings indicate meaningful avoidable cost if cache-read reuse improved.",
      likelyFix: "Stabilize prompts and shared context to raise cache hit usage.",
      evidenceSummary: `${unique.length} session(s) with stronger savings potential without cache usage.`
    }
  ];
}

function detectNoisyToolLoop(sessions) {
  const affected = [];
  for (const session of sessions) {
    const eventTools = session.events || [];
    if (eventTools.length < 4) {
      continue;
    }

    const toolSignatureCount = new Map();
    for (const event of eventTools) {
      if (typeof event.toolSignature === "string") {
        toolSignatureCount.set(event.toolSignature, (toolSignatureCount.get(event.toolSignature) || 0) + 1);
      }
    }

    const highestToolCount = [...toolSignatureCount.values()].reduce((maxValue, value) => Math.max(maxValue, value), 0);
    if (highestToolCount < 3) {
      continue;
    }

    if (!Number.isFinite(session.toolResultTokens) || session.toolResultTokens <= 0) {
      continue;
    }

    const ratio = session.toolResultTokens / Math.max(1, session.inputTokens + 1);
    if (ratio < 0.2) {
      continue;
    }

    affected.push(session.sessionId);
  }

  if (affected.length === 0) {
    return [];
  }

  const unique = [...new Set(affected)];
  const scoreContribution = scoreForDriver({
    baseScore: 11,
    affectedCount: unique.length,
    totalSessions: sessions.length,
    distanceToThreshold: 0.5,
    affectedTokens: unique.reduce((sum, sessionId) => sum + sessionTokenTotal(sessions, sessionId), 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.noisy-tool-loop",
      title: "Noisy repeated tool loops",
      severity: "low",
      scoreContribution,
      sampleSize: unique.length,
      affectedSessions: unique,
      confidence: 0.68,
      why: "Multiple repeated tool signatures and high tool-result footprint suggest looped tool output patterns.",
      likelyFix: "Debounce tool polling and shorten repeated context payloads.",
      evidenceSummary: `${unique.length} session(s) include repeated tool signatures with notable tool-result volume.`
    }
  ];
}

function detectShortFragmentedSessions(sessions) {
  const byProjectModel = new Map();
  for (const session of sessions) {
    if (!Number.isFinite(session.startTimeMs)) {
      continue;
    }
    for (const model of session.modelList) {
      const key = `${session.projectPath}|${model}`;
      const list = byProjectModel.get(key) || [];
      list.push(session);
      byProjectModel.set(key, list);
    }
  }

  const affected = [];
  for (const sessionsForPair of byProjectModel.values()) {
    const sorted = sessionsForPair.slice().sort((left, right) => left.startTimeMs - right.startTimeMs);

    if (sorted.length < 3) {
      continue;
    }

    const tokenP95 = quantile(sorted.map((session) => session.totalTokens).filter((value) => value > 0), 0.95);
    const targetTokens = Math.max(2500, tokenP95 * 0.9);

    for (let start = 0; start < sorted.length; start += 1) {
      const bucket = [];
      let end = start;
      let totalTokens = 0;
      const windowStart = sorted[start].startTimeMs;

      while (end < sorted.length) {
        const candidate = sorted[end];
        const candidateStart = candidate.startTimeMs;
        if (!Number.isFinite(candidate.durationMs)) {
          end += 1;
          continue;
        }

        const durationMs = candidate.durationMs;
        if (candidateStart - windowStart > FRAGMENTED_WINDOW_MS) {
          break;
        }
        if (durationMs <= SHORT_SESSION_DURATION_MS) {
          totalTokens += candidate.totalTokens;
          bucket.push(candidate);
        }
        end += 1;
      }

      if (bucket.length >= 3 && totalTokens >= targetTokens) {
        affected.push(...bucket.map((session) => session.sessionId));
        break;
      }
    }
  }

  if (affected.length === 0) {
    return [];
  }

  const unique = [...new Set(affected)];
  const scoreContribution = scoreForDriver({
    baseScore: 12,
    affectedCount: unique.length,
    totalSessions: sessions.length,
    distanceToThreshold: 0.7,
    affectedTokens: affected.reduce((sum, sessionId) => {
      const match = sessions.find((session) => session.sessionId === sessionId);
      return sum + (match ? match.totalTokens : 0);
    }, 0),
    totalTokens: sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0)
  });

  return [
    {
      id: "token-blame.short-fragmented-sessions",
      title: "Many short sessions near the same timeline",
      severity: "medium",
      scoreContribution,
      sampleSize: unique.length,
      affectedSessions: unique,
      confidence: 0.68,
      why: "Short sessions clustered within 90m produced combined token volume comparable to one long run.",
      likelyFix: "Consider a continuous context window with checkpointed checkpoints instead of frequent resets.",
      evidenceSummary: `Cluster includes ${unique.length} session(s).`
    }
  ];
}

function detectHealthyCacheSignals(sessions) {
  const signals = [];
  const byProject = new Map();

  for (const session of sessions) {
    if (session.cacheReadRatio === null) {
      continue;
    }
    const list = byProject.get(session.projectPath) || [];
    list.push(session);
    byProject.set(session.projectPath, list);
  }

  for (const [projectPath, sessionsForProject] of byProject.entries()) {
    if (sessionsForProject.length < 2) {
      continue;
    }
    const ratios = sessionsForProject.map((session) => session.cacheReadRatio).filter((ratio) => Number.isFinite(ratio));
    if (ratios.length === 0) {
      continue;
    }

    const projectMedian = quantile(ratios, 0.5);
    const healthy = sessionsForProject.filter((session) => session.cacheReadRatio >= Math.max(0.25, projectMedian));
    if (healthy.length >= 2) {
      signals.push({
        id: "token-blame.cache-health.reuse",
        title: "Cache reuse appears healthy",
        severity: "low",
        isPositive: true,
        scoreContribution: 0,
        affectedSessions: [...new Set(healthy.map((session) => session.sessionId))],
        confidence: 0.8,
        why: `Project ${projectPath} has ${healthy.length} sessions with cache read ratios above project median.`,
        likelyFix: "Keep cache-reuse-friendly structure stable across these sessions.",
        evidenceSummary: `Healthy cache sessions: ${healthy.map((session) => session.sessionId).join(", ")}`
      });
    }
  }

  const byProjectModel = new Map();
  for (const session of sessions) {
    for (const model of session.modelList) {
      const key = `${session.projectPath}|${model}`;
      const list = byProjectModel.get(key) || [];
      list.push(session);
      byProjectModel.set(key, list);
    }
  }

  for (const [projectModelKey, sessionsForPair] of byProjectModel.entries()) {
    if (sessionsForPair.length < 3) {
      continue;
    }
    const ratios = sessionsForPair.map((session) => session.cacheReadRatio).filter((ratio) => Number.isFinite(ratio));
    if (ratios.length < 3) {
      continue;
    }
    const minRatio = Math.min(...ratios);
    const maxRatio = Math.max(...ratios);
    if (minRatio >= 0.15 && (maxRatio - minRatio) <= 0.6) {
      signals.push({
        id: "token-blame.cache-health.stable-reuse",
        title: "Stable cache reuse for project/model pair",
        severity: "low",
        isPositive: true,
        scoreContribution: 0,
        affectedSessions: [...new Set(sessionsForPair.map((session) => session.sessionId))],
        confidence: 0.72,
        why: `Project/model pair ${projectModelKey} shows low cache-read ratio volatility and sustained reuse.`,
        likelyFix: "Reuse this stable session pattern as a template for future runs.",
        evidenceSummary: `Pair session count: ${sessionsForPair.length}`
      });
    }
  }

  return signals;
}

function aggregateModelBreakdowns(entries) {
  const grouped = new Map();
  for (const entry of entries) {
    if (!entry || !entry.model) {
      continue;
    }
    const current = grouped.get(entry.model) || {
      model: entry.model,
      inputTokens: 0,
      outputTokens: 0,
      cacheWriteTokens: 0,
      cacheReadTokens: 0,
      cost: 0
    };

    current.inputTokens += entry.inputTokens ?? 0;
    current.outputTokens += entry.outputTokens ?? 0;
    current.cacheWriteTokens += entry.cacheWriteTokens ?? 0;
    current.cacheReadTokens += entry.cacheReadTokens ?? 0;
    if (Number.isFinite(entry.cost)) {
      current.cost += entry.cost;
    }

    grouped.set(entry.model, current);
  }
  return [...grouped.values()];
}

function mapDriversBySession(drivers) {
  const result = {};
  for (const driver of drivers || []) {
    for (const sessionId of driver.affectedSessions || []) {
      if (!result[sessionId]) {
        result[sessionId] = [];
      }
      result[sessionId].push(driver);
    }
  }
  return result;
}

function collectPricingWarnings(sessions, summary) {
  const warnings = new Set();
  for (const session of sessions || []) {
    for (const warning of session.pricingWarnings || []) {
      warnings.add(warning);
    }
  }
  for (const model of summary?.byModel || []) {
    for (const warning of model.pricingWarnings || []) {
      warnings.add(warning);
    }
  }
  return [...warnings].sort();
}

function lowerConfidence(current, candidate) {
  const rank = { high: 3, medium: 2, low: 1 };
  const currentRank = rank[current] || 2;
  const candidateRank = rank[candidate] || 2;
  return candidateRank < currentRank ? candidate : current;
}

function pickSeverity(count, base) {
  if (count >= 5) {
    return "high";
  }
  if (base >= 18 || count >= 3) {
    return "high";
  }
  if (count >= 2 || base >= 12) {
    return "medium";
  }
  return "low";
}

function roundCurrency(value) {
  if (!Number.isFinite(value)) {
    return undefined;
  }
  return Number(value.toFixed(8));
}

function quantile(values, pct) {
  if (!values.length) {
    return 0;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * pct) - 1));
  return sorted[index];
}

function scoreForDriver({
  baseScore,
  affectedCount,
  totalSessions,
  distanceToThreshold = 0,
  affectedTokens = 0,
  totalTokens = 0
}) {
  const total = Math.max(1, totalSessions);
  const affected = Math.min(Math.max(affectedCount, 0), total);
  const coverage = affected / total;
  const relativeMagnitude = affectedTokens > 0 && totalTokens > 0 ? Math.min(1, affectedTokens / totalTokens) : 0;
  const absoluteMagnitude = Math.min(Math.log10(Math.max(affectedTokens, 1) + 1) / 7.5, 1);
  const datasetMagnitude = Math.min(Math.log10(Math.max(totalTokens, 1) + 1) / 7.5, 1);
  const magnitude = Math.min(1, (0.6 * relativeMagnitude) + (0.25 * absoluteMagnitude) + (0.15 * datasetMagnitude));
  const severityBoost = clamp(1 + clamp(distanceToThreshold, 0, 2) * 0.4, 1, 2.5);
  const tokenBoost = 1 + magnitude * 0.95;
  return Math.round(baseScore * (0.4 + coverage) * severityBoost * tokenBoost);
}

function sessionTokenTotal(sessions, sessionId) {
  for (const session of sessions) {
    if (session.sessionId === sessionId) {
      return session.totalTokens;
    }
  }
  return 0;
}

function uniqueSessions(events) {
  const ids = [];
  for (const event of events) {
    const sessionId = event.sessionId || "unknown-session";
    if (!ids.includes(sessionId)) {
      ids.push(sessionId);
    }
  }
  return ids;
}

function summarizeEventsForScoring(events) {
  const bySession = new Map();
  for (const event of events || []) {
    const sessionId = event.sessionId || "unknown-session";
    const current = bySession.get(sessionId) || {
      sessionId,
      totalTokens: 0
    };
    current.totalTokens += event.totalTokens || 0;
    bySession.set(sessionId, current);
  }
  return [...bySession.values()];
}

function timeDiffMs(current, previous) {
  const left = previous.startTimeMs ?? previous.endTimeMs ?? 0;
  const right = current.startTimeMs ?? current.endTimeMs ?? 0;
  return right - left;
}

function reconcileDominantValue(values, fallback, unknownValue) {
  const resolution = resolveSessionValues(values, unknownValue);
  return resolution.hasKnown ? resolution.dominant : fallback || unknownValue;
}

function resolveSessionModels(values) {
  const resolution = resolveSessionValues(values, "unknown-model");
  if (!resolution.hasKnown) {
    return ["unknown-model"];
  }

  const ordered = [...resolution.values];
  if (!ordered.includes(resolution.dominant)) {
    ordered.unshift(resolution.dominant);
  }

  return ordered;
}

function resolveSessionValues(values, unknownValue) {
  const counts = new Map();
  let hasKnown = false;
  for (const value of values) {
    if (typeof value !== "string") {
      continue;
  }
    const normalized = value.trim();
    if (!normalized || normalized === unknownValue) {
      continue;
    }
    hasKnown = true;
    counts.set(normalized, (counts.get(normalized) || 0) + 1);
  }

  if (!hasKnown) {
    return { hasKnown: false, dominant: unknownValue, values: [unknownValue] };
  }

  let dominant = undefined;
  let topCount = -1;
  for (const [value, count] of counts.entries()) {
    if (count > topCount) {
      dominant = value;
      topCount = count;
    }
  }
  const knownValues = [...counts.keys()].sort();
  return { hasKnown: true, dominant, values: knownValues, topCount };
}

function hasNearDuplicateSignature(left, right) {
  const leftSignature = left.raw?.commandSignature || "";
  const rightSignature = right.raw?.commandSignature || "";

  if (leftSignature && rightSignature) {
    if (leftSignature === rightSignature) {
      return true;
    }

    const leftHead2 = headTokens(leftSignature, 2);
    const rightHead2 = headTokens(rightSignature, 2);
    if (leftHead2 && rightHead2 && leftHead2 === rightHead2) {
      return true;
    }

    const leftHead3 = headTokens(leftSignature, 3);
    const rightHead3 = headTokens(rightSignature, 3);
    return Boolean(leftHead3 && rightHead3 && leftHead3 === rightHead3);
  }

  if (!leftSignature && !rightSignature) {
    const leftTool = left.raw?.toolCallSignature;
    const rightTool = right.raw?.toolCallSignature;
    return Boolean(leftTool) && leftTool === rightTool;
  }

  return false;
}

function headTokens(signature, count) {
  const tokens = signature.trim().split(/\s+/).filter(Boolean);
  if (tokens.length < count) {
    return null;
  }
  return tokens.slice(0, count).join(" ");
}

function chooseEarlierTime(current, candidate) {
  if (!Number.isFinite(current)) {
    return candidate;
  }
  return Math.min(current, candidate);
}

function chooseLaterTime(current, candidate) {
  if (!Number.isFinite(current)) {
    return candidate;
  }
  return Math.max(current, candidate);
}

function clamp(value, min, max) {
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
