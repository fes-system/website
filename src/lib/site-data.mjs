import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(".");

export function loadSite() {
  return JSON.parse(readFileSync(path.join(root, "src/data/generated/site.json"), "utf8"));
}

export function loadEditorial() {
  return JSON.parse(readFileSync(path.join(root, "src/data/systems.json"), "utf8"));
}

export const BOARDS = [
  { id: "de25-nano", label: "DE25-Nano" },
  { id: "de10-nano", label: "DE10-Nano" },
];

export const STATUS_HELP = {
  Stable: "In the stable catalog for that board.",
  Nightly: "In the nightly catalog, and not in the stable catalog, for that board.",
  Experimental: "Seen running on real hardware, and in neither catalog for that board.",
};

export function boardLabel(board) {
  return board === "de25-nano" ? "DE25-Nano" : "DE10-Nano";
}

export function resultLabel(result) {
  if (result === "starts") return "Starts";
  if (result === "playable") return "Playable";
  if (result === "has-problems") return "Has problems";
  if (result === "does-not-work") return "Does not work";
  return result;
}

export const RESULT_HELP = [
  { result: "playable", text: "Someone or a test script played it, and it worked." },
  { result: "starts", text: "It started and ran. Nobody has recorded playing it yet." },
  { result: "has-problems", text: "It runs, with a fault you would notice." },
  { result: "does-not-work", text: "It does not run." },
];

/** Every tested title, grouped by system in the order of the systems page. */
export function testedBySystem(systems = buildSystems()) {
  return TYPE_GROUPS.flatMap((group) => systems.filter((system) => system.type === group.type))
    .filter((system) => system.tested.length > 0)
    .map((system) => ({
      system,
      entries: [...system.tested].sort((a, b) => a.title.localeCompare(b.title, "en") || a.board.localeCompare(b.board)),
    }));
}

