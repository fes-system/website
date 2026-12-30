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
  Experimental: "Only in the optional Experimental cores catalog for that board. These early builds may not work. Turn on Experimental cores under Settings › Updates to try them.",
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
  if (row?.experimental) return { status: "Experimental", row };
  return null;
}

function sentence(value) {
  const text = String(value || "").trim();
  return text && !/[.!?]$/.test(text) ? text + "." : text;
}

function preferred(row) {
  return row.stable || row.nightly || row.experimental || row;
}

function typeFor(row) {
  if (row.coreClass === "arcade") return "arcade";
  if (row.coreClass === "console" || row.coreClass === "handheld") return "console";
  return "home computer";
}

function orderedRows(site, coreId) {
  const rows = coreRows(site, coreId);
  const rank = (row) => row.stable ? 0 : row.nightly ? 1 : 2;
  return [...rows].sort((a, b) => rank(a) - rank(b) ||
    BOARDS.findIndex((board) => board.id === a.board) - BOARDS.findIndex((board) => board.id === b.board));
}

function generatedModel(site, coreId) {
  const row = orderedRows(site, coreId)[0] || {};
  const entry = preferred(row);
  return {
    core: coreId,
    name: entry.label || row.label || coreId,
    detail: generatedDetail(entry, row),
  };
}

function generatedDetail(entry, row) {
  const description = entry.description || "";
  // Catalog descriptions sometimes include internal build details.
  if (/\b(development only|bring-up|fes_[a-z0-9_]+|quartus)\b/i.test(description)) {
    const facts = (entry.presentation?.facts || [])
      .filter((fact) => ["Memory", "Processor", "Sound", "Drives", "Chips"].includes(fact.label))
      .map((fact) => fact.label + ": " + sentence(fact.value));
    return facts.join(" ") || sentence(entry.presentation?.media || row.label || "");
  }
  return sentence(description);
}

function generatedSystem(site, rows, slug) {
  const row = rows[0];
  const entry = preferred(row);
  const cores = [...new Set(rows.map((item) => item.coreId))];
  const name = entry.label || row.label || row.coreId;
  const description = generatedDetail(entry, row);
  const media = entry.media || row.media || {};
  const requirements = description.split(/(?<=[.!?])\s+/).filter((part) =>
    /\b(requires?|needs?|supply|your own)\b/i.test(part));
  const files = [];
  if (media.firmware_file) files.push("System file: " + sentence(media.firmware_file));
  files.push(...requirements);
  const extensions = media.extensions || [];
  const mediaText = entry.presentation?.media || (extensions.length ? extensions.join(", ") : "");
  return {
    slug,
    name,
    type: typeFor(row),
    summary: description,
    cores,
    origin: originFor(cores),
    intro: description,
    sources: [],
    models: cores.map((coreId) => generatedModel(site, coreId)),
    supply: files.join(" ") || "Check this system in the FES catalog for the files it needs.",
    media: mediaText || (media.requires_media ? "Game or program files." : "No separate media listed."),
    problems: [],
    hardware: [],
    familyId: row.familyId || "",
    familyLabel: row.presentation?.family_label || "",
    generated: true,
  };
}

