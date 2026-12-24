#!/usr/bin/env node
/**
 * Prove that a record's known_issues reaches the built system page, and
 * that removing the field removes the sentence from that page.
 */
import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { knownIssuesFor } from "../src/lib/site-data.mjs";

const root = path.resolve(".");
const seedPath = path.join(root, "src/data/tested-seed/NES_MiSTer.toml");
const pagePath = path.join(root, "dist/cores/nes/index.html");
const marker = "Known-issues check sentence for Super Mario Bros.";

const grouped = knownIssuesFor([
  { title: "Super Mario Bros.", known_issues: marker },
  { title: "Tetris", known_issues: marker },
]);
if (grouped.length !== 1 || !grouped[0].includes("Super Mario Bros. and Tetris") || !grouped[0].includes(marker)) {
  console.error("Shared known_issues were not grouped with both titles.");
  process.exit(1);
}
if (knownIssuesFor([{ title: "Super Mario Bros." }]).length !== 0) {
  console.error("A record with no known_issues still produced a known issue.");
  process.exit(1);
}

const original = await readFile(seedPath, "utf8");
const issueLine = /^known_issues = ".*"$/m;
if (!original.includes('title = "Super Mario Bros."') || !issueLine.test(original)) {
  console.error("NES seed no longer has the Super Mario Bros. known issue this check edits.");
  process.exit(1);
}

function build() {
  const result = spawnSync("npm", ["run", "build"], {
    cwd: root,
    env: { ...process.env, FES_OFFLINE: "1" },
    stdio: "inherit",
  });
  if (result.status !== 0) throw new Error("build failed during the known-issues check");
}

try {
  await writeFile(seedPath, original.replace(issueLine, `known_issues = "${marker}"`));
  build();
  const withIssue = await readFile(pagePath, "utf8");
  if (!withIssue.includes(marker)) {
    throw new Error("A new known_issues value did not appear on the built NES page.");
  }

  await writeFile(seedPath, original);
  build();
  const withoutIssue = await readFile(pagePath, "utf8");
  if (withoutIssue.includes(marker)) {
    throw new Error("Removing known_issues left the sentence on the built NES page.");
  }
} finally {
  await writeFile(seedPath, original);
  build();
}

console.log("Known issues from tested records appear on the built page and disappear when removed.");