export function kindLabel(kind) {
  if (kind === "os") return "OS";
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

export function isMisterCore(coreId) {
  return String(coreId || "").startsWith("mister.");
}

export function originFor(cores) {
  const ids = cores || [];
  const mister = ids.some(isMisterCore);
  const own = ids.some((coreId) => !isMisterCore(coreId));
  if (mister && own) return "Dedicated FES core and MiSTer-compatible core";
  if (mister) return "MiSTer-compatible core";
  return "Dedicated FES core";
}

export function misterOnly(cores) {
  const ids = cores || [];
  return ids.length > 0 && ids.every(isMisterCore);
}

function coreRows(site, coreId) {
  return site.cores.filter((row) => row.coreId === coreId);
}

export function statusFor(site, editorialSystem, coreId, board) {
  const row = coreRows(site, coreId).find((item) => item.board === board);
  if (row?.stable) return { status: "Stable", row };
  if (row?.nightly) return { status: "Nightly", row };
  const seen = (editorialSystem?.hardware || []).some((item) => item.core === coreId && item.board === board);
  if (seen) return { status: "Experimental", row: row || null };
  return null;
}

export function buildSystems(site = loadSite(), editorial = loadEditorial()) {
  const systems = editorial.systems.map((system) => decorate(site, system));
  const known = new Set(editorial.systems.flatMap((system) => system.cores));
  const extras = [];
  for (const row of site.cores) {
    if (row.coreClass === "utility" || known.has(row.coreId)) continue;
    if (extras.some((item) => item.cores.includes(row.coreId))) continue;
    extras.push(decorate(site, {
      slug: row.coreId.replaceAll(".", "-"),
      name: row.label || row.coreId,
      type: row.coreClass === "arcade" ? "arcade" : row.coreClass === "console" ? "console" : "home computer",
      summary: row.description || "Listed from the catalog.",
      cores: [row.coreId],
      origin: originFor([row.coreId]),
      intro: "This system is in the catalog. A longer description has not been written yet.",
      sources: [],
      models: [{ core: row.coreId, name: row.label || row.coreId, detail: row.description || "" }],
      supply: "Check the catalog entry for the files this system needs.",
      media: row.presentation?.media || "See the catalog.",
      problems: [],
      hardware: [],
      familyId: row.familyId || "",
      familyLabel: row.presentation?.family_label || "",
      generated: true,
    }));
  }
  return [...systems, ...extras].filter((system) => system.boards.length > 0);
}

function decorate(site, system) {
  const boards = [];
  for (const model of system.models) {
    for (const board of BOARDS) {
      const found = statusFor(site, system, model.core, board.id);
      if (!found) continue;
      const row = found.row || coreRows(site, model.core)[0] || {};
      boards.push({
        core: model.core,
        model: model.name,
        board: board.id,
        boardLabel: board.label,
        status: found.status,
        standing: found.row?.stable?.standing || found.row?.nightly?.standing || row.standing || null,
        version: found.row?.stable?.version || found.row?.nightly?.version || null,
      });
    }
  }
  const tested = site.tested.filter((entry) => system.cores.includes(entry.core_id));
  const statuses = [...new Set(boards.map((item) => item.status))];
  const boardIds = [...new Set(boards.map((item) => item.board))];
  const family = catalogFamily(site, system);
  return {
    ...system,
    ...family,
    boards,
    tested,
    statuses,
    boardIds,
    origin: originFor(system.cores),
    misterOnly: misterOnly(system.cores),
    knownIssues: knownIssuesFor(tested, system.problems),
  };
}

export function knownIssuesFor(tested, systemProblems = []) {
  const groups = [];
  const byText = new Map();
  for (const entry of tested) {
    const text = typeof entry.known_issues === "string" ? entry.known_issues.trim() : "";
    if (!text) continue;
    if (!byText.has(text)) {
      const group = { text, titles: [] };
      byText.set(text, group);
      groups.push(group);
    }
    const group = byText.get(text);
    if (!group.titles.includes(entry.title)) group.titles.push(entry.title);
  }
  const fromRecords = groups.map((group) => `${nameTitles(group.titles)}: ${group.text}`);
  const wholeSystem = (systemProblems || []).map((item) => String(item).trim()).filter(Boolean);
  return [...fromRecords, ...wholeSystem];
}

function nameTitles(titles) {
  if (titles.length <= 1) return titles[0] || "";
  if (titles.length === 2) return `${titles[0]} and ${titles[1]}`;
  return `${titles.slice(0, -1).join(", ")}, and ${titles[titles.length - 1]}`;
}

function catalogFamily(site, system) {
  for (const coreId of system.cores) {
    const row = coreRows(site, coreId).find((item) => item.familyId);
    if (!row) continue;
    return {
      familyId: row.familyId,
      familyLabel: row.presentation?.family_label || system.familyLabel || row.label || row.familyId,
    };
  }
  if (system.familyId) {
    return { familyId: system.familyId, familyLabel: system.familyLabel || system.name };
  }
  return { familyId: `other-${system.slug}`, familyLabel: "Other" };
}

export const TYPE_GROUPS = [
  { type: "home computer", label: "Home computers" },
  { type: "PC", label: "PCs" },
  { type: "console", label: "Consoles" },
  { type: "arcade", label: "Arcade" },
];

export function familyAnchor(familyId) {
  return `family-${String(familyId || "other").replaceAll(".", "-")}`;
}

export function modelStatusRows(system) {
  return system.models.map((model) => {
    const de25 = system.boards.find((item) => item.core === model.core && item.board === "de25-nano");
    const de10 = system.boards.find((item) => item.core === model.core && item.board === "de10-nano");
    return {
      name: model.name,
      core: model.core,
      mister: isMisterCore(model.core),
      de25: de25?.status || null,
      de10: de10?.status || null,
    };
  }).filter((row) => row.de25 || row.de10);
}

export function sharedModelStatus(rows) {
  if (!rows.length) return null;
  const first = rows[0];
  return rows.every((row) => row.de25 === first.de25 && row.de10 === first.de10) ? first : null;
}

export function buildBrowse(systems = buildSystems(), editorial = loadEditorial()) {
  const lines = editorial.lines || [];
  const groups = [];
  for (const group of TYPE_GROUPS) {
    const typeSystems = systems.filter((system) => system.type === group.type);
    if (!typeSystems.length) continue;
    const used = new Set();
    const lineBlocks = [];
    for (const line of lines.filter((item) => item.type === group.type)) {
      const members = [];
      for (const familyId of line.families) {
        for (const system of typeSystems.filter((item) => item.familyId === familyId)) {
          if (used.has(system.slug)) continue;
          used.add(system.slug);
          members.push(system);
        }
      }
      if (!members.length) continue;
      lineBlocks.push({
        id: line.id,
        name: line.name,
        anchor: `line-${line.id}`,
        systems: members,
      });
    }
    const leftover = typeSystems.filter((system) => !used.has(system.slug));
    if (leftover.length) {
      lineBlocks.push({
        id: `other-${group.type.replaceAll(" ", "-")}`,
        name: "Other",
        anchor: `line-other-${group.type.replaceAll(" ", "-")}`,
        systems: leftover,
      });
    }
    groups.push({ ...group, anchor: `type-${group.type.replaceAll(" ", "-")}`, lines: lineBlocks });
  }
  return groups;
}

export function familySiblings(system, systems = buildSystems(), editorial = loadEditorial()) {
  const line = lineFor(system, editorial);
  if (!line) return [];
  return systems.filter((item) => item.slug !== system.slug && line.families.includes(item.familyId) && item.type === system.type);
}

export function lineFor(system, editorial = loadEditorial()) {
  return (editorial.lines || []).find((line) => line.type === system.type && line.families.includes(system.familyId)) || null;
}

export function recentChanges(site = loadSite()) {
  const changes = [];
  for (const row of site.cores) {
    if (row.coreClass === "utility") continue;
    const name = row.label || row.coreId;
    const board = boardLabel(row.board);
    const mister = isMisterCore(row.coreId);
    if (row.nightly && !row.stable) {
      changes.push({ name, mister, text: `is in the nightly catalog for ${board}. It is not in the stable catalog.` });
    }
    if (row.stable && !row.nightly) {
      changes.push({ name, mister, text: `is in the stable catalog for ${board}. The latest nightly catalog does not list it for that board. The system page still shows Stable, because that status comes from the stable catalog.` });
    }
    if (row.stable && row.nightly && row.stable.version !== row.nightly.version) {
      changes.push({ name, mister, text: `on ${board} has a different build in the nightly catalog than in the stable catalog.` });
    }
  }
  return changes;
}

export function catalogNote(site = loadSite()) {
  const stable = site.catalogs.stable;
  const nightly = site.catalogs.nightly;
  const stableDate = stable.publishedAt.slice(0, 10);
  const nightlyDate = nightly.publishedAt.slice(0, 10);
  const stableHow = stable.origin === "live" ? "live catalog" : "saved catalog copy";
  const nightlyHow = nightly.origin === "live" ? "live catalog" : "saved catalog copy";
  return `Stable catalog date ${stableDate} (${stableHow}). Nightly catalog date ${nightlyDate} (${nightlyHow}).`;
}
