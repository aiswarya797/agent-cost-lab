const REDACTED = "[REDACTED]";
const REDACTED_PROMPT = "[REDACTED_RAW_PROMPT]";
const REDACTED_OUTPUT = "[REDACTED_TOOL_OUTPUT]";

const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
  /\b(?:sk|sk-ant|sk-proj|xox[baprs])-[-A-Za-z0-9_]{12,}\b/g,
  /\b[A-Za-z0-9_]*api[_-]?key[A-Za-z0-9_]*\s*[:=]\s*["']?[^"'\s,}]{8,}/gi,
  /\b[A-Za-z0-9_]*(?:token|secret|password|credential)[A-Za-z0-9_]*\s*[:=]\s*["']?[^"'\s,}]{8,}/gi,
  /\bAuthorization\s*:\s*[^\n\r]+/gi,
  /\bCookie\s*:\s*[^\n\r]+/gi,
  /\b[A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY)[A-Z0-9_]*=[^\s]+/g,
  /\b[a-z]+:\/\/[^:\s/]+:[^@\s/]+@[^\s]+/gi
];

const PROMPT_KEYS = new Set(["prompt", "userprompt", "rawprompt", "inputprompt", "systemprompt"]);
const OUTPUT_KEYS = new Set(["tooloutput", "toolresult", "fulloutput", "stdout", "stderr", "rawoutput"]);

export function redactText(value) {
  if (typeof value !== "string") {
    return value;
  }
  let text = value;
  for (const pattern of SECRET_PATTERNS) {
    text = text.replace(pattern, REDACTED);
  }
  return text;
}

export function redactObject(value, options = {}) {
  return redactValue(value, {
    seen: new WeakSet(),
    preserveContent: Boolean(options.preserveContent)
  });
}

export function summarizeRedaction() {
  return {
    redactionApplied: true,
    rawPromptsPersisted: false,
    fullToolOutputsPersisted: false
  };
}

function redactValue(value, state, keyName = "") {
  if (typeof value === "string") {
    const normalizedKey = normalizeKey(keyName);
    if (PROMPT_KEYS.has(normalizedKey)) {
      return REDACTED_PROMPT;
    }
    if (OUTPUT_KEYS.has(normalizedKey)) {
      return REDACTED_OUTPUT;
    }
    return redactText(value);
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  if (state.seen.has(value)) {
    return "[Circular]";
  }
  state.seen.add(value);

  if (Array.isArray(value)) {
    const result = value.map((item) => redactValue(item, state, keyName));
    state.seen.delete(value);
    return result;
  }

  const result = {};
  for (const [key, item] of Object.entries(value)) {
    const normalizedKey = normalizeKey(key);
    if (PROMPT_KEYS.has(normalizedKey)) {
      result[key] = REDACTED_PROMPT;
      continue;
    }
    if (OUTPUT_KEYS.has(normalizedKey)) {
      result[key] = REDACTED_OUTPUT;
      continue;
    }
    result[key] = redactValue(item, state, key);
  }
  state.seen.delete(value);
  return result;
}

function normalizeKey(key) {
  return String(key || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
