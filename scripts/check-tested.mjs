#!/usr/bin/env node
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseTestedToml, validateTestedFile } from "./tested-toml.mjs";

const dir = path.resolve("src/data/tested-seed");
const files = (await readdir(dir)).filter((name) => name.endsWith(".toml")).sort();
const failures = [];

for (const name of files) {
  const text = await readFile(path.join(dir, name), "utf8");
  try {
    const parsed = parseTestedToml(text);
    const errors = validateTestedFile(parsed, { sourceId: name.replace(/\.toml$/, "") });
    for (const error of errors) failures.push(`${name}: ${error}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
  }
}

if (failures.length) {
  console.error(`Tested-record check failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Checked ${files.length} tested-record seed files.`);
