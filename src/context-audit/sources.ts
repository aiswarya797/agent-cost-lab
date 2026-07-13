import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const CONTEXT_SOURCE_FILES = new Set(["AGENTS.md", "CLAUDE.md"]);
const EXCLUDED_DIRS = new Set([".git", "node_modules", "dist", "build", "coverage", ".cache", ".next", ".turbo"]);

export async function collectContextSources(options = {}) {
  const projectPath = path.resolve(options.projectPath || process.cwd());
  const includeHome = options.includeHome === true;
  const homeDir = options.homeDir;
  const sources = [];

  sources.push(...await collectInstructionFiles(projectPath));
  sources.push(...await collectDirectorySources(projectPath, ".cursor/rules", "cursor_rule"));
  sources.push(...await collectDirectorySources(projectPath, ".continue", "continue_config"));
  sources.push(...await collectKnownConfigSources(projectPath));
  const packageSource = await collectPackageScripts(projectPath);
  if (packageSource) {
    sources.push(packageSource);
  }

  if (includeHome && homeDir) {
    sources.push(...await collectKnownConfigSources(homeDir, "home_config"));
  }

  return stableSources(sources);
}

export function estimateTokensFromText(text) {
  return Math.ceil(Buffer.byteLength(String(text || ""), "utf8") / 4);
}

async function collectInstructionFiles(projectPath) {
  const results = [];
  await walk(projectPath, async (filePath, dirent) => {
    if (!dirent.isFile() || !CONTEXT_SOURCE_FILES.has(dirent.name)) {
      return;
    }
    const text = await readFile(filePath, "utf8");
    const info = await stat(filePath);
    results.push(makeSource(projectPath, filePath, "instruction_file", text, info.size, true));
  });
  return results;
}

async function collectDirectorySources(projectPath, relativeDir, sourceType) {
  const root = path.join(projectPath, relativeDir);
  if (!(await exists(root))) {
    return [];
  }
  const results = [];
  await walk(root, async (filePath, dirent) => {
    if (!dirent.isFile()) {
      return;
    }
    const text = await readFile(filePath, "utf8").catch(() => "");
    const info = await stat(filePath);
    results.push(makeSource(projectPath, filePath, sourceType, text, info.size, true));
  });
  return results;
}

async function collectKnownConfigSources(projectPath, sourceType = "agent_config") {
  const candidates = [
    ".mcp.json",
    ".claude/settings.json",
    ".cursor/mcp.json",
    ".continue/config.json",
    ".continue/config.yaml"
  ];
  const results = [];
  for (const candidate of candidates) {
    const filePath = path.join(projectPath, candidate);
    if (!(await exists(filePath))) {
      continue;
    }
    const text = await readFile(filePath, "utf8").catch(() => "");
    const info = await stat(filePath);
    results.push(makeSource(projectPath, filePath, sourceType, text, info.size, true));
  }
  return results;
}

async function collectPackageScripts(projectPath) {
  const packagePath = path.join(projectPath, "package.json");
  if (!(await exists(packagePath))) {
    return undefined;
  }
  try {
    const raw = await readFile(packagePath, "utf8");
    const parsed = JSON.parse(raw);
    const scripts = parsed && typeof parsed === "object" && parsed.scripts && typeof parsed.scripts === "object"
      ? JSON.stringify(parsed.scripts)
      : "";
    if (!scripts) {
      return undefined;
    }
    return makeSource(projectPath, packagePath, "package_scripts", scripts, Buffer.byteLength(scripts, "utf8"), true);
  } catch {
    return undefined;
  }
}

function makeSource(projectPath, filePath, sourceType, text, bytes, includedByDefault) {
  const relative = path.relative(projectPath, filePath) || ".";
  const lower = String(text || "").toLowerCase();
  const recommendations = [];
  if (bytes > 24 * 1024) {
    recommendations.push("Split large startup context into task-specific references.");
  }
  if (lower.includes("todo") || lower.includes("wip") || lower.includes("last updated")) {
    recommendations.push("Move volatile status notes out of default startup context.");
  }
  return {
    path: relative.replace(/\\/g, "/"),
    sourceType,
    bytes,
    estimatedTokens: estimateTokensFromText(text),
    includedByDefault,
    stalenessSignals: detectStaleness(text),
    recommendations,
    contentPersisted: false
  };
}

function detectStaleness(text) {
  const signals = [];
  if (/\b\d{4}-\d{2}-\d{2}\b/.test(text)) {
    signals.push("date-like content");
  }
  if (/\b(todo|wip|status)\b/i.test(text)) {
    signals.push("status-like content");
  }
  return signals;
}

async function walk(root, visit) {
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory() && EXCLUDED_DIRS.has(entry.name)) {
      continue;
    }
    const child = path.join(root, entry.name);
    if (entry.isDirectory()) {
      await walk(child, visit);
      continue;
    }
    await visit(child, entry);
  }
}

function stableSources(sources) {
  const byKey = new Map();
  for (const source of sources) {
    byKey.set(`${source.sourceType}:${source.path}`, source);
  }
  return [...byKey.values()].sort((left, right) => left.path.localeCompare(right.path) || left.sourceType.localeCompare(right.sourceType));
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
