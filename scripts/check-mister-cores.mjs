#!/usr/bin/env node
/**
 * Check that MiSTer core badges follow mister.* core ids on the built pages.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isMisterCore, misterOnly, originFor } from "../src/lib/site-data.mjs";

const root = path.resolve(".");
const badge = "MiSTer core";

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!isMisterCore("mister.nes") || isMisterCore("fes.spectrum") || misterOnly(["fes.sms", "mister.sms"])) {
  fail("Core-id rule does not separate MiSTer cores from FES cores.");
}
if (originFor(["mister.nes"]) !== "MiSTer-compatible core") fail("MiSTer origin is wrong.");
if (originFor(["fes.spectrum"]) !== "Dedicated FES core") fail("FES origin is wrong.");
if (originFor(["fes.sms", "mister.sms"]) !== "Dedicated FES core and MiSTer-compatible core") {
  fail("Mixed origin is wrong.");
}

const browse = await readFile(path.join(root, "dist/cores/index.html"), "utf8");
const nes = await readFile(path.join(root, "dist/cores/nes/index.html"), "utf8");
const spectrum = await readFile(path.join(root, "dist/cores/zx-spectrum/index.html"), "utf8");
const master = await readFile(path.join(root, "dist/cores/master-system/index.html"), "utf8");

function card(html, slug) {
  const marker = `href="/cores/${slug}/"`;
  const start = html.indexOf(marker);
  if (start < 0) fail(`Browse page has no card for ${slug}.`);
  const articleStart = html.lastIndexOf("<article", start);
  const articleEnd = html.indexOf("</article>", start);
  return html.slice(articleStart, articleEnd);
}

const nesCard = card(browse, "nes");
const spectrumCard = card(browse, "zx-spectrum");
const masterCard = card(browse, "master-system");

const nesTitle = nesCard.slice(nesCard.indexOf("<h4"), nesCard.indexOf("</h4>"));
const nesHeading = nes.slice(nes.indexOf("<h1"), nes.indexOf("</h1>"));
if (!nesTitle.includes(badge) || !nesHeading.includes(badge)) fail("NES is missing the MiSTer core badge.");
if (spectrumCard.includes(badge) || spectrum.includes(badge)) fail("ZX Spectrum should not show a MiSTer core badge.");
if (!nesCard.includes("mister") || !masterCard.includes("mister")) fail("Search text does not include mister for marked systems.");
if (spectrumCard.includes(" mister")) fail("ZX Spectrum search text includes mister.");

const masterTitle = masterCard.slice(0, masterCard.indexOf("</h4>"));
if (masterTitle.includes(badge)) fail("Master System card badges the whole system.");
if (!masterCard.includes("Master System, MiSTer core") || !masterCard.includes(badge)) {
  fail("Master System card does not mark the MiSTer model.");
}
if (!masterCard.includes("Master System, FES core")) fail("Master System card does not name the FES core.");

const masterHeading = master.slice(master.indexOf("<h1"), master.indexOf("</h1>"));
if (masterHeading.includes(badge)) fail("Master System page badges the whole system.");
if (!master.includes("Master System, MiSTer core") || !master.includes(badge)) {
  fail("Master System page does not mark the MiSTer core.");
}
if (!master.includes("Master System, FES core")) fail("Master System page does not name the FES core.");
if (!master.includes("Dedicated FES core and MiSTer-compatible core")) {
  fail("Master System origin does not say both cores.");
}
if (!nes.includes("MiSTer-compatible core")) fail("NES origin does not match the MiSTer core rule.");
if (!spectrum.includes("Dedicated FES core")) fail("ZX Spectrum origin does not match the FES core rule.");

console.log("MiSTer core badges follow mister.* core ids, including the mixed Master System.");
