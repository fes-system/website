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

export function kindLabel(kind) {
  if (kind === "os") return "OS";
  return kind.charAt(0).toUpperCase() + kind.slice(1);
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
      origin: row.origin === "mister-port" ? "MiSTer-compatible core" : "Dedicated FES core",
      intro: "This system is in the catalog. A longer description has not been written yet.",
      sources: [],
      models: [{ core: row.coreId, name: row.label || row.coreId, detail: row.description || "" }],
      supply: "Check the catalog entry for the files this system needs.",
      media: row.presentation?.media || "See the catalog.",
      problems: [],
      hardware: [],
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
  return { ...system, boards, tested, statuses, boardIds };
}

export function recentChanges(site = loadSite()) {
  const changes = [];
  for (const row of site.cores) {
    if (row.coreClass === "utility") continue;
    const name = row.label || row.coreId;
    const board = boardLabel(row.board);
    if (row.nightly && !row.stable) {
      changes.push(`${name} is in the nightly catalog for ${board}. It is not in the stable catalog.`);
    }
    if (row.stable && !row.nightly) {
      changes.push(`${name} is in the stable catalog for ${board}. The latest nightly catalog does not list it for that board. The system page still shows Stable, because that status comes from the stable catalog.`);
    }
    if (row.stable && row.nightly && row.stable.version !== row.nightly.version) {
      changes.push(`${name} on ${board} has a different build in the nightly catalog than in the stable catalog.`);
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
