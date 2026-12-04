const assert = require("node:assert/strict");
const { test } = require("node:test");
const React = require("react");
const { act, create } = require("react-test-renderer");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { runInThisContext } = require("node:vm");
const filename = require.resolve("../dist/index.js");
const requireBuilt = createRequire(filename);
const native = {
  AccessibilityInfo: {
    isReduceMotionEnabled: () => new Promise(() => {}),
    addEventListener: () => ({ remove() {} }),
  },
  I18nManager: { isRTL: false },
  useWindowDimensions: () => ({ height: 800, fontScale: 1 }),
  FlatList: "FlatList", ScrollView: "ScrollView",
  Platform: { OS: "ios", select: (options) => options.ios },
  StyleSheet: { create: (styles) => styles },
  Text: "Text", TouchableOpacity: "TouchableOpacity", View: "View",
};
const exported = {};
runInThisContext(`(function (require, exports) { ${readFileSync(filename, "utf8")}\n})`)(
  (name) => name === "react-native" ? native : requireBuilt(name), exported,
);
const { default: Picker } = exported;

const accent = "#123456";
const date = (month, day, hour = 0, minute = 0) =>
  new Date(2025, month - 1, day, hour, minute);

function renderPicker(t, props = {}) {
  const calls = [];
  let currentProps = {
    haptics: false,
    locale: "en-US",
    theme: { palette: { accent } },
    onChange: (value) => calls.push(["change", value]),
    onRangeChange: (range) => calls.push(["range", range]),
    onSelect: () => calls.push(["close"]),
    ...props,
  };
  let tree;
  const update = (patch) => {
    currentProps = { ...currentProps, ...patch };
    const element = React.createElement(Picker, currentProps);
    act(() => {
      if (tree) tree.update(element);
      else tree = create(element);
    });
  };
  const unmount = () => {
    if (tree) act(() => tree.unmount());
    tree = undefined;
  };
  t.after(unmount);
  update({});
  const findButton = (label) =>
    tree.root.findAllByType("TouchableOpacity").find(
      (button) => button.props.accessibilityLabel === label
    );
  const day = (value) => findButton(new Intl.DateTimeFormat("en-US", { dateStyle: "full" }).format(value));
  const wheels = () => tree.root.findAllByType("ScrollView").filter((node) => node.props.accessibilityRole === "adjustable");
  return {
    calls,
    update,
    unmount,
    findButton,
    press: (label) => act(() => findButton(label).props.onPress()),
    select: (value) => act(() => day(value).props.onPress()),
    highlighted: (value) =>
      day(value).findByType("View").props.style[1].backgroundColor === accent,
    wheelIndices: () => wheels().map((wheel) => Number(wheel.props.accessibilityValue.text)),
    scroll: (column, index) => act(() => {
      const wheel = wheels()[column];
      const event = { nativeEvent: { contentOffset: { y: index * 60 } } };
      wheel.props.onScrollBeginDrag(event);
      wheel.props.onScroll(event);
      wheel.props.onScrollEndDrag(event);
    }),
  };
}

test("controlled date follows prop updates and explicit null without emitting callbacks", (t) => {
  const picker = renderPicker(t, { value: date(1, 5, 9), defaultValue: date(2, 8) });
  assert.equal(picker.highlighted(date(1, 5)), true);
  picker.select(date(1, 10));
  assert.deepEqual(picker.calls.splice(0), [["change", date(1, 10)], ["close"]]);
  assert.equal(picker.highlighted(date(1, 5)), true);
  picker.update({ value: date(5, 12) });
  assert.equal(picker.highlighted(date(5, 12)), true);
  picker.update({ value: null, maxDate: date(5, 25) });
  assert.equal(picker.highlighted(date(5, 25)), false);
  assert.deepEqual(picker.calls, []);
});