export function buildSystems(site = loadSite(), editorial = loadEditorial()) {
  const systems = editorial.systems.map((system) => ({
    ...system,
    cores: [...system.cores],
    models: [...(system.models || [])],
  }));
  const known = new Set(systems.flatMap((system) => system.cores));
  const unknown = [...new Set(site.cores
    .filter((row) => row.coreClass !== "utility" && !known.has(row.coreId))
    .map((row) => row.coreId))];
  const groups = new Map();

  for (const coreId of unknown) {
    const row = orderedRows(site, coreId)[0];
    const candidates = row.familyId ? systems.filter((system) =>
      system.cores.some((id) => coreRows(site, id).some((item) => item.familyId === row.familyId)) &&
      system.type === (system.type === "PC" && row.coreClass === "computer" ? "PC" : typeFor(row))
    ) : [];
    // A new model joins an existing machine family only when the match is unambiguous.
    if (candidates.length === 1 && row.coreClass !== "arcade") {
      candidates[0].cores.push(coreId);
      candidates[0].models.push(generatedModel(site, coreId));
      continue;
    }
    const groupKey = row.familyId && row.coreClass !== "arcade"
      ? typeFor(row) + "::" + row.familyId + "::" + (isMisterCore(coreId) ? "mister" : "fes")
      : coreId;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(row);
  }

  for (const system of systems) {
    for (const coreId of system.cores) {
      if (!system.models.some((model) => model.core === coreId) && coreRows(site, coreId).length) {
        system.models.push(generatedModel(site, coreId));
      }
    }
  }

  const used = new Set(["recent", ...systems.map((system) => system.slug)]);
  const extras = [];
  for (const rows of groups.values()) {
    const baseSlug = rows[0].coreId.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    let slug = baseSlug;
    for (let suffix = 2; used.has(slug); suffix++) slug = baseSlug + "-" + suffix;
    used.add(slug);
    extras.push(generatedSystem(site, rows, slug));
  }
  return [...systems, ...extras].map((system) => decorate(site, system))
    .filter((system) => system.boards.length > 0);
}

function combinedModelNotes(site, system) {
  const groups = new Map();
  for (const coreId of system.cores) {
    for (const row of coreRows(site, coreId)) {
      let previous = null;
      for (const [channel, label] of [["stable", "Stable"], ["nightly", "Nightly"], ["experimental", "Experimental"]]) {
        const entry = row[channel];
        if (!entry) continue;
        const fact = (entry.presentation?.facts || []).find((item) => item.label === "Models");
        if (!fact?.value || fact.value === previous) continue;
        previous = fact.value;
        const name = entry.label || coreId;
        const models = fact.value.replace(/,\s*set for each game\.?$/, "");
        const note = /set for each game/.test(fact.value)
          ? name + " lets you choose the model for each game: " + sentence(models)
          : name + " includes these models: " + sentence(models);
        const key = label + "::" + note;
        if (!groups.has(key)) groups.set(key, { label, note, boards: [] });
        const board = boardLabel(row.board);
        if (!groups.get(key).boards.includes(board)) groups.get(key).boards.push(board);
      }
    }
  }
  return [...groups.values()].map(({ label, note, boards }) =>
    label + " (" + boards.join(" and ") + "): " + note);
}

