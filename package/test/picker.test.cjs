const { mockAnimated } = require("./support/mock-animated.cjs");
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
  Animated: mockAnimated("ScrollView"),
  AccessibilityInfo: {
    isReduceMotionEnabled: () => new Promise(() => {}),
    addEventListener: () => ({ remove() {} }),
  },
  I18nManager: { isRTL: false },
  useWindowDimensions: () => ({ height: 800, fontScale: 1 }),
  FlatList: "FlatList", ScrollView: "ScrollView",
  Platform: { OS: "ios", select: (options) => options.ios },
  StyleSheet: { create: (styles) => styles, flatten: (style) => style },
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
    rangeFills: () => tree.root.findAllByType("View").filter(
      (node) => node.props.pointerEvents === "none" && node.props.style?.[0]?.position === "absolute"
    ).map((node) => node.props.style[1]),
    findButton,
    findText: (text) => tree.root.findAllByType("Text").find((node) => node.children.join("") === text),
    findWheel: (label) => wheels().find((node) => node.props.accessibilityLabel === label),
    press: (label) => act(() => findButton(label).props.onPress()),
    select: (value) => act(() => day(value).props.onPress()),
    selectYear: (year) => act(() => tree.root.findByType("FlatList").props.renderItem({ item: year }).props.onPress()),
    highlighted: (value) =>
      day(value).findByType("View").props.style[1].backgroundColor === accent,
    wheelIndices: () => wheels().map((wheel) => Number(wheel.props.accessibilityValue.text)),
    scroll: (column, index) => act(() => {
      const wheel = wheels()[column];
      const event = { nativeEvent: { contentOffset: { y: index * 32 } } };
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

test("a range forms one continuous fill per week and leaves same-day ranges round", (t) => {
  const start = date(1, 6);
  const end = date(1, 14);
  const picker = renderPicker(t, { range: true, firstDayOfWeek: 1, rangeValue: { start, end } });
  const fills = picker.rangeFills();
  assert.equal(fills.length, 2);
  assert.equal(fills[0].start, `${0.5 / 7 * 100}%`);
  assert.equal(fills[0].end, "0%");
  assert.equal(fills[1].start, "0%");
  assert.equal(fills[1].end, `${5.5 / 7 * 100}%`);
  picker.update({ rangeValue: { start, end: start } });
  assert.deepEqual(picker.rangeFills(), []);
  assert.equal(picker.highlighted(start), true);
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

test("disabledDate prevents selection and an excluded controlled start cannot complete a range", (t) => {
  const start = date(3, 10);
  const end = date(3, 12);
  const picker = renderPicker(t, {
    range: true,
    minDate: start,
    rangeValue: { start: date(3, 10, 15), end: null },
    disabledDate: (day) => day.getTime() === start.getTime(),
  });
  const blocked = picker.findButton("Monday, March 10, 2025");
  assert.equal(blocked.props.disabled, true);
  assert.equal(blocked.props.accessibilityState.disabled, true);
  assert.equal(blocked.props.onPress, undefined);
  picker.select(end);
  assert.deepEqual(picker.calls, [["range", { start: end, end: null }]]);
  picker.update({
    rangeValue: { start: end, end: null },
    disabledDate: (day) => day.getDate() === 13,
  });
  const later = date(3, 14);
  picker.select(later);
  assert.deepEqual(picker.calls.slice(1), [["range", { start: end, end: later }], ["close"]]);
});

test("disabledTime filters datetime wheels for the draft day and updates confirmation", (t) => {
  const picker = renderPicker(t, {
    mode: "datetime",
    defaultValue: date(1, 5, 9, 30),
    minuteInterval: 15,
    minTime: { hour: 9, minute: 20 },
    maxTime: { hour: 10, minute: 15 },
    disabledTime: (time) => time.getDate() === 10 && time.getHours() === 9,
  });
  picker.select(date(1, 10));
  assert.deepEqual(picker.wheelIndices(), [10, 0]);
  picker.scroll(1, 1);
  assert.deepEqual(picker.wheelIndices(), [10, 15]);
  picker.update({ disabledTime: () => true });
  assert.deepEqual(picker.wheelIndices(), []);
  assert.equal(picker.findButton("Done").props.disabled, true);
  picker.press("Done");
  assert.deepEqual(picker.calls, []);
  picker.update({ disabledTime: (time) => time.getMinutes() !== 45 });
  assert.deepEqual(picker.wheelIndices(), [9, 45]);
  picker.press("Done");
  assert.deepEqual(picker.calls, [["change", date(1, 10, 9, 45)], ["close"]]);
});

test("initialView seeds compatible views and is reapplied when picker mode changes", (t) => {
  const picker = renderPicker(t, { mode: "datetime", initialView: "time", defaultValue: date(1, 5, 9, 30) });
  assert.deepEqual(picker.wheelIndices(), [9, 30]);
  picker.press("Back to date");
  picker.update({ initialView: "months" });
  assert.ok(picker.findButton("Sunday, January 5, 2025"));
  picker.update({ mode: "time" });
  assert.deepEqual(picker.wheelIndices(), [9, 30]);
  picker.update({ mode: "date" });
  assert.ok(picker.findButton("Open January"));
  picker.press("Open January");
  assert.ok(picker.findButton("Sunday, January 5, 2025"));
  picker.update({ mode: "datetime", range: true, initialView: "time" });
  assert.ok(picker.findButton("Sunday, January 5, 2025"));
  assert.equal(picker.findButton("Select time"), undefined);
});

test("onMonthChange reports navigation and controlled calendar moves once each", (t) => {
  const months = [];
  const record = (month) => {
    months.push(new Date(month));
    month.setMonth(8);
  };
  const picker = renderPicker(t, { initialView: "years", value: date(1, 5), onMonthChange: record });
  assert.deepEqual(months, []);
  picker.selectYear(2026);
  assert.deepEqual(months, [new Date(2026, 0, 1)]);
  picker.press("Open January");
  picker.press("Next");
  assert.deepEqual(months, [new Date(2026, 0, 1), new Date(2026, 1, 1)]);
  picker.update({ value: date(4, 12), onMonthChange: (month) => record(month) });
  picker.update({ value: date(4, 15) });
  assert.deepEqual(months, [new Date(2026, 0, 1), new Date(2026, 1, 1), date(4, 1)]);
});

test("RTL custom content keeps native day actions and receives chronological navigation", (t) => {
  const dayProps = [];
  const months = [];
  const picker = renderPicker(t, {
    locale: "ar-EG",
    weekStartsOn: 1,
    value: date(1, 5),
    disabledDate: (day) => day.getDate() === 6,
    renderDay: (props) => {
      dayProps.push(props);
      return React.createElement("Text", {}, props.label);
    },
    renderHeader: ({ direction, month, goPrevious, defaultContent }) => {
      assert.equal(direction, "rtl");
      assert.equal(month.getDate(), 1);
      return React.createElement("View", { style: { direction } }, defaultContent,
        React.createElement("TouchableOpacity", { accessibilityLabel: "ارجع", onPress: goPrevious }));
    },
    accessibilityLabels: {
      day: (day) => `يوم ${day.getMonth() + 1}/${day.getDate()}`,
      next: "التالي",
    },
    onMonthChange: (month) => months.push(month),
  });
  assert.deepEqual(dayProps[0].date, new Date(2024, 11, 30));
  assert.equal(dayProps[0].inMonth, false);
  const sixth = picker.findButton("يوم 1/6");
  assert.equal(sixth.props.accessibilityState.disabled, true);
  assert.equal(sixth.findByType("Text").children[0], "٦");
  const fifth = picker.findButton("يوم 1/5");
  assert.equal(fifth.props.accessibilityState.selected, true);
  picker.press("يوم 1/5");
  assert.deepEqual(picker.calls, [["change", date(1, 5)], ["close"]]);
  assert.equal(picker.findButton("التالي").findByType("Text").children[0], "‹");
  picker.press("ارجع");
  assert.deepEqual(months, [new Date(2024, 11, 1)]);
});

test("custom time labels and header actions reflect slot availability", (t) => {
  const picker = renderPicker(t, {
    mode: "time",
    defaultValue: date(1, 5, 9),
    labels: { selectTime: "Choose a time", done: "Confirm", noAvailableTimes: "No slots" },
    accessibilityLabels: { hours: "Hour of day", done: "Confirm time" },
    disabledDate: () => true,
    renderHeader: ({ defaultContent, confirmTime }) => React.createElement("View", {}, defaultContent,
      confirmTime && React.createElement("TouchableOpacity", { accessibilityLabel: "Custom confirm", onPress: confirmTime })),
  });
  assert.equal(picker.findButton("Confirm time").findByType("Text").children[0], "Confirm");
  assert.ok(picker.findButton("Confirm time").props.disabled);
  assert.equal(picker.findButton("Custom confirm"), undefined);
  assert.ok(picker.findText("No slots"));
  assert.ok(picker.findText("Choose a time"));
  picker.update({ disabledDate: () => false });
  assert.equal(picker.findWheel("Hour of day").props.accessibilityValue.text, "09");
  picker.press("Custom confirm");
  assert.deepEqual(picker.calls, [["change", date(1, 5, 9)], ["close"]]);
});

test("undefined label overrides retain the default calendar and confirmation labels", (t) => {
  const picker = renderPicker(t, {
    defaultValue: date(1, 5, 21),
    mode: "datetime",
    labels: { done: undefined },
    accessibilityLabels: { day: undefined, done: undefined },
    maxTime: { hour: 17, minute: 0 },
  });
  picker.select(date(1, 5));
  assert.ok(picker.findButton("Done"));
  picker.press("Done");
  assert.deepEqual(picker.calls, [["change", date(1, 5, 17)], ["close"]]);
});

test("resizing an open wheel reinitializes its offset at the selected minute", (t) => {
  const pill = (height) => ({ selectionBand: { height } });
  const picker = renderPicker(t, {
    mode: "time",
    defaultValue: date(1, 5, 14, 58),
    styleSlots: pill(24),
  });
  let previous = picker.findWheel("Minutes");
  for (const [height, rowHeight] of [[40, 44], [60, 60], [24, 28]]) {
    picker.update({ styleSlots: pill(height) });
    const wheel = picker.findWheel("Minutes");
    assert.notEqual(wheel, previous);
    assert.equal(wheel.props.accessibilityValue.text, "58");
    assert.equal(wheel.props.contentOffset.y, 58 * rowHeight);
    previous = wheel;
  }
  picker.press("Done");
  assert.deepEqual(picker.calls, [["change", date(1, 5, 14, 58)], ["close"]]);
});

test("looping wheels wrap through available hours and minutes without carrying", (t) => {
  const picker = renderPicker(t, {
    mode: "time", loopTimeWheels: true, minuteInterval: 15, defaultValue: date(1, 15, 23, 45),
  });
  picker.scroll(1, 8);
  assert.deepEqual(picker.wheelIndices(), [23, 0]);
  picker.scroll(0, 48);
  assert.deepEqual(picker.wheelIndices(), [0, 0]);
  act(() => picker.findWheel("Minutes").props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
  assert.deepEqual(picker.wheelIndices(), [0, 45]);
});
