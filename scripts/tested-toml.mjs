/** Minimal parser and validator for fes/tested.toml.
 * The format is a small TOML subset: a header table and [[tested]] entries.
 */

export const KINDS = ["game", "app", "demo", "os"];
export const BOARDS = ["de25-nano", "de10-nano"];
export const RESULTS = ["starts", "playable", "has-problems", "does-not-work"];

const HEADER_KEYS = new Set(["version", "seed", "source", "cores"]);
const ENTRY_KEYS = new Set([
  "title",
  "kind",
  "core_id",
  "model",
  "board",
  "release",
  "result",
  "tested",
  "known_issues",
  "date",
  "core_version",
  "commit",
  "package",
  "evidence",
]);

export function parseTestedToml(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = {};
  const entries = [];
  let current = header;
  let inEntry = false;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = stripComment(raw).trim();
    if (!line) continue;
    if (line === "[[tested]]") {
      current = {};
      entries.push(current);
      inEntry = true;
      continue;
    }
    if (line.startsWith("[")) {
      throw new Error(`line ${i + 1}: only [[tested]] tables are allowed`);
    }
    const eq = line.indexOf("=");
    if (eq < 1) throw new Error(`line ${i + 1}: expected key = value`);
    const key = line.slice(0, eq).trim();
    const valueText = line.slice(eq + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      throw new Error(`line ${i + 1}: bad key ${key}`);
    }
    if (Object.prototype.hasOwnProperty.call(current, key)) {
      throw new Error(`line ${i + 1}: duplicate key ${key}`);
    }
    const allowed = inEntry ? ENTRY_KEYS : HEADER_KEYS;
    if (!allowed.has(key)) {
      if (inEntry && key === "notes") {
        throw new Error(`line ${i + 1}: notes was renamed to known_issues`);
      }
      throw new Error(`line ${i + 1}: unknown key ${key}`);
    }
    current[key] = parseValue(valueText, i + 1);
  }

  return { header, entries };
}

export function validateTestedFile(parsed, { sourceId, allowedCores } = {}) {
  const errors = [];
  const { header, entries } = parsed;
  if (header.version !== 1) errors.push("version must be 1");
  if (header.seed !== undefined && typeof header.seed !== "boolean") {
    errors.push("seed must be true or false");
  }
  if (header.source !== undefined && typeof header.source !== "string") {
    errors.push("source must be a string");
  }
  if (sourceId && header.source && header.source !== sourceId) {
    errors.push(`source ${header.source} does not match ${sourceId}`);
  }
  let cores = null;
  if (header.cores !== undefined) {
    if (!Array.isArray(header.cores) || header.cores.some((c) => typeof c !== "string")) {
      errors.push("cores must be an array of core ids");
    } else {
      cores = header.cores;
    }
  }
  const seen = new Set();
  entries.forEach((entry, index) => {
    const where = `tested[${index}]`;
    for (const key of ["title", "kind", "core_id", "board", "result", "date", "evidence"]) {
      if (entry[key] === undefined || entry[key] === "") errors.push(`${where}: missing ${key}`);
    }
    if (entry.kind && !KINDS.includes(entry.kind)) errors.push(`${where}: kind must be one of ${KINDS.join(", ")}`);
    if (entry.board && !BOARDS.includes(entry.board)) errors.push(`${where}: board must be de25-nano or de10-nano`);
    if (entry.result && !RESULTS.includes(entry.result)) {
      errors.push(`${where}: result must be one of ${RESULTS.join(", ")}`);
    }
    if (entry.date && !/^\d{4}-\d{2}-\d{2}$/.test(String(entry.date))) {
      errors.push(`${where}: date must be YYYY-MM-DD`);
    }
    if (entry.evidence && !/^https:\/\//.test(String(entry.evidence))) {
      errors.push(`${where}: evidence must be an https URL`);
    }
    if (entry.known_issues !== undefined) {
      if (typeof entry.known_issues !== "string" || entry.known_issues.trim() === "") {
        errors.push(`${where}: known_issues must be a non-empty string when present`);
      }
    }
    if ((entry.result === "has-problems" || entry.result === "does-not-work") && !(typeof entry.known_issues === "string" && entry.known_issues.trim())) {
      errors.push(`${where}: ${entry.result} needs known_issues`);
    }
    if (entry.core_id && cores && !cores.includes(entry.core_id)) {
      errors.push(`${where}: core_id ${entry.core_id} is not in cores`);
    }
    if (entry.core_id && allowedCores && !allowedCores.includes(entry.core_id)) {
      errors.push(`${where}: core_id ${entry.core_id} is not served by this source`);
    }
    if (entry.commit && !/^[0-9a-f]{7,40}$/i.test(String(entry.commit))) {
      errors.push(`${where}: commit must be a hex git id`);
    }
    if (entry.package && !/^[0-9a-f]{8,64}$/i.test(String(entry.package))) {
      errors.push(`${where}: package must be 8 to 64 hex digits of the package id`);
    }
    for (const key of ["release", "tested"]) {
      if (entry[key] !== undefined && (typeof entry[key] !== "string" || entry[key].trim() === "")) {
        errors.push(`${where}: ${key} must be a non-empty string when present`);
      }
    }
    const stamp = `${entry.core_id}|${entry.board}|${entry.title}|${entry.release ?? ""}|${entry.date}|${entry.result}`;
    if (seen.has(stamp)) errors.push(`${where}: duplicate of an earlier entry`);
    seen.add(stamp);
  });
  return errors;
}

function stripComment(line) {
  let out = "";
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      out += ch;
      if (ch === "\\" && quote === '"') {
        out += line[i + 1] ?? "";
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === "#") break;
    out += ch;
  }
  return out;
}

function parseValue(text, line) {
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^-?\d+$/.test(text)) return Number(text);
  if (text.startsWith('"') || text.startsWith("'")) return parseString(text, line);
  if (text.startsWith("[")) return parseArray(text, line);
  throw new Error(`line ${line}: unsupported value ${text}`);
}

function parseString(text, line) {
  const quote = text[0];
  if (text.length < 2 || text[text.length - 1] !== quote) {
    throw new Error(`line ${line}: unterminated string`);
  }
  const inner = text.slice(1, -1);
  if (quote === "'") return inner;
  return inner.replace(/\\(["\\nrt])/g, (_, ch) => {
    if (ch === "n") return "\n";
    if (ch === "r") return "\r";
    if (ch === "t") return "\t";
    return ch;
  });
}

function parseArray(text, line) {
  if (!text.endsWith("]")) throw new Error(`line ${line}: unterminated array`);
  const inner = text.slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let buf = "";
  let quote = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      buf += ch;
      if (ch === "\\" && quote === '"') {
        buf += inner[i + 1] ?? "";
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === ",") {
      items.push(parseValue(buf.trim(), line));
      buf = "";
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) items.push(parseValue(buf.trim(), line));
  return items;
}
