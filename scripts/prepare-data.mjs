#!/usr/bin/env node
/**
 * Fetch catalogs and per-core tested.toml files, then write the joined
 * site data Astro reads. A missing or invalid remote file never fails the
 * build: the last committed snapshot is used, then the website seed.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseTestedToml, validateTestedFile } from "./tested-toml.mjs";

const root = path.resolve(".");
const offline = process.env.FES_OFFLINE === "1";
const catalogTimeoutMs = 15000;

const catalogs = {
  stable: process.env.FES_CATALOG_STABLE || "https://catalog.fes-system.org/v2/stable/index.json",
  nightly: process.env.FES_CATALOG_NIGHTLY || "https://catalog.fes-system.org/v2/nightly/index.json",
};

const report = {
  generatedAt: new Date().toISOString(),
  offline,
  catalogs: {},
  tested: [],
  missingEditorial: [],
};

async function main() {
  const sources = JSON.parse(await readFile(path.join(root, "src/data/tested-sources.json"), "utf8")).sources;
  const stable = await loadCatalog("stable");
  const nightly = await loadCatalog("nightly");
  const tested = [];

  for (const source of sources) {
    const loaded = await loadTested(source);
    report.tested.push({
      id: source.id,
      origin: loaded.origin,
      detail: loaded.detail,
      entries: loaded.entries.length,
    });
    for (const entry of loaded.entries) {
      tested.push({ ...entry, source: source.id, recordOrigin: loaded.origin });
    }
  }

  const site = {
    generatedAt: report.generatedAt,
    catalogs: {
      stable: summarizeCatalog(stable),
      nightly: summarizeCatalog(nightly),
    },
    cores: indexCores(stable.data, nightly.data),
    tested,
    report,
  };

  const editorial = JSON.parse(await readFile(path.join(root, "src/data/systems.json"), "utf8"));
  const known = new Set(editorial.systems.flatMap((system) => system.cores));
  for (const core of site.cores) {
    if (core.coreClass === "utility") continue;
    if (!known.has(core.coreId) && !report.missingEditorial.includes(core.coreId)) {
      report.missingEditorial.push(core.coreId);
    }
  }

  await mkdir(path.join(root, "src/data/generated"), { recursive: true });
  await writeFile(path.join(root, "src/data/generated/site.json"), JSON.stringify(site, null, 2));
  await writeFile(path.join(root, "src/data/generated/report.json"), JSON.stringify(report, null, 2));
  await writeSitemap(site);

  const problems = report.tested.filter((row) => row.origin !== "core-repo" && row.origin !== "seed");
  console.log(`Catalog stable: ${report.catalogs.stable.origin} (${report.catalogs.stable.publishedAt})`);
  console.log(`Catalog nightly: ${report.catalogs.nightly.origin} (${report.catalogs.nightly.publishedAt})`);
  for (const row of report.tested) {
    console.log(`tested ${row.id}: ${row.origin} (${row.entries} entries)${row.detail ? " — " + row.detail : ""}`);
  }
  if (problems.length) {
    console.log(`Tested-software fallbacks: ${problems.length}`);
  }
  if (report.missingEditorial.length) {
    console.log(`Catalog cores with no editorial entry: ${report.missingEditorial.join(", ")}`);
  }
}

async function loadCatalog(channel) {
  const snapshotPath = path.join(root, "src/data/snapshots", `${channel}.json`);
  const snapshot = JSON.parse(await readFile(snapshotPath, "utf8"));
  if (offline) {
    report.catalogs[channel] = {
      origin: "snapshot",
      publishedAt: snapshot.published_at,
      detail: "offline build",
    };
    return { data: snapshot, origin: "snapshot" };
  }
  try {
    const data = await fetchJson(catalogs[channel]);
    validateCatalog(data, channel);
    report.catalogs[channel] = {
      origin: "live",
      publishedAt: data.published_at,
      detail: "fetched",
    };
    return { data, origin: "live" };
  } catch (error) {
    report.catalogs[channel] = {
      origin: "snapshot",
      publishedAt: snapshot.published_at,
      detail: String(error.message || error),
    };
    console.warn(`Catalog ${channel} unavailable, using snapshot from ${snapshot.published_at}: ${error.message || error}`);
    return { data: snapshot, origin: "snapshot" };
  }
}

function validateCatalog(data, channel) {
  if (!data || !Array.isArray(data.cores) || !data.published_at) {
    throw new Error(`${channel} catalog is missing cores or published_at`);
  }
  for (const core of data.cores) {
    if (!core.core_id || !core.compatibility?.platform) {
      throw new Error(`${channel} catalog core is missing core_id or platform`);
    }
  }
}

function summarizeCatalog(loaded) {
  return {
    origin: loaded.origin,
    publishedAt: loaded.data.published_at,
    coreCount: loaded.data.cores.length,
  };
}

function indexCores(stable, nightly) {
  const map = new Map();
  const add = (catalog, channel) => {
    for (const core of catalog.cores) {
      const board = core.compatibility.platform === "de25_nano" ? "de25-nano" : "de10-nano";
      const key = `${core.core_id}::${board}`;
      const row = map.get(key) || {
        coreId: core.core_id,
        board,
        label: core.label,
        origin: core.origin,
        standing: core.standing,
        coreClass: core.core_class,
        familyId: core.family_id,
        description: core.description,
        presentation: core.presentation || {},
        media: core.media_profile || {},
        stable: null,
        nightly: null,
      };
      row[channel] = {
        version: core.version,
        standing: core.standing,
        label: core.label,
        description: core.description,
        presentation: core.presentation || {},
      };
      if (core.label) row.label = core.label;
      if (core.presentation && Object.keys(core.presentation).length) {
        row.presentation = { ...row.presentation, ...core.presentation };
      }
      map.set(key, row);
    }
  };
  add(stable, "stable");
  add(nightly, "nightly");
  return [...map.values()];
}

async function loadTested(source) {
  const seedPath = path.join(root, "src/data/tested-seed", `${source.id}.toml`);
  const snapshotPath = path.join(root, "src/data/tested-snapshots", `${source.id}.toml`);
  const seed = await readOptional(seedPath);

  if (!offline && source.kind !== "website-seed") {
    const remote = await fetchRemote(source);
    if (remote.status === "ok") {
      return { origin: "core-repo", detail: remote.detail, entries: remote.entries };
    }
    if (remote.status === "invalid" || remote.status === "unreachable") {
      const snapshot = await readOptional(snapshotPath);
      if (snapshot) {
        const parsed = readValidated(snapshot, source, { allowSeed: false });
        if (parsed.ok) {
          return {
            origin: "snapshot",
            detail: `${remote.detail}; using committed snapshot`,
            entries: parsed.entries,
          };
        }
      }
      if (seed) {
        const parsed = readValidated(seed, source, { allowSeed: true });
        if (parsed.ok) {
          return {
            origin: "seed",
            detail: `${remote.detail}; no snapshot, using website seed`,
            entries: parsed.entries,
          };
        }
      }
      return { origin: "empty", detail: remote.detail, entries: [] };
    }
  }

  if (seed) {
    const parsed = readValidated(seed, source, { allowSeed: true });
    if (!parsed.ok) {
      console.warn(`Seed ${source.id} is invalid: ${parsed.errors.join("; ")}`);
      return { origin: "empty", detail: "seed invalid", entries: [] };
    }
    return {
      origin: "seed",
      detail: offline ? "offline build, website seed" : "no file in the core repository yet",
      entries: parsed.entries,
    };
  }
  return { origin: "empty", detail: "no seed and no remote file", entries: [] };
}

async function fetchRemote(source) {
  const attempts = [];
  if (source.kind === "in-tree-family") {
    attempts.push({ repo: source.repo, branch: source.branch, path: source.path });
    if (source.familyRepo) {
      const branch = await defaultBranch(source.familyRepo, null);
      if (branch) {
        attempts.push({ repo: source.familyRepo, branch, path: source.familyPath });
        if (source.assemblySafePath) {
          attempts.push({ repo: source.familyRepo, branch, path: source.assemblySafePath });
        }
      }
    }
  } else {
    const branch = await defaultBranch(source.repo, source.branch);
    attempts.push({ repo: source.repo, branch, path: source.path });
    if (source.assemblySafePath) {
      attempts.push({ repo: source.repo, branch, path: source.assemblySafePath });
    }
  }

  let sawUnreachable = false;
  let lastDetail = "not found";
  for (const attempt of attempts) {
    const url = `https://raw.githubusercontent.com/${attempt.repo}/${attempt.branch}/${attempt.path}`;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(catalogTimeoutMs) });
      if (response.status === 404) {
        lastDetail = `${attempt.repo}@${attempt.branch}:${attempt.path} missing`;
        continue;
      }
      if (!response.ok) {
        sawUnreachable = true;
        lastDetail = `${url} HTTP ${response.status}`;
        continue;
      }
      const text = await response.text();
      const parsed = readValidated(text, source, { allowSeed: false });
      if (!parsed.ok) {
        return { status: "invalid", detail: `${url} invalid: ${parsed.errors.join("; ")}` };
      }
      return { status: "ok", detail: url, entries: parsed.entries };
    } catch (error) {
      sawUnreachable = true;
      lastDetail = `${url}: ${error.message || error}`;
    }
  }
  return { status: sawUnreachable ? "unreachable" : "missing", detail: lastDetail };
}

async function defaultBranch(repo, fallback) {
  try {
    const data = await fetchJson(`https://api.github.com/repos/${repo}`);
    if (data.default_branch) return data.default_branch;
  } catch (error) {
    const message = String(error.message || error);
    if (fallback === null && message.includes("HTTP 404")) return null;
    if (fallback) {
      console.warn(`Could not read default branch for ${repo}, using ${fallback}: ${message}`);
      return fallback;
    }
    console.warn(`Could not read default branch for ${repo}: ${message}`);
    return null;
  }
  return fallback;
}

function readValidated(text, source, { allowSeed }) {
  try {
    const parsed = parseTestedToml(text);
    if (!allowSeed && parsed.header.seed === true) {
      return { ok: false, errors: ["remote file is marked seed = true"] };
    }
    const errors = validateTestedFile(parsed, { sourceId: source.id, allowedCores: source.cores });
    if (errors.length) return { ok: false, errors };
    return { ok: true, entries: parsed.entries };
  } catch (error) {
    return { ok: false, errors: [String(error.message || error)] };
  }
}

async function readOptional(file) {
  try {
    return await readFile(file, "utf8");
  } catch {
    return null;
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "fes-website-build" },
    signal: AbortSignal.timeout(catalogTimeoutMs),
  });
  if (!response.ok) throw new Error(`${url} HTTP ${response.status}`);
  return response.json();
}

async function writeSitemap(site) {
  const editorial = JSON.parse(await readFile(path.join(root, "src/data/systems.json"), "utf8"));
  const slugs = new Set(editorial.systems.map((system) => system.slug));
  const known = new Set(editorial.systems.flatMap((system) => system.cores));
  for (const core of site.cores) {
    if (core.coreClass === "utility") continue;
    if (!known.has(core.coreId)) slugs.add(core.coreId.replaceAll(".", "-"));
  }
  const urls = [
    "/",
    "/hardware/",
    "/cores/",
    "/cores/recent/",
    "/games/",
    "/software/",
    "/install/",
    "/docs/",
    ...[...slugs].sort().map((slug) => `/cores/${slug}/`),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>https://fes-system.org${url}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
  await writeFile(path.join(root, "public/sitemap.xml"), body);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
