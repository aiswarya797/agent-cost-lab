import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, mkdir, mkdtemp, readFile, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { safeArtifactName, writeArtifact } from "../dist/core/artifacts.js";
import { loadConfig } from "../dist/core/config.js";
import { estimateTokenCost } from "../dist/core/pricing.js";
import { redactObject } from "../dist/core/redaction.js";

const execFileAsync = promisify(execFile);
const tmpPrefix = path.join(os.tmpdir(), "acl-mvp-");

async function runCli(args, options = {}) {
  const allowed = options.allowedExitCodes || [0, 1];
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [path.resolve("dist/cli.js"), ...args], {
      cwd: options.cwd || process.cwd(),
      env: options.env || process.env,
      maxBuffer: 2 * 1024 * 1024
    }, (error, stdout, stderr) => {
      const code = error?.code || 0;
      if (!allowed.includes(code)) {
        if (error) {
          error.stdout = stdout;
          error.stderr = stderr;
          reject(error);
          return;
        }
        reject(new Error(`Unexpected exit code ${code}`));
        return;
      }
      resolve({ stdout, stderr, code });
    });
  });
}

async function writeFixture(root, files) {
  for (const [relativePath, content] of Object.entries(files)) {
    const absolute = path.join(root, relativePath);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, content);
  }
}

test("core config, pricing, redaction, and artifact helpers work together", async () => {
  const root = await mkdtemp(tmpPrefix);
  await writeFixture(root, {
    "agent-cost-lab.config.json": JSON.stringify({
      github: { mode: "off" },
      policy: { security_evidence_required: "block" },
      pricing: {
        models: {
          "provider/custom-model": {
            inputPerMillion: 2,
            outputPerMillion: 8,
            cacheReadPerMillion: 0.2,
            effectiveDate: "2026-07-10",
            source: "test override"
          }
        }
      }
    })
  });

  const { config } = await loadConfig({ cwd: root });
  assert.equal(config.policy.security_evidence_required, "block");
  const cost = estimateTokenCost({ model: "provider/custom-model", inputTokens: 1_000_000, outputTokens: 1_000_000 }, config);
  assert.equal(cost.estimatedCost, 10);

  const redacted = redactObject({ prompt: "raw prompt", nested: { apiKey: "sk-testSECRET1234567890" } });
  assert.equal(redacted.prompt, "[REDACTED_RAW_PROMPT]");
  assert.equal(JSON.stringify(redacted).includes("sk-testSECRET"), false);

  const artifact = await writeArtifact({
    outputDir: path.join(root, "out"),
    inputName: "../Unsafe Name",
    format: "json",
    contents: "{}",
    cwd: root
  });
  assert.equal(artifact.path.startsWith(path.join(root, "out")), true);
  assert.match(path.basename(artifact.path), /^[A-Za-z0-9._-]+\.json$/);
  assert.equal((await stat(artifact.path)).isFile(), true);
  assert.match(safeArtifactName("../Unsafe Name"), /^unsafe-name-/);
});

test("artifact writer rejects symlink ancestors before creating targets", async () => {
  const root = await mkdtemp(tmpPrefix);
  const target = path.join(root, "target");
  const link = path.join(root, "link");
  await mkdir(target, { recursive: true });
  await symlink(target, link);

  await assert.rejects(() => writeArtifact({
    outputDir: path.join(link, "out"),
    inputName: "symlink-check",
    format: "json",
    contents: "{}",
    cwd: root
  }), /symlink component/);
  await assert.rejects(() => stat(path.join(target, "out")));
});

