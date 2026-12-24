#!/usr/bin/env node
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve("dist");
const siteOrigin = "https://fes-system.org";
const fesBlobPrefix = "https://github.com/fes-system/fes/blob/main/";
const fesRawPrefix = "https://raw.githubusercontent.com/fes-system/fes/main/";
const fesTreeUrl = "https://api.github.com/repos/fes-system/fes/git/trees/main?recursive=1";

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

function extractHrefs(html) {
  const hrefs = [];
  const re = /\b(?:href|src)=["']([^"']+)["']/gi;
  let match;
  while ((match = re.exec(html))) hrefs.push(match[1]);
  return hrefs;
}

function fileForUrlPath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("#")[0].split("?")[0]);
  if (clean.endsWith("/")) return path.join(dist, clean, "index.html");
  const asFile = path.join(dist, clean);
  const asIndex = path.join(dist, clean, "index.html");
  return { asFile, asIndex, clean };
}

async function exists(file) {
  try {
    const info = await stat(file);
    return info.isFile();
  } catch {
    return false;
  }
}

async function resolveInternal(fromFile, href) {
  if (href.startsWith("mailto:") || href.startsWith("tel:")) return { ok: true };
  if (href.startsWith("#")) {
    const html = await readFile(fromFile, "utf8");
    const id = decodeURIComponent(href.slice(1));
    return html.includes(`id="${id}"`) ? { ok: true } : { ok: false, reason: `missing #${id}` };
  }

  let url;
  try {
    url = new URL(href, `${siteOrigin}${toUrlPath(fromFile)}`);
  } catch {
    return { ok: false, reason: `invalid URL ${href}` };
  }

  if (url.origin !== siteOrigin && !href.startsWith("/") && !href.startsWith(".")) {
    return { ok: true, external: url.href };
  }
  if (url.origin !== siteOrigin) {
    return { ok: true, external: url.href };
  }

  const target = fileForUrlPath(url.pathname);
  if (typeof target === "string") {
    return (await exists(target))
      ? { ok: true }
      : { ok: false, reason: `missing ${url.pathname}` };
  }
  const page = (await exists(target.asFile)) ? target.asFile : (await exists(target.asIndex)) ? target.asIndex : null;
  if (!page) return { ok: false, reason: `missing ${url.pathname}` };
  if (url.hash) {
    const html = await readFile(page, "utf8");
    const id = decodeURIComponent(url.hash.slice(1));
    if (!html.includes(`id="${id}"`)) return { ok: false, reason: `missing ${url.pathname}${url.hash}` };
  }
  return { ok: true };
}

function toUrlPath(file) {
  const rel = path.relative(dist, file).replaceAll("\\", "/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function githubHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "fes-website-link-check",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchWithRetry(url, options) {
  let response;
  for (let attempt = 0; attempt < 5; attempt++) {
    response = await fetch(url, options);
    const rateLimited = response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0";
    if (response.status !== 429 && response.status < 500 && !rateLimited) return response;
    const retryAfter = Number(response.headers.get("retry-after"));
    const reset = Number(response.headers.get("x-ratelimit-reset"));
    const resetWait = Number.isFinite(reset) ? Math.max(0, reset * 1000 - Date.now()) : 0;
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
      ? retryAfter * 1000
      : resetWait > 0
        ? resetWait
        : 1000 * 2 ** attempt;
    await sleep(Math.min(waitMs, 8000));
  }
  return response;
}

function fesRepoPath(url) {
  if (url.startsWith(fesBlobPrefix)) return url.slice(fesBlobPrefix.length).split("#")[0];
  if (url.startsWith(fesRawPrefix)) return url.slice(fesRawPrefix.length).split("#")[0];
  return null;
}

async function loadFesMainTree() {
  const response = await fetchWithRetry(fesTreeUrl, { headers: githubHeaders(), redirect: "follow" });
  if (response.status === 404) {
    throw new Error("fes main tree was not found (404)");
  }
  if (response.status !== 200) {
    throw new Error(`fes main tree listing failed (${response.status})`);
  }
  const body = await response.json();
  if (!Array.isArray(body.tree)) {
    throw new Error("fes main tree listing returned no tree");
  }
  if (body.truncated) {
    throw new Error("fes main tree listing was truncated");
  }
  return new Set(body.tree.map((entry) => entry.path));
}

const files = (await walk(dist)).filter((file) => file.endsWith(".html"));
if (files.length === 0) {
  console.error("No HTML files found in dist/");
  process.exit(1);
}

const failures = [];
const fesUrls = new Set();

for (const file of files) {
  const html = await readFile(file, "utf8");
  for (const href of extractHrefs(html)) {
    const result = await resolveInternal(file, href);
    if (!result.ok) {
      failures.push(`${toUrlPath(file)} -> ${href}: ${result.reason}`);
      continue;
    }
    if (result.external?.includes("github.com/fes-system/fes") || result.external?.includes("raw.githubusercontent.com/fes-system/fes")) {
      fesUrls.add(result.external.split("#")[0]);
    }
  }
}

for (const required of ["robots.txt", "sitemap.xml", "favicon.svg", "og.png"]) {
  if (!(await exists(path.join(dist, required)))) {
    failures.push(`missing dist/${required}`);
  }
}

const fesPaths = [];
for (const url of [...fesUrls].sort()) {
  if (url === "https://github.com/fes-system/fes" || url === "https://github.com/fes-system/fes/") continue;
  if (url.startsWith("https://github.com/fes-system/fes/issues")) continue;
  const repoPath = fesRepoPath(url);
  if (!repoPath) continue;
  fesPaths.push({ url, repoPath });
}

if (fesPaths.length) {
  try {
    const tree = await loadFesMainTree();
    for (const item of fesPaths) {
      if (!tree.has(item.repoPath)) {
        failures.push(`${item.url}: fes main missing ${item.repoPath} (404)`);
      }
    }
  } catch (error) {
    failures.push(error instanceof Error ? error.message : String(error));
  }
}

if (failures.length) {
  console.error(`Link check failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Checked ${files.length} HTML files, internal links, and ${fesPaths.length} fes-system/fes paths from one fes main tree listing.`);
