const { mockAnimated } = require("./support/mock-animated.cjs");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInThisContext } = require("node:vm");
const React = require("react");
const { act, create } = require("react-test-renderer");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let reduceMotion;
let onReduceMotionChange;
let fontScale;
let scrollOffsets;
let announcements;
const FlatList = React.forwardRef(function MockFlatList(props, ref) {
  React.useImperativeHandle(ref, () => ({
    scrollToIndex() {},
    scrollToOffset: ({ offset }) => scrollOffsets.push(offset),
  }));
  return React.createElement("FlatList", props, props.data.map((item, index) =>
    React.createElement(React.Fragment, { key: props.keyExtractor(item, index) },
      props.renderItem({ item, index })
    )
  ));
});

const native = {
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => reduceMotion,
    announceForAccessibility: (value) => announcements.push(value),
    addEventListener(event, listener) {
      assert.equal(event, "reduceMotionChanged");
      onReduceMotionChange = listener;
      return { remove: () => { onReduceMotionChange = undefined; } };
    },
  },
  FlatList,
  Modal: "Modal",
  I18nManager: { isRTL: false },
  Platform: { OS: "ios", select: (options) => options.ios ?? options.default },
  Pressable: "Pressable",
  ScrollView: React.forwardRef(function MockScrollView(props, ref) {
    React.useImperativeHandle(ref, () => ({ scrollTo: ({ y }) => scrollOffsets.push(y) }));
    return React.createElement("ScrollView", props);
  }),
  StyleSheet: { create: (styles) => styles },
  Text: "Text",
  TouchableOpacity: "TouchableOpacity",
  View: "View",
  useWindowDimensions: () => ({ fontScale, height: 800 }),
};

native.Animated = mockAnimated(native.ScrollView);

const filename = resolve(__dirname, "../dist/index.js");
const load = runInThisContext(`(function (require, exports) { ${readFileSync(filename, "utf8")}\n})`, { filename });
const exportsUnderTest = {};
load((name) => name === "react-native" ? native : createRequire(filename)(name), exportsUnderTest);
const { default: ModernDatePicker } = exportsUnderTest;

async function mount(t, props, settings = {}) {
  reduceMotion = settings.reduceMotion ?? true;
  fontScale = settings.fontScale ?? 1;
  scrollOffsets = [];
  announcements = [];
  native.Platform.OS = settings.platform ?? "ios";
  const options = { open: true, onClose() {}, locale: "en-US", ...props };
  let renderer;
  await act(async () => { renderer = create(React.createElement(ModernDatePicker, options)); });
  t.after(() => act(() => renderer.unmount()));
  return {
    root: renderer.root,
    update: (changes) => act(() => renderer.update(React.createElement(ModernDatePicker, { ...options, ...changes }))),
    control: (label) => renderer.root.find((node) =>
      typeof node.type === "string" && node.props.accessibilityLabel === label
    ),
  };
}

test("calendar announces full dates and exposes selected and disabled states across views", async (t) => {
  const picker = await mount(t, {
    defaultValue: new Date(2024, 4, 15),
    minDate: new Date(2024, 4, 10),
    maxDate: new Date(2024, 4, 20),
  });
  const { control } = picker;
  assert.deepEqual(control("Wednesday, May 15, 2024").props.accessibilityState, { selected: true, disabled: false });
  assert.deepEqual(control("Thursday, May 9, 2024").props.accessibilityState, { selected: false, disabled: true });
  assert.equal(control("Previous").props.accessibilityRole, "button");
  assert.equal(control("Next").props.accessibilityRole, "button");
  act(() => control("Select month").props.onPress());
  assert.deepEqual(control("Open May").props.accessibilityState, { selected: true, disabled: false });
  assert.deepEqual(control("Open June").props.accessibilityState, { selected: false, disabled: true });
  assert.equal(control("Next").props.accessibilityRole, "button");
  act(() => control("Select year").props.onPress());
  assert.deepEqual(control("Open year 2024").props.accessibilityState, { selected: true, disabled: false });
  assert.deepEqual(control("Open year 2025").props.accessibilityState, { selected: false, disabled: true });
});

test("range endpoints are labelled and clearing removes range selection", async (t) => {
  const { control, update } = await mount(t, {
    range: true,
    defaultValue: new Date(2024, 4, 15),
    rangeValue: { start: new Date(2024, 4, 12), end: new Date(2024, 4, 14) },
  });
  assert.match(control("Sunday, May 12, 2024").props.accessibilityHint, /Range start/);
  assert.equal(control("Monday, May 13, 2024").props.accessibilityState.selected, true);
  assert.match(control("Tuesday, May 14, 2024").props.accessibilityHint, /Range end/);
  act(() => control("Clear range").props.onPress());
  update({ rangeValue: { start: null, end: null } });
  assert.equal(control("Monday, May 13, 2024").props.accessibilityState.selected, false);
});

