const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const manifest = require("../package/package.json");
const [reportPath, consumerRoot] = process.argv.slice(2);
assert.ok(reportPath && consumerRoot, "Usage: node scripts/verify-pack.cjs <pack-report> <consumer-root>");
const reports = JSON.parse(fs.readFileSync(reportPath, "utf8"));

assert.equal(reports.length, 1, "Expected exactly one packed artifact");
const [report] = reports;
assert.equal(report.name, manifest.name);
assert.equal(report.version, manifest.version);
const tarballSize = fs.statSync(path.join(consumerRoot, "package", report.filename)).size;
const maxTarballSize = 40 * 1024;
assert.equal(tarballSize, report.size, "Tarball size differs from the npm pack report");
assert.ok(tarballSize > 0, "Tarball is empty");
assert.ok(tarballSize <= maxTarballSize, `Tarball is ${tarballSize} bytes, exceeding the ${maxTarballSize}-byte limit`);

const packedFiles = new Set(report.files.map((file) => file.path));
const requiredFiles = [
  manifest.main,
  manifest.types,
  manifest["react-native"],
  "package.json",
  "README.md",
  "CHANGELOG.md",
  "LICENSE",
];
for (const required of requiredFiles) {
  assert.ok(packedFiles.has(required), `Missing from tarball: ${required}`);
}

for (const file of packedFiles) {
  assert.match(
    file,
    /^(?:dist\/.+|src\/.+|package\.json|README\.md|LICENSE(?:\.md)?|CHANGELOG\.md)$/,
    `Unexpected tarball entry: ${file}`,
  );
  assert.doesNotMatch(
    file,
    /(?:^|\/)(?:node_modules|ROADMAP\.md|IMPLEMENTATION_PLAN\.md|\.[^/]+)(?:\/|$)/,
    `Unexpected private tarball entry: ${file}`,
  );
}
assert.deepEqual(report.bundled, [], "Unexpected bundled dependencies");

const manifestPath = path.join(consumerRoot, "example", "package.json");
const lockPath = path.join(consumerRoot, "example", "package-lock.json");
const exampleManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
const lockedPath = `file:../package/${report.filename}`;
const entryPath = `node_modules/${manifest.name}`;

exampleManifest.dependencies[manifest.name] = lockedPath;
lock.packages[""].dependencies[manifest.name] = lockedPath;
delete lock.packages["../package"];
lock.packages[entryPath] = {
  version: manifest.version,
  resolved: lockedPath,
  integrity: report.integrity,
  license: manifest.license,
  peerDependencies: manifest.peerDependencies,
};

for (const [filename, contents] of [[manifestPath, exampleManifest], [lockPath, lock]]) {
  fs.writeFileSync(filename, `${JSON.stringify(contents, null, 2)}\n`);
}

console.log(`Verified ${report.filename} (${packedFiles.size} files, ${tarballSize} bytes)`);

const summary = [
  "### npm package",
  "",
  `- Tarball: ${tarballSize.toLocaleString("en-US")} bytes (limit ${maxTarballSize.toLocaleString("en-US")} bytes)`,
  `- Unpacked: ${report.unpackedSize.toLocaleString("en-US")} bytes across ${packedFiles.size} files`,
  "",
  "<details><summary>Package contents</summary>",
  "",
  ...[...packedFiles].sort().map((file) => `- \`${file}\``),
  "",
  "</details>",
  "",
].join("\n");
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
}
