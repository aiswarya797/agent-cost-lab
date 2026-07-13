const ONE_MILLION = 1_000_000;

export const PRICE_CATALOG = {
  priceCatalogVersion: "2026-07-10-local-catalog",
  effectiveDate: "2026-07-10",
  currency: "USD",
  source: {
    label: "Agent Cost Lab bundled public-price seed",
    url: "https://github.com/"
  },
  staleAfterDays: 120,
  models: {
    "gpt-4": { inputPerMillion: 30, outputPerMillion: 60 },
    "gpt-4o": { inputPerMillion: 5, outputPerMillion: 10 },
    "gpt-4o-mini": { inputPerMillion: 0.15, outputPerMillion: 0.6 },
    "gpt-4.1-mini": { inputPerMillion: 0.15, outputPerMillion: 0.6 },
    "gpt-3.5-turbo": { inputPerMillion: 0.5, outputPerMillion: 1.5 },
    "claude-3-haiku": { inputPerMillion: 0.25, outputPerMillion: 1.25 },
    "claude-3-haiku-20240307": { inputPerMillion: 0.25, outputPerMillion: 1.25 },
    "claude-3-5-sonnet-20240620": { inputPerMillion: 0.3, outputPerMillion: 1.5 },
    "claude-3-opus": { inputPerMillion: 1.5, outputPerMillion: 6 },
    "claude-3-opus-20240229": { inputPerMillion: 1.5, outputPerMillion: 6 }
  },
  fallback: {
    inputPerMillion: 0.4,
    outputPerMillion: 1.5,
    sourceConfidence: "low"
  }
};

export function estimateTokenCost({ model, inputTokens = 0, outputTokens = 0, cacheWriteTokens = 0, cacheReadTokens = 0 }, config = {}) {
  const price = resolveModelPrice(model, config);
  const inputRate = perToken(price.inputPerMillion);
  const outputRate = perToken(price.outputPerMillion);
  const cacheReadRate = perToken(price.cacheReadPerMillion ?? price.inputPerMillion);
  const cacheWriteRate = perToken(price.cacheWritePerMillion ?? price.inputPerMillion);
  const inputCost = inputTokens * inputRate;
  const cacheWriteCost = cacheWriteTokens * cacheWriteRate;
  const cacheReadCost = cacheReadTokens * cacheReadRate;
  const inputNoCacheCost = (inputTokens + cacheWriteTokens + cacheReadTokens) * inputRate;
  const outputCost = outputTokens * outputRate;

  return {
    estimatedCost: roundCurrency(inputCost + cacheWriteCost + cacheReadCost + outputCost),
    estimatedCostWithoutCache: roundCurrency(inputNoCacheCost + outputCost),
    estimatedCacheSavings: roundCurrency(Math.max(0, inputNoCacheCost - cacheReadCost - inputCost - cacheWriteCost)),
    model: price.model,
    sourceConfidence: price.sourceConfidence,
    priceCatalogVersion: price.priceCatalogVersion,
    effectiveDate: price.effectiveDate,
    source: price.source,
    warnings: price.warnings
  };
}

export function resolveModelPrice(model, config = {}) {
  const normalized = normalizeModelName(model);
  const overrides = config?.pricing?.models && typeof config.pricing.models === "object" ? config.pricing.models : {};
  const override = findRate(normalized, overrides);
  if (override) {
    return normalizeRate({
      model: normalized,
      rate: override.rate,
      sourceConfidence: "high",
      source: override.rate.source || "config override",
      priceCatalogVersion: "config-override",
      effectiveDate: override.rate.effectiveDate || new Date().toISOString().slice(0, 10),
      warnings: staleWarnings(override.rate.effectiveDate, "pricing.override.stale")
    });
  }

  const bundled = findRate(normalized, PRICE_CATALOG.models);
  if (bundled) {
    return normalizeRate({
      model: bundled.key,
      rate: bundled.rate,
      sourceConfidence: "medium",
      source: PRICE_CATALOG.source,
      priceCatalogVersion: PRICE_CATALOG.priceCatalogVersion,
      effectiveDate: PRICE_CATALOG.effectiveDate,
      warnings: staleWarnings(PRICE_CATALOG.effectiveDate, "pricing.catalog.stale")
    });
  }

  return normalizeRate({
    model: normalized || "unknown-model",
    rate: PRICE_CATALOG.fallback,
    sourceConfidence: "low",
    source: "unknown-model fallback",
    priceCatalogVersion: PRICE_CATALOG.priceCatalogVersion,
    effectiveDate: PRICE_CATALOG.effectiveDate,
    warnings: [`pricing.unknownModel:${normalized || "unknown-model"}`, ...staleWarnings(PRICE_CATALOG.effectiveDate, "pricing.catalog.stale")]
  });
}