test("uncontrolled selection survives prop updates and reseeds on remount", (t) => {
  const picker = renderPicker(t, { defaultValue: date(1, 5) });
  picker.select(date(1, 10));
  picker.update({ defaultValue: date(2, 8) });
  assert.equal(picker.highlighted(date(1, 10)), true);
  assert.deepEqual(picker.calls, [["change", date(1, 10)], ["close"]]);
  picker.unmount();
  picker.update({});
  assert.equal(picker.highlighted(date(2, 8)), true);
});

test("controlled range follows parent changes and clear requests a reset", (t) => {
  const start = date(3, 10);
  const end = date(3, 12);
  const picker = renderPicker(t, { range: true, rangeValue: { start, end } });
  assert.equal(picker.highlighted(start), true);
  assert.equal(picker.highlighted(end), true);
  picker.press("Clear range");
  assert.deepEqual(picker.calls, [["range", { start: null, end: null }]]);
  assert.equal(picker.highlighted(start), true);
  picker.update({ rangeValue: { start: null, end: null } });
  assert.equal(picker.findButton("Clear range"), undefined);
  picker.update({ rangeValue: { start: date(6, 9), end: null } });
  assert.equal(picker.highlighted(date(6, 9)), true);
  assert.equal(picker.calls.length, 1);
});

test("uncontrolled range persists through prop updates and clears in place", (t) => {
  const start = date(3, 10);
  const end = date(3, 12);
  const picker = renderPicker(t, { range: true, defaultValue: start });
  picker.select(start);
  picker.select(end);
  picker.update({ haptics: true });
  assert.equal(picker.highlighted(start), true);
  assert.equal(picker.highlighted(end), true);
  picker.press("Clear range");
  assert.equal(picker.findButton("Clear range"), undefined);
  picker.select(start);
  picker.unmount();
  picker.update({});
  assert.equal(picker.findButton("Clear range"), undefined);
  assert.deepEqual(picker.calls, [
    ["range", { start, end: null }],
    ["range", { start, end }],
    ["close"],
    ["range", { start: null, end: null }],
    ["range", { start, end: null }],
  ]);
});

test("datetime keeps local clock time and only commits once on Done", (t) => {
  const picker = renderPicker(t, { mode: "datetime", defaultValue: date(1, 5, 13, 24) });
  picker.select(date(1, 10));
  assert.deepEqual(picker.wheelIndices(), [13, 24]);
  picker.scroll(0, 16);
  picker.scroll(1, 39);
  assert.deepEqual(picker.calls, []);
  picker.press("Done");
  assert.deepEqual(picker.calls, [["change", date(1, 10, 16, 39)], ["close"]]);
  picker.press("Back to date");
  assert.equal(picker.highlighted(date(1, 10)), true);
  picker.press("Select time");
  assert.deepEqual(picker.wheelIndices(), [16, 39]);
});

test("mode switches and prop updates replace unconfirmed time edits silently", (t) => {
  const initial = date(1, 5, 13, 24);
  const picker = renderPicker(t, { value: initial });
  picker.update({ mode: "time" });
  assert.deepEqual(picker.wheelIndices(), [13, 24]);
  picker.scroll(0, 16);
  picker.update({ value: new Date(initial) });
  assert.deepEqual(picker.wheelIndices(), [16, 24]);
  picker.update({ value: date(1, 5, 9, 40) });
  assert.deepEqual(picker.wheelIndices(), [9, 40]);
  picker.scroll(1, 52);
  picker.update({ mode: "datetime" });
  assert.equal(picker.findButton("Done"), undefined);
  picker.press("Select time");
  assert.deepEqual(picker.wheelIndices(), [9, 40]);
  picker.scroll(0, 11);
  picker.update({ mode: "date" });
  picker.update({ mode: "datetime" });
  picker.press("Select time");
  assert.deepEqual(picker.wheelIndices(), [9, 40]);
  assert.deepEqual(picker.calls, []);
  picker.press("Done");
  assert.deepEqual(picker.calls, [["change", date(1, 5, 9, 40)], ["close"]]);
});
