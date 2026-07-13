import { execFile } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import { promisify } from "node:util";
import path from "node:path";

const execFileAsync = promisify(execFile);

export async function collectGitState(options = {}) {
  const cwd = path.resolve(options.cwd || process.cwd());
  const branch = await gitText(["branch", "--show-current"], cwd).then((value) => value.trim() || "detached").catch(() => "unknown");
  const baseRef = options.base || await defaultBaseRef(cwd);
  const committed = baseRef ? await collectDiffSet(cwd, [`${baseRef}...HEAD`]).catch(() => []) : [];
  const unstaged = await collectDiffSet(cwd, []).catch(() => []);
  const staged = await collectDiffSet(cwd, ["--cached"]).catch(() => []);
  const statusEntries = await statusFiles(cwd);
  const untracked = await collectUntrackedFiles(cwd);
  const changedFiles = mergeEntries([...committed, ...staged, ...unstaged, ...statusEntries, ...untracked]);
  const loc = changedFiles.reduce((total, file) => total + (file.additions || 0) + (file.deletions || 0), 0);

  return {
    branch,
    baseRef: baseRef || "unknown",
    changedFiles,
    totals: {
      filesChanged: changedFiles.length,
      changedLoc: loc,
      additions: changedFiles.reduce((sum, file) => sum + (file.additions || 0), 0),
      deletions: changedFiles.reduce((sum, file) => sum + (file.deletions || 0), 0)
    },
    riskFlags: riskFlags(changedFiles)
  };
}

async function defaultBaseRef(cwd) {
  const candidates = ["origin/main", "origin/master", "main", "master"];
  for (const candidate of candidates) {
    const ok = await gitText(["rev-parse", "--verify", candidate], cwd).then(() => true).catch(() => false);
    if (ok) {
      return candidate;
    }
  }
  return undefined;
}

async function collectDiffSet(cwd, diffArgs) {
  const numstat = parseNumstat(await gitText(["diff", ...diffArgs, "--numstat"], cwd).catch(() => ""));
  const statuses = parseNameStatus(await gitText(["diff", ...diffArgs, "--name-status"], cwd).catch(() => ""));
  return mergeEntries([...numstat, ...statuses]);
}

function parseNumstat(output) {
  const entries = [];
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) {
      continue;
    }
    const parts = line.split(/\t/);
    if (parts.length >= 3 && (/^\d+$|^-$/).test(parts[0]) && (/^\d+$|^-$/).test(parts[1])) {
      entries.push({
        path: parts[2],
        additions: parts[0] === "-" ? 0 : Number(parts[0]),
        deletions: parts[1] === "-" ? 0 : Number(parts[1]),
        status: "modified",
        riskFlags: pathRiskFlags(parts[2])
      });
    }
  }
  return entries;
}

function parseNameStatus(output) {
  const entries = [];
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) {
      continue;
    }
    const parts = line.split(/\t/);
    if (parts.length >= 2) {
      const filePath = parts[parts.length - 1];
      entries.push({
        path: filePath,
        additions: 0,
        deletions: 0,
        status: normalizeStatus(parts[0]),
        riskFlags: pathRiskFlags(filePath)
      });
    }
  }
  return entries;
}

async function statusFiles(cwd) {
  const output = await gitText(["status", "--porcelain"], cwd).catch(() => "");
  return output.split(/\r?\n/).filter(Boolean).flatMap((line) => {
    const status = line.slice(0, 2).trim() || "M";
    if (status === "??") {
      return [];
    }
    const filePath = line.slice(3).replace(/^"|"$/g, "");
    return [{
      path: filePath,
      additions: 0,
      deletions: 0,
      status: normalizeStatus(status),
      riskFlags: pathRiskFlags(filePath)
    }];
  });
}

async function collectUntrackedFiles(cwd) {
  const output = await gitText(["ls-files", "--others", "--exclude-standard", "-z"], cwd).catch(() => "");
  const files = output.split("\0").filter(Boolean);
  const entries = [];
  for (const filePath of files) {
    const lineInfo = await countTextFileLines(path.join(cwd, filePath));
    entries.push({
      path: filePath,
      additions: lineInfo.lines,
      deletions: 0,
      status: "added",
      binary: lineInfo.binary,
      riskFlags: pathRiskFlags(filePath)
    });
  }
  return entries;
}

async function countTextFileLines(filePath) {
  try {
    const info = await stat(filePath);
    if (!info.isFile() || info.size > 1024 * 1024) {
      return { lines: 0, binary: !info.isFile() || info.size > 1024 * 1024 };
    }
    const buffer = await readFile(filePath);
    if (buffer.includes(0)) {
      return { lines: 0, binary: true };
    }
    const text = buffer.toString("utf8");
    if (!text) {
      return { lines: 0, binary: false };
    }
    const newlineCount = (text.match(/\n/g) || []).length;
    return {
      lines: newlineCount + (text.endsWith("\n") ? 0 : 1),
      binary: false
    };
  } catch {
    return { lines: 0, binary: false };
  }
}

function mergeEntries(entries) {
  const byPath = new Map();
  for (const entry of entries) {
    if (!entry.path) {
      continue;
    }
    const current = byPath.get(entry.path) || {
      path: entry.path,
      status: entry.status,
      additions: 0,
      deletions: 0,
      binary: false,
      riskFlags: []
    };
    current.additions += entry.additions || 0;
    current.deletions += entry.deletions || 0;
    current.status = pickStatus(current.status, entry.status);
    current.binary = Boolean(current.binary || entry.binary);
    current.riskFlags = [...new Set([...(current.riskFlags || []), ...(entry.riskFlags || [])])].sort();
    byPath.set(entry.path, current);
  }
  return [...byPath.values()].sort((left, right) => left.path.localeCompare(right.path));
}

function riskFlags(files) {
  const flags = new Set();
  for (const file of files) {
    for (const flag of file.riskFlags || []) {
      flags.add(flag);
    }
  }
  return [...flags].sort();
}

export function pathRiskFlags(filePath) {
  const lower = String(filePath || "").toLowerCase();
  const flags = [];
  if (lower.includes(".github/") || lower.includes("workflow")) flags.push("ci_or_deploy");
  if (lower.includes("auth") || lower.includes("login") || lower.includes("oauth")) flags.push("auth");
  if (lower.includes("secret") || lower.includes(".env") || lower.includes("credential")) flags.push("secrets");
  if (lower.includes("package.json") || lower.includes("package-lock") || lower.includes("pnpm-lock") || lower.includes("yarn.lock")) flags.push("dependency");
  if (lower.includes("mcp") || lower.includes(".claude") || lower.includes(".cursor")) flags.push("agent_tooling");
  if (lower.includes("deploy") || lower.includes("terraform") || lower.includes("infra")) flags.push("infrastructure");
  return [...new Set(flags)].sort();
}

function normalizeStatus(status) {
  if (!status) return "modified";
  if (status.includes("A") || status === "??") return "added";
  if (status.includes("D")) return "deleted";
  if (status.includes("R")) return "renamed";
  return "modified";
}

function pickStatus(left, right) {
  const rank = { deleted: 4, renamed: 3, added: 2, modified: 1 };
  return (rank[right] || 0) > (rank[left] || 0) ? right : left;
}

async function gitText(args, cwd) {
  const result = await execFileAsync("git", args, {
    cwd,
    maxBuffer: 1024 * 1024
  });
  return result.stdout;
}
