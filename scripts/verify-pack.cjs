const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const manifest = require("../package/package.json");
const [reportPath, prepareExample] = process.argv.slice(2);
const reports = JSON.parse(fs.readFileSync(reportPath, "utf8"));

assert.equal(reports.length, 1, "Expected exactly one packed artifact");
const [report] = reports;
assert.equal(report.name, manifest.name);
assert.equal(report.version, manifest.version);
const tarballSize = fs.statSync(path.join(root, "package", report.filename)).size;
const maxTarballSize = 40 * 1024;
assert.equal(tarballSize, report.size, "Tarball size differs from the npm pack report");
assert.ok(tarballSize > 0, "Tarball is empty");
assert.ok(tarballSize <= maxTarballSize, `Tarball is ${tarballSize} bytes, exceeding the ${maxTarballSize}-byte limit`);

const packedFiles = new Set(report.files.map((file) => file.path));
for (const required of [manifest.main, manifest.types, manifest["react-native"], "package.json", "README.md", "CHANGELOG.md", "LICENSE"]) {
  assert.ok(packedFiles.has(required), `Missing from tarball: ${required}`);
}

for (const file of packedFiles) {
  assert.match(
    file,
    /^(?:dist\/.+|src\/.+|package\.json|README\.md|LICENSE(?:\.md)?|CHANGELOG\.md)$/,
    `Unexpected tarball entry: ${file}`,
  );
  assert.doesNotMatch(file, /(?:^|\/)(?:node_modules|ROADMAP\.md|IMPLEMENTATION_PLAN\.md|\.env[^/]*)(?:\/|$)/);
}
assert.deepEqual(report.bundled, [], "Unexpected bundled dependencies");

if (prepareExample === "--prepare-example") {
  const manifestPath = path.join(root, "example", "package.json");
  const lockPath = path.join(root, "example", "package-lock.json");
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
}

console.log(`Verified ${report.filename} (${packedFiles.size} files, ${tarballSize} bytes)`);