test("adjustable wheels announce their values and honor intervals and time limits", async (t) => {
  let result;
  const { control } = await mount(t, {
    mode: "time", is24Hour: false,
    defaultValue: new Date(2024, 4, 15, 9, 30),
    minTime: { hour: 9, minute: 30 }, maxTime: { hour: 11, minute: 50 },
    minuteInterval: 15, onChange: (value) => { result = value; },
  });
  const adjust = (label, actionName) =>
    act(() => control(label).props.onAccessibilityAction({ nativeEvent: { actionName } }));
  assert.equal(control("Hours").props.accessibilityRole, "adjustable");
  assert.equal(control("Hours").props.accessibilityValue.text, "09");
  assert.equal(control("Minutes").props.accessibilityValue.text, "30");
  for (const row of control("Minutes").findAllByType("View")) {
    assert.equal(row.props.importantForAccessibility, "no-hide-descendants");
    assert.equal(row.props.accessibilityElementsHidden, true);
  }
  assert.equal(control("AM or PM").props.accessibilityValue.text, "AM");
  assert.equal(control("AM or PM").props.accessibilityState.disabled, true);
  adjust("AM or PM", "increment");
  adjust("Minutes", "decrement");
  assert.deepEqual(scrollOffsets, []);
  adjust("Minutes", "increment");
  adjust("Hours", "increment");
  assert.equal(scrollOffsets.length, 2);
  assert.equal(control("Minutes").props.accessibilityValue.text, "45");
  assert.equal(control("Hours").props.accessibilityValue.text, "10");
  act(() => control("Done").props.onPress());
  assert.equal(result.getHours(), 10);
  assert.equal(result.getMinutes(), 45);
});

test("24-hour wheels omit the period and scale row geometry with system text size", async (t) => {
  const { control, root } = await mount(t, {
    mode: "time",
    defaultValue: new Date(2024, 4, 15, 20, 5),
  }, { fontScale: 2 });
  assert.equal(control("Hours").props.accessibilityValue.text, "20");
  assert.equal(control("Minutes").props.accessibilityValue.text, "05");
  const wheels = root.findAllByType("ScrollView").filter((view) => view.props.accessibilityRole === "adjustable");
  assert.equal(wheels.length, 2);
  assert.equal(wheels[0].props.snapToInterval, 64);
  assert.equal(wheels[0].props.contentContainerStyle.paddingVertical, 184);
});

test("reduced motion updates the wheel deceleration without dismissing the picker", async (t) => {
  const { control } = await mount(t, { mode: "time" });
  assert.equal(control("Hours").props.decelerationRate, 0);
  act(() => onReduceMotionChange(false));
  assert.equal(control("Hours").props.decelerationRate, 0.994);
});

test("Android announces one new minute through its adjustable control", async (t) => {
  const { control } = await mount(t, {
    mode: "time",
    defaultValue: new Date(2024, 4, 15, 9, 30),
    minuteInterval: 5,
  }, { platform: "android" });
  const minute = control("Minutes");
  assert.equal(minute.type, "View");
  const scrollView = minute.findByType("ScrollView");
  assert.equal(scrollView.props.importantForAccessibility, "no-hide-descendants");
  assert.equal(scrollView.props.onAccessibilityAction, undefined);
  act(() => minute.props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
  assert.equal(control("Minutes").props.accessibilityValue.text, "35");
  assert.deepEqual(announcements, ["Minutes, 35"]);
});

test("a looping wheel recenters during the drag and keeps fractional offsets at either edge", async (t) => {
  const { control } = await mount(t, {
    mode: "time", loopTimeWheels: true, minuteInterval: 15, defaultValue: new Date(2024, 4, 15, 9, 0),
  });
  const wheel = () => control("Minutes").props;
  act(() => wheel().onScrollBeginDrag());
  const middle = wheel().contentOffset.y / 32;
  for (const [row, centralRow, value] of [[middle * 2 + 1, middle + 1, "15"], [2, middle + 2, "30"]]) {
    act(() => wheel().onScroll({ nativeEvent: { contentOffset: { y: row * 32 + 3 } } }));
    assert.equal(scrollOffsets.at(-1), centralRow * 32 + 3);
    assert.equal(wheel().accessibilityValue.text, value);
    const selectedLabels = control("Minutes").findAllByType("Text").filter(node => node.props.children === value);
    assert.ok(selectedLabels.length > 1);
    for (const label of selectedLabels) {
      assert.equal(label.props.style.opacity, 1);
      assert.deepEqual(Array.from(label.props.style.transform, transform => Object.entries(transform)), [[["scaleY", 1]]]);
    }
  }
});

test("a fling through hour 19 can coast past 19 again without a scroll command", async (t) => {
  const { control } = await mount(t, { mode: "time", loopTimeWheels: true, defaultValue: new Date(2024, 4, 15, 19) });
  const wheel = () => control("Hours").props;
  const start = wheel().contentOffset.y;
  const event = steps => ({ nativeEvent: { contentOffset: { y: start + steps * 32 } } });
  act(() => {
    wheel().onScrollBeginDrag();
    wheel().onScrollEndDrag(event(2));
    wheel().onMomentumScrollBegin();
  });
  for (const steps of [23, 24, 25, 48, 49]) {
    act(() => wheel().onScroll(event(steps)));
    assert.equal(Number(wheel().accessibilityValue.text), (19 + steps) % 24);
    assert.deepEqual(scrollOffsets, []);
  }
  act(() => wheel().onMomentumScrollEnd(event(49)));
  assert.equal(control("Hours").props.accessibilityValue.text, "20");
});