test("context-audit emits context sources and config-only Bill of Tools warnings without leaking credentials", async () => {
  const root = await mkdtemp(tmpPrefix);
  await writeFixture(root, {
    "package.json": JSON.stringify({ name: "mcp-fixture", scripts: { test: "npm test" } }),
    "AGENTS.md": "Use npm test for full verification.\n",
    ".mcp.json": JSON.stringify({
      mcpServers: {
        deployer: {
          command: "deploy-server",
          apiKey: "should-not-leak"
        }
      }
    })
  });

  const result = await runCli(["context-audit", "--path", root, "--format", "json", "--no-home"]);
  const report = JSON.parse(result.stdout);
  assert.equal(report.command, "context-audit");
  assert.ok(report.contextSources.some((source) => source.path === "AGENTS.md"));
  assert.equal(report.toolInventory[0].visibility, "config_only");
  assert.ok(report.warnings.some((warning) => warning.includes("schemaUnavailable:deployer")));
  assert.equal(result.stdout.includes("should-not-leak"), false);
});

test("token-blame reconciles local vendor snapshots and redacts prompt bodies and secrets", async () => {
  const root = await mkdtemp(tmpPrefix);
  const usagePath = path.join(root, "usage.jsonl");
  const snapshotPath = path.join(root, "vendor.json");
  await writeFile(usagePath, JSON.stringify({
    session: "privacy-session",
    projectPath: "privacy-project",
    model: "gpt-4o-mini",
    prompt: "please explain secret launch plan sk-testSECRET1234567890",
    inputTokens: 50,
    outputTokens: 20,
    timestamp: "2026-02-02T09:00:00.000Z"
  }));
  await writeFile(snapshotPath, JSON.stringify({
    provider: "test-vendor",
    usageWindow: { start: "1999-01-01T00:00:00.000Z", end: "1999-01-02T00:00:00.000Z" },
    reportedTokens: 999
  }));

  const result = await runCli(["token-blame", "--input", usagePath, "--vendor-snapshot", snapshotPath, "--json", "--json-full"]);
  const report = JSON.parse(result.stdout);
  assert.ok(report.vendorReconciliation.warnings.includes("vendorSnapshot.windowMismatch"));
  assert.equal(result.stdout.includes("sk-testSECRET"), false);
  assert.equal(result.stdout.includes("secret launch plan"), false);
});

test("token-blame never promotes prompt-like text into command signatures", async () => {
  const root = await mkdtemp(tmpPrefix);
  const usagePath = path.join(root, "usage.jsonl");
  await writeFile(usagePath, [
    JSON.stringify({
      session: "prompt-session",
      projectPath: "privacy-project",
      model: "gpt-4o-mini",
      prompt: "please find the confidential roadmap before launch",
      inputTokens: 50,
      outputTokens: 20,
      timestamp: "2026-02-02T09:00:00.000Z"
    }),
    JSON.stringify({
      session: "command-session",
      projectPath: "privacy-project",
      model: "gpt-4o-mini",
      command: "npm test",
      inputTokens: 40,
      outputTokens: 10,
      timestamp: "2026-02-02T09:01:00.000Z"
    })
  ].join("\n"));

  const result = await runCli(["token-blame", "--input", usagePath, "--json", "--json-full"]);
  const report = JSON.parse(result.stdout);
  assert.equal(result.stdout.includes("please find the confidential roadmap"), false);
  const promptSession = report.sessions.find((session) => session.sessionId === "prompt-session");
  const commandSession = report.sessions.find((session) => session.sessionId === "command-session");
  assert.equal(promptSession.events[0].signature, null);
  assert.equal(promptSession.events[0].commandLike, false);
  assert.equal(commandSession.events[0].signature, "npm test");
  assert.ok(report.summary.commandTabs.some((tab) => tab.key === "npm"));
});