function decorate(site, system) {
  const boards = [];
  for (const model of system.models) {
    for (const board of BOARDS) {
      const found = statusFor(site, system, model.core, board.id);
      if (!found) continue;
      const row = found.row;
      const entry = preferred(row);
      boards.push({
        core: model.core,
        model: model.name,
        board: board.id,
        boardLabel: board.label,
        status: found.status,
        standing: found.status === "Experimental" ? "experimental" : entry.standing || null,
        version: entry.version || null,
        releaseScope: entry.releaseScope || null,
      });
    }
  }
  const available = new Set(boards.map((item) => item.core));
  const cores = system.cores.filter((coreId) => available.has(coreId));
  const models = system.models.filter((model) => available.has(model.core));
  const tested = site.tested.filter((entry) => boards.some((item) =>
    item.core === entry.core_id && item.board === entry.board));
  const statuses = [...new Set(boards.map((item) => item.status))];
  const boardIds = [...new Set(boards.map((item) => item.board))];
  const active = { ...system, cores, models };
  const family = catalogFamily(site, active);
  const maker = cores.map((id) => coreRows(site, id).find((row) => row.presentation?.maker)?.presentation.maker)
    .find(Boolean) || "";
  const notes = [...(system.boardNotes || []), ...combinedModelNotes(site, active)];
  if (boards.length && boards.every((item) => item.releaseScope === "held-back")) {
    notes.push("In the catalog on your FES, look under Show all cores to find this system.");
  } else if (boards.some((item) => item.releaseScope === "held-back")) {
    const hidden = [...new Set(boards.filter((item) => item.releaseScope === "held-back")
      .map((item) => item.model + " on " + item.boardLabel))];
    notes.push("Look under Show all cores in the catalog on your FES for: " + hidden.join(", ") + ".");
  }
  return {
    ...active,
    ...family,
    maker,
    editorialFamilyId: system.familyId || "",
    boards,
    boardNotes: notes,
    tested,
    statuses,
    boardIds,
    origin: originFor(cores),
    misterOnly: misterOnly(cores),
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
  const groups = [];
  for (const group of TYPE_GROUPS) {
    const typeSystems = systems.filter((system) => system.type === group.type);
    if (!typeSystems.length) continue;
    const blocks = new Map();
    const typeLines = (editorial.lines || []).filter((item) => item.type === group.type);
    for (const line of typeLines) {
      blocks.set(line.id, { id: line.id, name: line.name, anchor: "line-" + line.id, systems: [] });
    }
    for (const system of typeSystems) {
      const line = lineFor(system, editorial) || {
        id: "other-" + group.type.replaceAll(" ", "-"),
        name: "Other",
      };
      if (!blocks.has(line.id)) {
        blocks.set(line.id, { id: line.id, name: line.name, anchor: "line-" + line.id, systems: [] });
      }
      blocks.get(line.id).systems.push(system);
    }
    for (const line of typeLines) {
      const rank = (system) => {
        const index = line.families.indexOf(system.familyId);
        return index < 0 ? line.families.length : index;
      };
      blocks.get(line.id).systems.sort((a, b) => rank(a) - rank(b));
    }
    const other = "other-" + group.type.replaceAll(" ", "-");
    const lineBlocks = [...blocks.values()].filter((block) => block.systems.length);
    lineBlocks.sort((a, b) => Number(a.id === other) - Number(b.id === other));
    groups.push({ ...group, anchor: "type-" + group.type.replaceAll(" ", "-"), lines: lineBlocks });
  }
  return groups;
}

export function familySiblings(system, systems = buildSystems(), editorial = loadEditorial()) {
  const line = lineFor(system, editorial);
  if (!line) return [];
  return systems.filter((item) => item.slug !== system.slug && lineFor(item, editorial)?.id === line.id);
}

export function lineFor(system, editorial = loadEditorial()) {
  const lines = editorial.lines || [];
  const exact = lines.find((line) => line.type === system.type && line.families.includes(system.familyId));
  if (exact) return exact;
  if (system.editorialFamilyId) {
    const original = lines.find((line) => line.type === system.type && line.families.includes(system.editorialFamilyId));
    if (original) return original;
  }
  if (system.type === "arcade") {
    const arcade = lines.find((line) => line.type === "arcade" && line.id === "arcade");
    if (arcade) return arcade;
  }
  if (system.maker) {
    const maker = lines.find((line) => line.type === system.type && line.name.toLowerCase() === system.maker.toLowerCase());
    if (maker) return maker;
    const id = system.maker.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
      id: "maker-" + system.type.replaceAll(" ", "-") + "-" + id,
      name: system.maker,
      type: system.type,
      families: [system.familyId],
    };
  }
  return null;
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
    if (row.experimental && !row.stable && !row.nightly) {
      changes.push({ name, mister, text: "is available as an early build in the optional Experimental cores catalog for " + board + "." });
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
  const experimental = site.catalogs.experimental;
  const experimentalNote = experimental
    ? " Experimental catalog date " + experimental.publishedAt.slice(0, 10) + " (" +
      (experimental.origin === "live" ? "live catalog" : "saved catalog copy") + ")."
    : "";
  return "Stable catalog date " + stableDate + " (" + stableHow + "). Nightly catalog date " +
    nightlyDate + " (" + nightlyHow + ")." + experimentalNote;
}
