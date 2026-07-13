#!/usr/bin/env node
import { createRequire } from "node:module";
import { runContextAuditCommand } from "./commands/context-audit.js";
import { runChangeContractCommand } from "./commands/change-contract.js";
import { runTokenBlameCommand } from "./commands/token-blame.js";

const require = createRequire(import.meta.url);
const packageJson = require("../package.json");
const EXIT_SUCCESS = 0;
const EXIT_FINDINGS = 1;
const EXIT_ERROR = 2;

async function main(argv) {
  try {
    const parsed = parseArgs(argv);

    if (parsed.help) {
      process.stdout.write(parsed.help);
      return;
    }

    if (parsed.version) {
      process.stdout.write(`${packageJson.version || "0.0.0"}\n`);
      return;
    }

    if (parsed.command === "audit" || parsed.command === "context-audit") {
      const result = await runContextAuditCommand(parsed.options);
      process.stdout.write(result.output);
      process.exitCode = EXIT_SUCCESS;
      return;
    }

    if (parsed.command === "token-blame") {
      const result = await runTokenBlameCommand(parsed.options);
      process.stdout.write(result.output);
      process.exitCode = result.exitCode === 0 ? EXIT_SUCCESS : EXIT_FINDINGS;
      return;
    }

    if (parsed.command === "change-contract") {
      const result = await runChangeContractCommand(parsed.options);
      process.stdout.write(result.output);
      process.exitCode = result.exitCode === 0 ? EXIT_SUCCESS : EXIT_FINDINGS;
      return;
    }

    throw new Error(`Unknown command: ${parsed.command}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = EXIT_ERROR;
  }
}

function parseArgs(argv) {
  const [commandOrHelp, ...rest] = argv;

  if (commandOrHelp === "--version" || commandOrHelp === "-v") {
    return { command: "version", version: true };
  }

  if (commandOrHelp === "--help" || commandOrHelp === "-h") {
    return { command: "help", help: formatGeneralHelp() };
  }

  const command = commandOrHelp && !commandOrHelp.startsWith("-") ? commandOrHelp : "audit";
  const args = commandOrHelp && !commandOrHelp.startsWith("-") ? rest : argv;

  if (command === "audit") {
    return parseContextAuditArgs(args, "audit");
  }
  if (command === "context-audit") {
    return parseContextAuditArgs(args, "context-audit");
  }
  if (command === "token-blame") {
    return parseTokenBlameArgs(args);
  }
  if (command === "change-contract") {
    return parseChangeContractArgs(args);
  }

  throw new Error(`Unknown command: ${command}`);
}

function parseContextAuditArgs(args, alias) {
  const options = {
    alias,
    json: false,
    format: undefined,
    pathArg: undefined,
    outputDir: undefined,
    config: undefined,
    includeHome: true,
    quiet: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const eq = parseEquals(arg);
    if (eq) {
      index = applyContextAuditOption(options, eq.name, eq.value, args, index, true);
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      return { command: "help", help: formatContextAuditHelp(alias) };
    }
    index = applyContextAuditOption(options, arg, undefined, args, index, false);
  }

  return { command: alias, options };
}

function applyContextAuditOption(options, name, value, args, index, fromEquals) {
  if (name === "--json") {
    options.json = true;
    options.format = "json";
    return index;
  }
  if (name === "--format") {
    options.format = normalizeContextFormat(value ?? requireValue(args, index, name));
    return fromEquals ? index : index + 1;
  }
  if (name === "--path") {
    options.pathArg = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--output-dir") {
    options.outputDir = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--config") {
    options.config = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--include-home") {
    options.includeHome = true;
    return index;
  }
  if (name === "--no-home") {
    options.includeHome = false;
    return index;
  }
  if (name === "--quiet") {
    options.quiet = true;
    return index;
  }
  throw new Error(`Unknown option: ${name}`);
}

function parseTokenBlameArgs(args) {
  const options = {
    input: undefined,
    json: false,
    format: undefined,
    verbose: false,
    noCost: false,
    project: undefined,
    model: undefined,
    since: undefined,
    until: undefined,
    minScore: undefined,
    topN: undefined,
    quiet: false,
    vendorSnapshot: undefined,
    outputDir: undefined,
    config: undefined
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const eq = parseEquals(arg);
    if (eq) {
      index = applyTokenBlameOption(options, eq.name, eq.value, args, index, true);
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      return { command: "help", help: formatTokenBlameHelp() };
    }
    index = applyTokenBlameOption(options, arg, undefined, args, index, false);
  }

  if (!options.input) {
    throw new Error("--input is required for token-blame");
  }

  options.format = normalizeFormat(options.format);
  return { command: "token-blame", options };
}

function applyTokenBlameOption(options, name, value, args, index, fromEquals) {
  if (name === "--json") {
    options.json = true;
    options.format = "json";
    return index;
  }
  if (name === "--verbose" || name === "--json-full") {
    options.verbose = true;
    return index;
  }
  if (name === "--no-cost") {
    options.noCost = true;
    return index;
  }
  if (name === "--quiet" || name === "--no-warnings") {
    options.quiet = true;
    return index;
  }
  if (name === "--format") {
    options.format = normalizeFormat(value ?? requireValue(args, index, name));
    return fromEquals ? index : index + 1;
  }
  if (name === "--input" || name === "--source-dir" || name === "--config-dir") {
    options.input = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--vendor-snapshot") {
    options.vendorSnapshot = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--output-dir") {
    options.outputDir = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--config") {
    options.config = value ?? requireValue(args, index, name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--project") {
    options.project = appendFilterValue(options.project, value ?? requireValue(args, index, name));
    return fromEquals ? index : index + 1;
  }
  if (name === "--model") {
    options.model = appendFilterValue(options.model, value ?? requireValue(args, index, name));
    return fromEquals ? index : index + 1;
  }
  if (name === "--since") {
    options.since = parseTimeArgument(value ?? requireValue(args, index, name), name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--until") {
    options.until = parseTimeArgument(value ?? requireValue(args, index, name), name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--min-score") {
    options.minScore = parseNumericLimit(value ?? requireValue(args, index, name), name, 0, 100);
    return fromEquals ? index : index + 1;
  }
  if (name === "--top-n") {
    options.topN = parseTopN(value ?? requireValue(args, index, name));
    return fromEquals ? index : index + 1;
  }
  throw new Error(`Unknown option: ${name}`);
}

function parseChangeContractArgs(args) {
  const options = {
    format: "md",
    githubMode: "off"
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const eq = parseEquals(arg);
    if (eq) {
      index = applyChangeContractOption(options, eq.name, eq.value, args, index, true);
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      return { command: "help", help: formatChangeContractHelp() };
    }
    index = applyChangeContractOption(options, arg, undefined, args, index, false);
  }

  options.format = normalizeContextFormat(options.format);
  return { command: "change-contract", options };
}

function applyChangeContractOption(options, name, value, args, index, fromEquals) {
  const next = () => value ?? requireValue(args, index, name);
  if (name === "--format") {
    options.format = normalizeContextFormat(next());
    return fromEquals ? index : index + 1;
  }
  if (name === "--json") {
    options.format = "json";
    return index;
  }
  if (name === "--base") {
    options.base = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--intent") {
    options.intent = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--usage-input") {
    options.usageInput = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--source-dir") {
    options.sourceDir = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--session-id") {
    options.sessionId = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--since") {
    options.since = parseTimeArgument(next(), name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--until") {
    options.until = parseTimeArgument(next(), name);
    return fromEquals ? index : index + 1;
  }
  if (name === "--test-command") {
    options.testCommand = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--test-status") {
    options.testStatus = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--test-result-file") {
    options.testResultFile = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--security-evidence") {
    options.securityEvidence = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--ci-evidence") {
    options.ciEvidence = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--review-evidence") {
    options.reviewEvidence = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--output-dir") {
    options.outputDir = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--config") {
    options.config = next();
    return fromEquals ? index : index + 1;
  }
  if (name === "--github") {
    options.githubMode = normalizeGithubMode(next());
    return fromEquals ? index : index + 1;
  }
  if (name.startsWith("--github=")) {
    options.githubMode = normalizeGithubMode(name.slice("--github=".length));
    return index;
  }
  throw new Error(`Unknown option: ${name}`);
}

function parseEquals(arg) {
  if (!arg.includes("=")) {
    return undefined;
  }
  const [rawName, value] = arg.split("=", 2);
  return {
    name: rawName.toLowerCase(),
    value
  };
}

function requireValue(args, index, flag) {
  const next = args[index + 1];
  if (!next || next.startsWith("--")) {
    throw new Error(`${flag} requires a value`);
  }
  return next;
}

function appendFilterValue(current, value) {
  if (!value) {
    return current;
  }
  const existing = Array.isArray(current) ? [...current] : current ? [current] : [];
  const parts = String(value).split(",").map((part) => part.trim()).filter(Boolean);
  for (const part of parts) {
    if (part && !existing.includes(part)) {
      existing.push(part);
    }
  }
  return existing;
}

function parseTopN(value) {
  const asNumber = Number(value);
  if (!Number.isFinite(asNumber)) {
    throw new Error("--top-n must be a finite number");
  }
  if (asNumber <= 0) {
    throw new Error("--top-n must be greater than 0");
  }
  return Math.floor(asNumber);
}

function parseNumericLimit(value, flag, min, max) {
  const asNumber = Number(value);
  if (!Number.isFinite(asNumber)) {
    throw new Error(`${flag} must be a number`);
  }
  if (asNumber < min || asNumber > max) {
    throw new Error(`${flag} must be between ${min} and ${max}`);
  }
  return asNumber;
}

function parseTimeArgument(value, label) {
  const asNumber = Number(value);
  if (Number.isFinite(asNumber)) {
    return asNumber;
  }
  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) {
    return parsed;
  }
  throw new Error(`${label} requires epoch milliseconds or ISO-8601 timestamp`);
}

function normalizeFormat(value) {
  if (!value) {
    return undefined;
  }
  const normalized = String(value).toLowerCase();
  if (normalized === "jsonl") {
    return "json";
  }
  if (["dashboard", "dashboard-json", "text", "table", "json", "md", "markdown", "csv"].includes(normalized)) {
    return normalized;
  }
  throw new Error(`Unsupported --format value: ${value}`);
}

function normalizeContextFormat(value) {
  const normalized = String(value || "md").toLowerCase();
  if (normalized === "json" || normalized === "md" || normalized === "markdown") {
    return normalized === "markdown" ? "md" : normalized;
  }
  throw new Error(`Unsupported --format value: ${value}`);
}

function normalizeGithubMode(value) {
  const normalized = String(value || "off").toLowerCase();
  if (normalized === "off" || normalized === "read" || normalized === "write") {
    return normalized;
  }
  throw new Error(`Unsupported --github value: ${value}`);
}

function formatGeneralHelp(errorMessage) {
  const intro = [
    "Agent Cost Lab",
    errorMessage ? `\n${errorMessage}` : "",
    "",
    "Usage:",
    "  agent-cost-lab <command> [options]",
    "",
    "Commands:",
    "  token-blame",
    "  context-audit",
    "  audit",
    "  change-contract",
    "",
    "Flags:",
    "  --help, -h     Show command help",
    "  --version, -v  Print CLI version"
  ];
  return `${intro.filter(Boolean).join("\n").trimEnd()}\n`;
}

function formatContextAuditHelp(alias = "context-audit") {
  return [
    `agent-cost-lab ${alias}`,
    "",
    "Usage:",
    `  npx agent-cost-lab ${alias} [--path <repo>] [--format md|json] [--output-dir <dir>] [--config <path>] [--include-home|--no-home] [--quiet]`,
    "",
    "Options:",
    "  --path <path>       Repo path to audit",
    "  --json              Emit JSON output",
    "  --format md|json    Emit markdown or JSON",
    "  --output-dir <dir>  Write a local md/json artifact",
    "  --config <path>     Optional agent-cost-lab config",
    "  --include-home      Include readable user-level agent settings",
    "  --no-home           Skip user-level agent settings",
    "  --quiet             Keep warnings out of non-critical prose"
  ].join("\n") + "\n";
}

function formatTokenBlameHelp() {
  return [
    "agent-cost-lab token-blame",
    "",
    "Usage:",
    "  npx agent-cost-lab token-blame --input <path> [options]",
    "",
    "Options:",
    "  --input <path>                              Usage file path (required)",
    "  --source-dir <path>                         Alias for --input when pointing at transcript dirs",
    "  --vendor-snapshot <path>                    Local vendor usage snapshot for reconciliation notes",
    "  --output-dir <dir>                          Write a local md/json artifact",
    "  --json, --format json                       Emit compact JSON output",
    "  --format dashboard|text|table|md|csv|json   Output format",
    "  --project <name>                            Filter sessions by project",
    "  --model <name>                              Filter sessions by model",
    "  --since <timestamp>                         Filter sessions from time onward",
    "  --until <timestamp>                         Filter sessions until time",
    "  --min-score <0-100>                         Hide drivers below this score",
    "  --top-n <n>                                 Limit ranked list output sizes",
    "  --verbose, --json-full                      Include verbose session payloads in JSON",
    "  --quiet, --no-warnings                      Suppress warnings in output",
    "  --no-cost                                   Skip estimated cost projections",
    "",
    "Exit codes:",
    "  0: success (no findings)",
    "  1: findings detected",
    "  2: parse/error"
  ].join("\n") + "\n";
}

function formatChangeContractHelp() {
  return [
    "agent-cost-lab change-contract",
    "",
    "Usage:",
    "  npx agent-cost-lab change-contract [--base <ref>] [--intent <text>] [--usage-input <path>] [--test-command <cmd>] [--test-status passed|failed|unknown] [--format md|json]",
    "",
    "Options:",
    "  --base <ref>                  Base ref for local git diff",
    "  --intent <text>               Human intent summary",
    "  --usage-input <path>          Local usage log file or directory",
    "  --source-dir <path>           Alias for local usage transcript directory",
    "  --session-id <id>             Link one parsed session",
    "  --since/--until <time>        Filter usage sessions by time",
    "  --test-command <cmd>          Command claimed to have run (not proof by itself)",
    "  --test-status <status>        passed, failed, or unknown",
    "  --test-result-file <path>     Local test output file",
    "  --security-evidence <path>    Local security evidence file",
    "  --ci-evidence <path>          Local CI evidence file",
    "  --review-evidence <path>      Local review evidence file",
    "  --output-dir <dir>            Artifact output directory",
    "  --config <path>               Optional config path",
    "  --github=off|read|write       Default off; read/write are MVP stubs",
    "  --format md|json              Output format"
  ].join("\n") + "\n";
}

main(process.argv.slice(2));
