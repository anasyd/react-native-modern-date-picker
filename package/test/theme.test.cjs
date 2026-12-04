const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { test } = require("node:test");
const { runInThisContext } = require("node:vm");

const builtEntry = require.resolve("../dist/index.js");
const requireBuilt = createRequire(builtEntry);
const builtModule = { exports: {} };
const evaluate = runInThisContext(
  `(function (module, exports, require) { ${readFileSync(builtEntry, "utf8")}\n})`,
  { filename: builtEntry }
);
evaluate(builtModule, builtModule.exports, (name) =>
  name === "react-native"
    ? { Platform: { select: (styles) => styles.default }, StyleSheet: { create: (styles) => styles } }
    : requireBuilt(name)
);
const { createTheme } = builtModule.exports;

test("dark preset keeps distinct surfaces and a readable blue accent", () => {
  const { colors } = createTheme({ preset: "dark" });
  assert.notEqual(colors.background, colors.surface);
  assert.equal(colors.surface, colors.header);
  assert.equal(colors.accent, "#93c5fd");
  assert.equal(colors.onAccent, "#0f1115");
});

test("custom palette preserves readable text and applies partial overrides", () => {
  const { colors } = createTheme({
    preset: "light",
    palette: { primary: "#faf5ff", secondary: "#3b145c", accent: "#7e22ce" },
    overrides: { colors: { divider: "#dfc9ef" } },
  });
  assert.equal(colors.background, "#faf5ff");
  assert.equal(colors.surface, "#faf5ff");
  assert.equal(colors.header, "#faf5ff");
  assert.equal(colors.foreground, "#3b145c");
  assert.equal(colors.onAccent, "#ffffff");
  assert.equal(colors.divider, "#dfc9ef");
});

test("accent text falls back when needed and honors the auto-contrast opt-out", () => {
  const palette = { accent: "#fef08a" };
  assert.equal(createTheme({ preset: "light", palette }).colors.onAccent, "#000000");
  const { colors } = createTheme({
    preset: "light",
    palette,
    options: { autoContrast: false },
  });
  assert.equal(colors.onAccent, colors.foreground);
});