test("change-contract warns on missing logs and test-command without passing evidence, and does not invoke gh by default", async () => {
  const root = await mkdtemp(tmpPrefix);
  const bin = path.join(root, "bin");
  const marker = path.join(root, "gh-was-called");
  await mkdir(bin, { recursive: true });
  const fakeGh = path.join(bin, "gh");
  await writeFile(fakeGh, `#!/bin/sh\ntouch "${marker}"\n`);
  await chmod(fakeGh, 0o755);

  const result = await runCli([
    "change-contract",
    "--format", "json",
    "--intent", "local dogfood",
    "--test-command", "npm test",
    "--output-dir", path.join(root, "contracts"),
    "--github=off"
  ], {
    env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` }
  });
  const report = JSON.parse(result.stdout);
  assert.equal(report.linkedSessions.length, 0);
  assert.equal(report.readiness.status, "warn");
  assert.ok(report.warnings.includes("changeContract.missingUsageLogs"));
  assert.ok(report.policyResults.some((policy) => policy.id === "tests_required" && policy.status === "warn"));
  assert.ok(report.policyResults.every((policy) => policy.configuredBy === "default"));
  assert.equal(report.privacy.ghInvoked, false);
  await assert.rejects(() => stat(marker));
});

test("change-contract links explicit sessions even when projectPath differs from cwd", async () => {
  const root = await mkdtemp(tmpPrefix);
  const usagePath = path.join(root, "usage.jsonl");
  await writeFile(usagePath, JSON.stringify({
    session: "external-project-session",
    projectPath: "/tmp/some-other-project",
    model: "gpt-4o-mini",
    inputTokens: 1000,
    outputTokens: 500,
    timestamp: "2026-02-02T09:00:00.000Z"
  }));

  const result = await runCli([
    "change-contract",
    "--format", "json",
    "--intent", "session linking regression",
    "--usage-input", usagePath,
    "--session-id", "external-project-session",
    "--output-dir", path.join(root, "contracts")
  ]);
  const report = JSON.parse(result.stdout);
  assert.equal(report.linkedSessions.length, 1);
  assert.equal(report.linkedSessions[0].sessionId, "external-project-session");
  assert.ok(report.costSummary.totalEstimatedCost > 0);
  assert.ok(report.warnings.includes("changeContract.sessionProjectMismatch:external-project-session"));
});

test("change-contract expands untracked directories into file paths and LOC", async () => {
  const root = await mkdtemp(tmpPrefix);
  await execFileAsync("git", ["init", "-b", "main"], { cwd: root });
  await execFileAsync("git", ["config", "user.email", "test@example.com"], { cwd: root });
  await execFileAsync("git", ["config", "user.name", "Test User"], { cwd: root });
  await writeFixture(root, {
    "package.json": JSON.stringify({ name: "untracked-fixture" }),
    ".gitignore": ".agent-cost-lab/\n"
  });
  await execFileAsync("git", ["add", "."], { cwd: root });
  await execFileAsync("git", ["commit", "-m", "initial"], { cwd: root });
  await writeFixture(root, {
    "src/change-contract/foo.ts": "export const value = 1;\nexport const next = 2;\n",
    ".github/workflows/deploy.yml": "name: deploy\non: push\n"
  });

  const result = await runCli([
    "change-contract",
    "--format", "json",
    "--intent", "untracked accounting",
    "--output-dir", "contracts"
  ], { cwd: root });
  const report = JSON.parse(result.stdout);
  const sourceFile = report.changedFiles.find((file) => file.path === "src/change-contract/foo.ts");
  const workflowFile = report.changedFiles.find((file) => file.path === ".github/workflows/deploy.yml");
  assert.ok(sourceFile);
  assert.ok(workflowFile);
  assert.equal(sourceFile.additions, 2);
  assert.equal(workflowFile.additions, 2);
  assert.ok(workflowFile.riskFlags.includes("ci_or_deploy"));
  assert.ok(workflowFile.riskFlags.includes("infrastructure"));
  assert.equal(report.changedFiles.some((file) => file.path === "src/change-contract/"), false);
});

test("change-contract budget policy warns or blocks on unknown model pricing", async () => {
  const root = await mkdtemp(tmpPrefix);
  const usagePath = path.join(root, "usage.jsonl");
  await writeFile(usagePath, JSON.stringify({
    session: "future-model-session",
    projectPath: process.cwd(),
    model: "future-expensive-model",
    inputTokens: 1000,
    outputTokens: 500,
    timestamp: "2026-02-02T09:00:00.000Z"
  }));

  const warnResult = await runCli([
    "change-contract",
    "--format", "json",
    "--intent", "unknown pricing warn",
    "--usage-input", usagePath,
    "--session-id", "future-model-session",
    "--output-dir", path.join(root, "warn-contracts")
  ]);
  const warnReport = JSON.parse(warnResult.stdout);
  assert.equal(warnReport.costSummary.sourceConfidence, "low");
  assert.ok(warnReport.policyResults.some((policy) => policy.id === "budget_session_usd" && policy.status === "warn" && policy.configuredBy === "default"));

  const configPath = path.join(root, "agent-cost-lab.config.json");
  await writeFile(configPath, JSON.stringify({
    policy: {
      budget_session_usd: "block"
    }
  }));
  const blockResult = await runCli([
    "change-contract",
    "--format", "json",
    "--intent", "unknown pricing block",
    "--usage-input", usagePath,
    "--session-id", "future-model-session",
    "--config", configPath,
    "--output-dir", path.join(root, "block-contracts")
  ], { allowedExitCodes: [1] });
  const blockReport = JSON.parse(blockResult.stdout);
  const budgetPolicy = blockReport.policyResults.find((policy) => policy.id === "budget_session_usd");
  assert.equal(blockReport.readiness.status, "block");
  assert.equal(blockResult.code, 1);
  assert.equal(budgetPolicy.status, "block");
  assert.equal(budgetPolicy.configuredBy, "config");
});

test("change-contract blocks sensitive workflow changes when configured and writes local artifacts", async () => {
  const root = await mkdtemp(tmpPrefix);
  await execFileAsync("git", ["init", "-b", "main"], { cwd: root });
  await execFileAsync("git", ["config", "user.email", "test@example.com"], { cwd: root });
  await execFileAsync("git", ["config", "user.name", "Test User"], { cwd: root });
  await writeFixture(root, {
    "package.json": JSON.stringify({ name: "contract-fixture", scripts: { test: "node --test" } }),
    ".gitignore": "",
    ".github/workflows/deploy.yml": "name: deploy\n"
  });
  await execFileAsync("git", ["add", "."], { cwd: root });
  await execFileAsync("git", ["commit", "-m", "initial"], { cwd: root });
  await writeFile(path.join(root, ".github/workflows/deploy.yml"), "name: deploy\non: push\n");
  await writeFile(path.join(root, "agent-cost-lab.config.json"), JSON.stringify({
    policy: {
      security_evidence_required: "block",
      tests_required: "warn"
    }
  }));

  const result = await runCli([
    "change-contract",
    "--format", "json",
    "--intent", "agent-assisted deploy workflow update",
    "--config", path.join(root, "agent-cost-lab.config.json"),
    "--output-dir", "contracts"
  ], {
    cwd: root,
    allowedExitCodes: [1]
  });
  const report = JSON.parse(result.stdout);
  assert.equal(report.readiness.status, "block");
  assert.ok(report.policyResults.some((policy) => policy.id === "security_evidence_required" && policy.status === "block"));
  assert.ok(report.policyResults.some((policy) => policy.id === "security_evidence_required" && policy.configuredBy === "config"));
  assert.ok(report.policyResults.some((policy) => policy.id === "large_change" && policy.configuredBy === "default"));
  assert.ok(report.changedFiles.some((file) => file.path === ".github/workflows/deploy.yml" && file.riskFlags.includes("ci_or_deploy")));
  assert.ok(report.artifacts.written[0].path.includes("contracts"));
  assert.ok(report.warnings.some((warning) => warning.startsWith("artifact.gitignore:contracts")));
  const artifactJson = JSON.parse(await readFile(report.artifacts.written[0].path, "utf8"));
  assert.equal(artifactJson.schemaVersion, "change-contract-v1");
});