export function pricingCatalogMetadata(config = {}) {
  return {
    priceCatalogVersion: PRICE_CATALOG.priceCatalogVersion,
    effectiveDate: PRICE_CATALOG.effectiveDate,
    currency: config?.pricing?.currency || PRICE_CATALOG.currency,
    source: PRICE_CATALOG.source,
    warnings: staleWarnings(PRICE_CATALOG.effectiveDate, "pricing.catalog.stale")
  };
}

function findRate(model, rates) {
  if (!model || !rates || typeof rates !== "object") {
    return undefined;
  }
  if (rates[model]) {
    return { key: model, rate: rates[model] };
  }
  for (const [candidate, rate] of Object.entries(rates)) {
    const normalizedCandidate = normalizeModelName(candidate);
    if (
      model === normalizedCandidate ||
      model.startsWith(`${normalizedCandidate}-`) ||
      model.startsWith(`${normalizedCandidate}.`) ||
      model.startsWith(`${normalizedCandidate}:`) ||
      model.startsWith(`${normalizedCandidate}@`)
    ) {
      return { key: normalizedCandidate, rate };
    }
  }
  return undefined;
}

function normalizeRate({ model, rate, sourceConfidence, source, priceCatalogVersion, effectiveDate, warnings }) {
  return {
    model,
    inputPerMillion: finiteNumber(rate.inputPerMillion, PRICE_CATALOG.fallback.inputPerMillion),
    outputPerMillion: finiteNumber(rate.outputPerMillion, PRICE_CATALOG.fallback.outputPerMillion),
    cacheReadPerMillion: finiteNumber(rate.cacheReadPerMillion, finiteNumber(rate.inputPerMillion, PRICE_CATALOG.fallback.inputPerMillion) * 0.1),
    cacheWritePerMillion: finiteNumber(rate.cacheWritePerMillion, rate.inputPerMillion),
    sourceConfidence,
    source,
    priceCatalogVersion,
    effectiveDate,
    warnings: warnings || []
  };
}

function normalizeModelName(value) {
  if (typeof value !== "string") {
    return "unknown-model";
  }
  let normalized = value.trim().toLowerCase().replace(/["'`]/g, "");
  const providerPrefix = normalized.match(/^([^/]+)\/(.+)$/);
  if (providerPrefix && ["openai", "anthropic", "google", "azure", "bedrock", "aws", "meta", "cohere", "groq"].includes(providerPrefix[1])) {
    normalized = providerPrefix[2];
  }
  if (normalized.includes("@")) {
    normalized = normalized.replace(/@[^@]+$/g, "");
  }
  const tag = normalized.match(/^(.*):([^:]+)$/);
  if (tag && !/^[0-9]/.test(tag[2])) {
    normalized = tag[1];
  }
  return normalized.replace(/\(.*\)$/g, "").trim() || "unknown-model";
}

function staleWarnings(effectiveDate, code) {
  const parsed = Date.parse(effectiveDate || "");
  if (Number.isNaN(parsed)) {
    return [code];
  }
  const ageDays = (Date.now() - parsed) / (24 * 60 * 60 * 1000);
  return ageDays > PRICE_CATALOG.staleAfterDays ? [code] : [];
}

function perToken(perMillion) {
  return finiteNumber(perMillion, 0) / ONE_MILLION;
}

function finiteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function roundCurrency(value) {
  return Math.round(value * 1_000_000_000_000) / 1_000_000_000_000;
}
