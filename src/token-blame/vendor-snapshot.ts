import { readFile } from "node:fs/promises";
import path from "node:path";

export async function parseVendorSnapshot(snapshotPath) {
  const source = path.resolve(snapshotPath);
  const text = await readFile(source, "utf8");
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      source,
      warnings: [`vendorSnapshot.empty:${source}`]
    };
  }

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return normalizeSnapshot(JSON.parse(trimmed), source);
    } catch (error) {
      return {
        source,
        warnings: [`vendorSnapshot.unparseableJson:${source}`]
      };
    }
  }

  return parseCsvSnapshot(trimmed, source);
}

export function reconcileVendorSnapshot(snapshot, sessions = []) {
  if (!snapshot) {
    return undefined;
  }
  const warnings = [...(snapshot.warnings || [])];
  const localWindow = inferLocalWindow(sessions);
  const notes = [];
  const localTokens = sessions.reduce((sum, session) => sum + (session.totalTokens || 0), 0);
  const localCost = sessions.reduce((sum, session) => sum + (Number.isFinite(session.estimatedCost) ? session.estimatedCost : 0), 0);

  if (snapshot.usageWindow && localWindow && !windowsOverlap(snapshot.usageWindow, localWindow)) {
    warnings.push("vendorSnapshot.windowMismatch");
  }

  if (Number.isFinite(snapshot.reportedTokens)) {
    const delta = snapshot.reportedTokens - localTokens;
    notes.push(`Vendor reported ${snapshot.reportedTokens} tokens; local parsed logs include ${localTokens} tokens; delta=${delta}.`);
  }
  if (Number.isFinite(snapshot.reportedCost)) {
    const delta = snapshot.reportedCost - localCost;
    notes.push(`Vendor reported cost ${snapshot.reportedCost}; local estimated cost is ${localCost}; delta=${round(delta)}.`);
  }
  if (notes.length === 0) {
    notes.push("Vendor snapshot was parsed, but no comparable token or cost fields were found.");
    warnings.push("vendorSnapshot.lowComparableFields");
  }

  return {
    snapshot,
    localWindow,
    localTokens,
    localEstimatedCost: localCost,
    sourceConfidence: warnings.length > 0 ? "medium" : "high",
    notes,
    warnings
  };
}

function normalizeSnapshot(data, source) {
  const raw = Array.isArray(data) ? data[0] : data;
  if (!raw || typeof raw !== "object") {
    return {
      source,
      warnings: [`vendorSnapshot.unsupportedShape:${source}`]
    };
  }
  const usageWindow = normalizeWindow(raw.usageWindow || raw.window || raw.billingWindow || raw.period || raw);
  return {
    source,
    capturedAt: firstString(raw, ["capturedAt", "createdAt", "exportedAt", "timestamp"]) || new Date().toISOString(),
    provider: firstString(raw, ["provider", "vendor", "source"]) || "unknown-provider",
    accountScope: firstString(raw, ["accountScope", "account", "workspace", "org"]) || "unknown-scope",
    usageWindow,
    reportedTokens: firstNumber(raw, ["reportedTokens", "totalTokens", "tokens", "usageTokens"]),
    reportedCost: firstNumber(raw, ["reportedCost", "totalCost", "cost", "amountUsd", "usd"]),
    reportedLimit: firstNumber(raw, ["reportedLimit", "limit", "tokenLimit", "budget"]),
    warnings: []
  };
}

function parseCsvSnapshot(text, source) {
  const [headerLine, valueLine] = text.split(/\r?\n/).filter(Boolean);
  if (!headerLine || !valueLine) {
    return {
      source,
      warnings: [`vendorSnapshot.unparseableCsv:${source}`]
    };
  }
  const headers = splitCsvLine(headerLine).map((item) => item.trim());
  const values = splitCsvLine(valueLine);
  const row = {};
  headers.forEach((header, index) => {
    row[header] = values[index];
  });
  return normalizeSnapshot(row, source);
}

function normalizeWindow(value) {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const start = firstString(value, ["start", "since", "from", "windowStart", "usageStart"]);
  const end = firstString(value, ["end", "until", "to", "windowEnd", "usageEnd"]);
  if (!start && !end) {
    return undefined;
  }
  return {
    start,
    end
  };
}

function inferLocalWindow(sessions) {
  const times = [];
  for (const session of sessions || []) {
    if (Number.isFinite(session.startTimeMs)) {
      times.push(session.startTimeMs);
    }
    if (Number.isFinite(session.endTimeMs)) {
      times.push(session.endTimeMs);
    }
  }
  if (times.length === 0) {
    return undefined;
  }
  const startMs = Math.min(...times);
  const endMs = Math.max(...times);
  return {
    start: new Date(startMs).toISOString(),
    end: new Date(endMs).toISOString()
  };
}

function windowsOverlap(left, right) {
  const leftStart = Date.parse(left.start || "");
  const leftEnd = Date.parse(left.end || "");
  const rightStart = Date.parse(right.start || "");
  const rightEnd = Date.parse(right.end || "");
  if ([leftStart, leftEnd, rightStart, rightEnd].some((value) => Number.isNaN(value))) {
    return true;
  }
  return leftStart <= rightEnd && rightStart <= leftEnd;
}

function firstString(source, keys) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return undefined;
}

function firstNumber(source, keys) {
  for (const key of keys) {
    const value = Number(source[key]);
    if (Number.isFinite(value)) {
      return value;
    }
  }
  return undefined;
}

function splitCsvLine(line) {
  const result = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === "\"") {
      quoted = !quoted;
      continue;
    }
    if (char === "," && !quoted) {
      result.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  result.push(current);
  return result;
}

function round(value) {
  return Math.round(value * 1_000_000) / 1_000_000;
}
