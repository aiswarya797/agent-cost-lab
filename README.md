# Agent Cost Lab

Agent Cost Lab is a local-first CLI for understanding AI coding-agent cost, startup context, tool/MCP surface area, and branch readiness before work reaches human review.

It has three MVP commands:

- `token-blame`: local spend-driver diagnostics over usage logs.
- `context-audit`: startup context and Bill of Tools inventory.
- `change-contract`: a local AI Change Contract for the current branch.

No command uploads source, logs, prompts, tool output, or artifacts. GitHub/network integrations are off by default and are MVP stubs.

## Install And Build

```sh
npm install
npm run build
npm test
```

The repo uses JS-compatible `.ts` files that `scripts/build.mjs` copies to `.js` in `dist/`; there is no TypeScript compiler step.

## token-blame

`token-blame` parses local JSON, JSONL, and transcript directories and ranks likely cost drivers.

```sh
npx agent-cost-lab token-blame --input <path> [options]
```

Common options:

- `--vendor-snapshot <path>`: reconcile against a local vendor-meter JSON/CSV export. This never calls vendor APIs.
- `--format dashboard|text|table|md|markdown|csv|json|dashboard-json`: stdout format.
- `--output-dir <dir>`: write a durable JSON/markdown artifact.
- `--project`, `--model`, `--since`, `--until`, `--min-score`, `--top-n`: filters.
- `--json-full`: include verbose parsed session payloads, still redacted.
- `--quiet`, `--no-cost`: suppress warnings or cost projections.

Exit codes: `0` for no findings, `1` when drivers are present, `2` for parse/runtime errors.

## context-audit

`context-audit` reports startup-context tax and local tool/MCP inventory.

```sh
npx agent-cost-lab context-audit [--path <repo>] [--format md|json] [--output-dir <dir>] [--config <path>] [--include-home|--no-home]
```

It discovers `AGENTS.md`, `CLAUDE.md`, nested instruction files, `.cursor/rules`, `.continue`, package scripts, known local agent configs, and MCP config shapes such as `mcpServers`, array `servers`, and object `servers`.

`audit` remains a compatibility alias:

```sh
npx agent-cost-lab audit --json
```

The alias emits the new report shape and a text deprecation note; warn findings still exit `0` for compatibility.

## change-contract

`change-contract` writes a local AI Change Contract for the current branch.

```sh
npx agent-cost-lab change-contract \
  --intent "explain the branch goal" \
  --usage-input usage.jsonl \
  --test-command "npm test" \
  --test-status passed \
  --format json
```

Evidence options:

- `--usage-input`, `--source-dir`, `--session-id`, `--since`, `--until`: link local usage sessions.
- `--test-command`: records the command, but is not proof by itself.
- `--test-status passed|failed|unknown` or `--test-result-file <path>`: provides test evidence.
- `--security-evidence`, `--ci-evidence`, `--review-evidence`: user-supplied local evidence files.
- `--github=off|read|write`: default `off`; `read/write` are not implemented in the MVP.

`change-contract` writes an artifact by default to `.agent-cost-lab/change-contract/`, or to `--output-dir`. Warn readiness exits `0`; configured blocker policies exit `1`; runtime errors exit `2`.

## Artifacts

Artifact writing is local-only. `token-blame` and `context-audit` write only when `--output-dir` is supplied. `change-contract` writes by default.

Artifact filenames are lowercased, sanitized, hash-suffixed, timestamped, and written atomically. The writer creates private local directories where supported, rejects symlink artifact destinations, and warns when an in-repo artifact directory is not gitignored.

Add this to `.gitignore` when using default contract artifacts:

```gitignore
.agent-cost-lab/
```

## Privacy

Before stdout or artifact rendering, reports pass through shared redaction. The MVP redacts raw prompts, full tool outputs, authorization headers, cookies, bearer tokens, private keys, API keys, inline credentials, and secret-like env values.

MCP credential values are not persisted; reports keep credential reference names such as `apiKey` or `TOKEN_ENV` only.

## Config

Optional config lives at `agent-cost-lab.config.json`.

```json
{
  "budgets": {
    "sessionUsd": 5,
    "mcpSchemaTokens": 12000,
    "changedFilesWarn": 20,
    "changedLocWarn": 800
  },
  "github": {
    "mode": "off"
  },
  "policy": {
    "tests_required": "warn",
    "security_evidence_required": "warn",
    "budget_session_usd": "warn",
    "mcp_schema_tokens": "warn",
    "large_change": "warn",
    "ai_disclosure_required": "off"
  },
  "pricing": {
    "currency": "USD",
    "models": {
      "provider/model-name": {
        "inputPerMillion": 3,
        "outputPerMillion": 15,
        "cacheReadPerMillion": 0.3,
        "cacheWritePerMillion": 3,
        "effectiveDate": "2026-07-10",
        "source": "manual override"
      }
    }
  },
  "testCommands": ["npm test"],
  "sensitivePaths": ["auth", "secrets", ".github", "mcp", "package.json", "package-lock.json"]
}
```

Policy values are `off`, `warn`, or `block`. Readiness collapses as:

- any blocker policy failing => `block`
- otherwise any warning or missing evidence => `warn`
- otherwise => `pass`
