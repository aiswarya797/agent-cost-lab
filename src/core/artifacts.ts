import { constants as fsConstants } from "node:fs";
import { access, lstat, mkdir, open, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";

export function safeArtifactName(input, options = {}) {
  const date = options.date instanceof Date ? options.date : new Date();
  const timestamp = date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const original = String(input || "artifact");
  const hash = crypto.createHash("sha256").update(original).digest("hex").slice(0, 8);
  const slug = original
    .toLowerCase()
    .replace(/[\\/]+/g, "-")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80)
    .replace(/^[.-]+|[.-]+$/g, "") || "artifact";
  return `${slug}-${hash}-${timestamp}`;
}

export async function planArtifact({ outputDir, inputName, format, cwd = process.cwd() }) {
  const resolvedDir = path.resolve(cwd, outputDir);
  await rejectSymlinkPath(resolvedDir, { cwd });
  const extension = normalizeArtifactFormat(format) === "md" ? "md" : "json";
  const basename = `${safeArtifactName(inputName)}.${extension}`;
  const finalPath = path.join(resolvedDir, basename);
  assertInside(resolvedDir, finalPath);
  return {
    outputDir: resolvedDir,
    path: finalPath,
    format: extension
  };
}

export async function writePlannedArtifact(plan, contents, options = {}) {
  await mkdir(plan.outputDir, { recursive: true, mode: 0o700 });
  await rejectSymlinkPath(plan.outputDir, { cwd: options.cwd || process.cwd() });
  await assertRealContainment(plan.outputDir, plan.path);
  await assertNotExists(plan.path);
  const tempPath = path.join(plan.outputDir, `.tmp-${path.basename(plan.path)}-${process.pid}-${crypto.randomBytes(4).toString("hex")}`);
  assertInside(plan.outputDir, tempPath);

  const handle = await open(tempPath, fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_WRONLY, 0o600);
  try {
    await handle.writeFile(contents);
  } finally {
    await handle.close();
  }

  try {
    await rename(tempPath, plan.path);
  } catch (error) {
    await rm(tempPath, { force: true });
    throw error;
  }

  const warnings = await artifactWarnings(plan.outputDir, options.cwd || process.cwd());
  return {
    path: plan.path,
    format: plan.format,
    warnings
  };
}

export async function writeArtifact({ outputDir, inputName, format, contents, cwd }) {
  const plan = await planArtifact({ outputDir, inputName, format, cwd });
  return writePlannedArtifact(plan, contents, { cwd });
}

export async function artifactWarnings(outputDir, cwd = process.cwd()) {
  const warnings = [];
  const gitRoot = await findGitRoot(cwd);
  if (!gitRoot) {
    return warnings;
  }
  const relative = path.relative(gitRoot, outputDir).replace(/\\/g, "/");
  if (!relative || relative.startsWith("..")) {
    return warnings;
  }
  if (!(await isIgnoredByGitignore(gitRoot, relative))) {
    warnings.push(`artifact.gitignore:${relative || "."}`);
  }
  return warnings;
}

export function normalizeArtifactFormat(format) {
  const normalized = String(format || "json").toLowerCase();
  return normalized === "md" || normalized === "markdown" ? "md" : "json";
}

function assertInside(root, child) {
  const relative = path.relative(root, child);
  if (relative === "" || relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
    throw new Error(`Artifact path escapes output directory: ${child}`);
  }
}

async function assertNotExists(filePath) {
  try {
    await access(filePath);
    throw new Error(`Artifact already exists: ${filePath}`);
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") {
      return;
    }
    throw error;
  }
}

async function rejectSymlinkPath(targetPath, options = {}) {
  const resolvedTarget = path.resolve(targetPath);
  const start = chooseSymlinkCheckStart(resolvedTarget, options.cwd || process.cwd());
  if (start === path.parse(resolvedTarget).root) {
    await rejectSymlinkTail(resolvedTarget, targetPath);
    return;
  }
  const relativeParts = path.relative(start, resolvedTarget).split(path.sep).filter(Boolean);
  let current = start;
  await rejectIfSymlink(current, targetPath);
  for (const part of relativeParts) {
    current = path.join(current, part);
    const exists = await rejectIfSymlink(current, targetPath);
    if (!exists) {
      return;
    }
  }
}

async function rejectSymlinkTail(resolvedTarget, requestedPath) {
  let current = resolvedTarget;
  while (true) {
    const exists = await rejectIfSymlink(current, requestedPath);
    if (exists) {
      return;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return;
    }
    current = parent;
  }
}

function chooseSymlinkCheckStart(resolvedTarget, cwd) {
  const resolvedCwd = path.resolve(cwd || process.cwd());
  const relative = path.relative(resolvedCwd, resolvedTarget);
  if (relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative))) {
    return resolvedCwd;
  }
  return path.parse(resolvedTarget).root;
}

async function rejectIfSymlink(componentPath, requestedPath) {
  try {
    const info = await lstat(componentPath);
    if (info.isSymbolicLink()) {
      throw new Error(`Artifact output path contains a symlink component: ${requestedPath}`);
    }
    return true;
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

async function assertRealContainment(outputDir, filePath) {
  const realOutputDir = await realpath(outputDir);
  const resolvedFilePath = path.resolve(filePath);
  assertInside(realOutputDir, path.join(realOutputDir, path.basename(resolvedFilePath)));
  if (path.dirname(resolvedFilePath) !== path.resolve(outputDir)) {
    throw new Error(`Artifact path escapes output directory: ${filePath}`);
  }
}

async function findGitRoot(cwd) {
  let current = path.resolve(cwd);
  while (true) {
    if (await exists(path.join(current, ".git"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

async function isIgnoredByGitignore(gitRoot, relativePath) {
  const gitignorePath = path.join(gitRoot, ".gitignore");
  if (!(await exists(gitignorePath))) {
    return false;
  }
  const text = await readFile(gitignorePath, "utf8");
  const normalized = relativePath.replace(/\\/g, "/");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("!")) {
      continue;
    }
    const pattern = line.replace(/^\//, "").replace(/\/$/, "");
    if (!pattern) {
      continue;
    }
    if (normalized === pattern || normalized.startsWith(`${pattern}/`) || normalized.includes(`/${pattern}/`)) {
      return true;
    }
    if (pattern.endsWith("/**") && normalized.startsWith(pattern.slice(0, -3))) {
      return true;
    }
  }
  return false;
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
