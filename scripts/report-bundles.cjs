const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { gzipSync } = require("node:zlib");

const [distPath] = process.argv.slice(2);
assert.ok(distPath, "Usage: node scripts/report-bundles.cjs <expo-export-directory>");
const { fileMetadata } = JSON.parse(fs.readFileSync(path.join(distPath, "metadata.json"), "utf8"));

const rows = ["| Platform | Bundle bytes | Gzipped bytes |", "| --- | ---: | ---: |"];
for (const platform of ["ios", "android"]) {
  const bundlePath = fileMetadata[platform]?.bundle;
  assert.ok(bundlePath, `Expo export metadata is missing the ${platform} bundle`);
  const bundle = fs.readFileSync(path.join(distPath, bundlePath));
  assert.ok(bundle.length > 0, `Expo exported an empty ${platform} bundle`);
  rows.push(`| ${platform} | ${bundle.length.toLocaleString("en-US")} | ${gzipSync(bundle).length.toLocaleString("en-US")} |`);
}

const summary = [
  "",
  "### Expo example bundles",
  "",
  "Sizes cover each full app bundle and exclude separately exported assets.",
  "",
  ...rows,
  "",
].join("\n");
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
}
