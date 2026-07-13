import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import path from "node:path";
import test from "node:test";
function fixture(file) {
  return path.join("tests", "fixtures", "token-blame", file);
}

async function runTokenBlame(args) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, ["dist/cli.js", "token-blame", ...args], (error, stdout, stderr) => {
      if (error && error.code !== 1) {
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
        return;
      }
      resolve({
        stdout,
        stderr,
        code: error?.code || 0
      });
    });
  });
}

test("ccusage-style session JSON parses and reports totals", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.command, "token-blame");
  assert.equal(report.summary.totalSessions, 2);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(Array.isArray(report.sessions), true);
  assert.equal(report.sessions[0].projectPath.includes("repo-alpha"), true);
});

test("project-grouped JSON is parsed as multiple projects", async () => {
  const result = await runTokenBlame(["--input", fixture("project-grouped.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  const projects = new Set(report.sessions.map((session) => session.projectPath));
  assert.equal(projects.has("repo-alpha"), true);
  assert.equal(projects.has("repo-beta"), true);
  assert.equal(report.summary.totalSessions, 3);
});

test("source-dir input scans nested Claude transcript directories", async () => {
  const result = await runTokenBlame(["--source-dir", fixture("source-dir"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions >= 3, true);
  const projectPaths = new Set(report.sessions.map((session) => session.projectPath));
  assert.equal(projectPaths.has("alpha-project"), true);
  assert.equal(projectPaths.has("meta-project"), true);
  assert.equal(projectPaths.has("stats-project"), true);
});

test("mixed known and missing project within a session resolves to dominant project", async () => {
  const result = await runTokenBlame(["--input", fixture("mixed-project-resolution.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(report.sessions[0].projectPath, "known-repo");
  assert.equal(report.unknownSessionAttribution.project, 0);
});

test("model resolves from provider/metadata shape when mixed with unknown", async () => {
  const result = await runTokenBlame(["--input", fixture("provider-metadata-model-resolution.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(report.sessions[0].modelList.includes("claude-3-haiku-20240307"), true);
  assert.equal(report.unknownSessionAttribution.model, 0);
});

test("source transcript path fallback infers project id from projects/<project-id>.jsonl", async () => {
  const result = await runTokenBlame(["--input", fixture("projects/source-fallback-project.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.sessions[0].projectPath, "source-fallback-project");
  assert.equal(report.unknownSessionAttribution.project, 0);
});

test("JSONL raw usage file is parsed", async () => {
  const result = await runTokenBlame(["--input", fixture("raw-jsonl.log"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 2);
  assert.equal(report.drivers.length >= 0, true);
});

test("malformed JSONL lines are skipped with warnings", async () => {
  const result = await runTokenBlame(["--input", fixture("malformed-lines.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 2);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(Array.isArray(report.warnings), true);
  assert.equal(report.warnings.some((warning) => warning.includes("Skipping invalid JSONL")), true);
});

test("json report includes estimated cost projections by default", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(typeof report.summary.totalEstimatedCost, "number");
  assert.equal(typeof report.summary.totalEstimatedCostWithoutCache, "number");
  assert.equal(typeof report.summary.totalEstimatedCacheSavings, "number");
});

test("no-cost mode suppresses estimated cost fields", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--json", "--no-cost"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalEstimatedCost, undefined);
  assert.equal(report.summary.totalEstimatedCostWithoutCache, undefined);
  assert.equal(report.summary.totalEstimatedCacheSavings, undefined);
});

test("compact JSON omits per-event blobs by default", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  const hasEvents = report.sessions.some((session) => Array.isArray(session.events));
  assert.equal(hasEvents, false);
  assert.equal(Array.isArray(report.topSessions), true);
  assert.ok(report.topSessions.length >= 1);
});

test("verbose JSON keeps per-event blobs", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--json", "--verbose"]);
  const report = JSON.parse(result.stdout);

  const hasEvents = report.sessions.some((session) => Array.isArray(session.events));
  assert.equal(hasEvents, true);
  assert.equal(report.sessions.some((session) => session.events.length > 0), true);
});

test("cost inefficiency without cache emits dedicated driver", async () => {
  const result = await runTokenBlame(["--input", fixture("cost-inefficiency-without-cache.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.cost-inefficiency-without-cache"), true);
});

test("missing usage file path returns error", async () => {
  await assert.rejects(
    async () => runTokenBlame(["--input", "tests/fixtures/token-blame/missing.json"]),
    (error) => {
      assert.equal(error.code, 2);
      assert.match(error.stderr, /Cannot read usage input file/);
      return true;
    }
  );
});

test("top-level session_id takes precedence over message.id", async () => {
  const result = await runTokenBlame(["--input", fixture("claude-message-session-precedence.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(report.sessions[0].sessionId, "real-session-123");
});

test("message.session groups repeated ids even with unique top-level ids", async () => {
  const result = await runTokenBlame(["--input", fixture("message-session-id-in-message.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(report.sessions[0].sessionId, "shared-message-session");
});

test("top-level context session id groups repeated turns", async () => {
  const result = await runTokenBlame(["--input", fixture("context-session-id.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(report.sessions[0].sessionId, "context-session-abc");
});

test("message.context tool tokens are summed into toolResultTokens", async () => {
  const result = await runTokenBlame(["--input", fixture("message-context-toolresult.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalToolResultTokens, 60);
  assert.equal(report.sessions[0].toolResultTokens, 60);
});

test("message-model and model.id are included in session model breakdowns", async () => {
  const result = await runTokenBlame(["--input", fixture("message-model-attribution.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.summary.totalEvents, 2);
  assert.equal(report.sessions[0].modelList.includes("claude-3-haiku-20240307"), true);
  assert.equal(report.sessions[0].modelList.includes("gpt-4o-mini"), true);
  assert.equal(report.sessions[0].modelBreakdowns.some((item) => item.model === "claude-3-haiku-20240307"), true);
  assert.equal(report.sessions[0].modelBreakdowns.some((item) => item.model === "gpt-4o-mini"), true);
});

test("message-scoped project fields are used when top-level project is missing", async () => {
  const result = await runTokenBlame(["--input", fixture("message-project-attribution.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(report.sessions[0].projectPath, "repo-from-message");
});

test("repeated retries sample includes repeated_retries driver", async () => {
  const result = await runTokenBlame(["--input", fixture("repeated-retries.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.ok(report.drivers.some((driver) => driver.id === "token-blame.repeated-retries"));
});

test("fragmented sessions sample includes short_fragmented_sessions driver", async () => {
  const result = await runTokenBlame(["--input", fixture("fragmented.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.ok(report.drivers.some((driver) => driver.id === "token-blame.short-fragmented-sessions"));
});

test("swapped timestamps do not create negative session durations", async () => {
  const result = await runTokenBlame(["--input", fixture("swapped-timestamps.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  for (const session of report.sessions) {
    if (session.durationMs !== undefined) {
      assert.ok(session.durationMs >= 0, `Expected non-negative duration, got ${session.durationMs}`);
    }
  }
});

test("commands with only shared first token do not trigger repeated_retries", async () => {
  const result = await runTokenBlame(["--input", fixture("shared-first-token.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.repeated-retries"), false);
});

test("claude transcript nested message.usage fields parse model and token buckets", async () => {
  const result = await runTokenBlame(["--input", fixture("claude-message-usage.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 2);
  assert.equal(report.summary.totalInputTokens, 155);
  assert.equal(report.summary.totalOutputTokens, 100);
  assert.equal(report.sessions[0].modelList.includes("claude-3-5-sonnet-20240620"), true);
});

test("sessions without cache writes do not automatically trigger cache-miss", async () => {
  const result = await runTokenBlame(["--input", fixture("no-cache-writes.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.cache-miss"), false);
});

test("sessions missing timestamps do not create short_fragmented_sessions by default", async () => {
  const result = await runTokenBlame(["--input", fixture("missing-timestamps-fragmented.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.short-fragmented-sessions"), false);
});

test("missing timestamps and same head command tokens do not trigger repeated_retries", async () => {
  const result = await runTokenBlame(["--input", fixture("shared-head-missing-timestamps.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.repeated-retries"), false);
});

test("long-session is timestamp-only and does not classify by missing duration", async () => {
  const result = await runTokenBlame(["--input", fixture("long-session-no-duration-no-timestamps.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.long-sessions"), false);
});

test("cache-aware output ratio uses cache input and avoids old false positives", async () => {
  const result = await runTokenBlame(["--input", fixture("output-ratio-cache-input.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.drivers.some((driver) => driver.id === "token-blame.high-output-ratio"), false);
});

test("cache health signal appears for stable cache reuse patterns", async () => {
  const result = await runTokenBlame(["--input", fixture("cache-health-positive.jsonl"), "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(Array.isArray(report.healthySignals), true);
  assert.equal(report.healthySignals.length > 0, true);
  assert.equal(report.healthySignals.every((signal) => signal.isPositive === true), true);
});

test("same drivers at different scale yield different blame scores", async () => {
  const smallResult = await runTokenBlame(["--input", fixture("scale-small-output-retries.jsonl"), "--json"]);
  const largeResult = await runTokenBlame(["--input", fixture("scale-large-output-retries.jsonl"), "--json"]);
  const smallReport = JSON.parse(smallResult.stdout);
  const largeReport = JSON.parse(largeResult.stdout);

  const smallDrivers = new Set(smallReport.drivers.map((driver) => driver.id)).values();
  const largeDrivers = new Set(largeReport.drivers.map((driver) => driver.id)).values();
  assert.deepEqual([...smallDrivers].sort(), [...largeDrivers].sort());
  assert.equal(smallReport.drivers.some((driver) => driver.id === "token-blame.repeated-retries"), true);
  assert.notEqual(smallReport.score.score, largeReport.score.score);
});

test("text and JSON modes report same number of drivers", async () => {
  const jsonRun = await runTokenBlame(["--input", fixture("session.json"), "--json"]);
  const textRun = await runTokenBlame(["--input", fixture("session.json"), "--format", "text"]);

  const jsonReport = JSON.parse(jsonRun.stdout);
  const driverCountMatch = textRun.stdout.match(/^Drivers: (\d+)$/m);
  assert.ok(driverCountMatch !== null);
  assert.equal(Number(driverCountMatch[1]), jsonReport.drivers.length);
});

test("dashboard format groups by command tabs", async () => {
  const result = await runTokenBlame(["--input", fixture("dashboard-command-tabs.json"), "--format", "dashboard"]);

  assert.match(result.stdout, /## Command tabs/i);
  assert.match(result.stdout, /Bash/i);
  assert.match(result.stdout, /top sessions/i);
  assert.match(result.stdout, /## Top models/i);
});

test("default non-json token-blame output uses dashboard format", async () => {
  const result = await runTokenBlame(["--input", fixture("dashboard-command-tabs.json")]);

  assert.match(result.stdout, /## Command tabs/i);
  assert.match(result.stdout, /token-blame dashboard/i);
});

test("tool names are deduplicated case-insensitively in top tools", async () => {
  const result = await runTokenBlame(["--input", fixture("dashboard-command-tabs.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  const toolEntries = Array.isArray(report.summary.topTools)
    ? report.summary.topTools.filter((item) => item.toolName && item.toolName.toLowerCase() === "bash")
    : [];
  assert.equal(toolEntries.length, 1);
  assert.equal(toolEntries[0].signalCount, 2);
});

test("command fallback to tool when command text is missing", async () => {
  const result = await runTokenBlame(["--input", fixture("dashboard-command-tabs.json"), "--json"]);
  const report = JSON.parse(result.stdout);

  const commandTabs = Array.isArray(report.summary.commandTabs) ? report.summary.commandTabs : [];
  const bashTab = commandTabs.find((tab) => tab.key === "bash");
  assert.equal(Boolean(bashTab), true);
  assert.equal(bashTab.displayLabel, "Bash");
  assert.equal(bashTab.sessionCount >= 1, true);
});

test("unknown/zero-value sessions are filtered from dashboard default command sections", async () => {
  const result = await runTokenBlame(["--input", fixture("dashboard-command-tabs.json"), "--format", "dashboard"]);

  assert.match(result.stdout, /command tabs/i);
  assert.equal(/^### Read$/m.test(result.stdout), false);
});

test("dashboard-json keeps compact JSON and includes command tabs", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--format", "dashboard-json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(typeof report.summary.totalEstimatedCost, "number");
  assert.equal(Array.isArray(report.summary.commandTabs), true);
  assert.equal(Array.isArray(report.sessions), true);
});

test("filters reduce the session set by project", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--project", "repo-alpha", "--json"]);
  const report = JSON.parse(result.stdout);

  assert.equal(report.summary.totalSessions, 1);
  assert.equal(Array.isArray(report.sessions), true);
  assert.equal(report.sessions.length, 1);
  assert.equal(report.sessions[0].projectPath, "repo-alpha");
});

test("--format jsonl is accepted as json output", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--format", "jsonl"]);

  const report = JSON.parse(result.stdout);
  assert.equal(report.command, "token-blame");
  assert.equal(Array.isArray(report.sessions), true);
});

test("supports table format output", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--format", "table"]);

  assert.match(result.stdout, /Session ID\tProject\tModels/);
});

test("supports markdown format output", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--format", "md"]);

  assert.match(result.stdout, /## Summary/);
  assert.match(result.stdout, /Top Sessions/);
});

test("supports csv output", async () => {
  const result = await runTokenBlame(["--input", fixture("session.json"), "--format", "csv"]);

  const lines = result.stdout.trim().split(/\n/);
  assert.equal(lines[0].startsWith("sessionId,projectPath,models"), true);
  assert.equal(lines.length > 1, true);
});
