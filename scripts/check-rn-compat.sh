#!/usr/bin/env bash
set -euo pipefail

tarball="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
root="$(cd "$(dirname "$0")/.." && pwd)"
consumer="$(mktemp -d)"
trap 'rm -rf "$consumer"' EXIT
cd -P "$consumer"
node <<'JS'
const fs = require("node:fs");
const runtime = {
  react: process.env.REACT_VERSION,
  "react-native": process.env.RN_VERSION,
  "@types/react": process.env.REACT_TYPES,
};
// Pin the list package alongside React Native when npm otherwise resolves
// its circular React Native peer against the newest release.
if (process.env.RN_VERSION === "0.81.6") {
  runtime["@react-native/virtualized-lists"] = process.env.RN_VERSION;
}
fs.writeFileSync("package.json", JSON.stringify({
  name: "date-picker-compat-consumer",
  private: true,
  dependencies: runtime,
}));
JS
deps=(
  "@react-native/metro-config@$METRO_CONFIG_VERSION" "$BABEL_PRESET"
  '@babel/core@7.29.0' 'typescript@7.0.2'
)
if [[ -n "$RN_TYPES" ]]; then deps+=("$RN_TYPES"); fi
npm install --save-exact --strict-peer-deps --no-audit --no-fund "${deps[@]}"
npm install --save-exact --strict-peer-deps --no-audit --no-fund "$tarball"
node -e 'const assert = require("node:assert/strict"); assert.equal(require("react-native/package.json").version, process.env.RN_VERSION); assert.equal(require("react/package.json").version, process.env.REACT_VERSION);'

cp "$root/example/package-consumer.ts" ./package-consumer.ts
cat > index.js <<'JS'
import React from "react";
import { AppRegistry } from "react-native";
import DatePicker from "@anasyd/react-native-modern-date-picker";
import { props } from "./package-consumer";
AppRegistry.registerComponent("DatePickerCompatibility", () => () => React.createElement(DatePicker, props));
JS
printf 'module.exports = { presets: [require.resolve("%s")] };\n' "${BABEL_PRESET%@*}" > babel.config.js
cat > bundle.cjs <<'JS'
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");
const Metro = require("metro");
const config = mergeConfig(getDefaultConfig(__dirname), {
  projectRoot: __dirname,
  watchFolders: [__dirname],
  maxWorkers: 2,
  resolver: { useWatchman: false },
});

(async () => {
  for (const platform of ["android", "ios"]) {
    const out = `picker.${platform}.js`;
    await Metro.runBuild(config, { entry: "index.js", out, platform, dev: false, minify: false });
    assert.match(readFileSync(out, "utf8"), /DatePickerCompatibility/);
    console.log(`React Native ${require("react-native/package.json").version} bundled for ${platform}`);
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
JS
./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --skipLibCheck --module nodenext package-consumer.ts
node bundle.cjs
