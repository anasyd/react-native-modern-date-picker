const { mockAnimated } = require("./support/mock-animated.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");
const React = require("react");

const pickerSource = fs.readFileSync(require.resolve("../dist/index.js"), "utf8");

function renderPicker(props = {}, { platform = "ios", scale = 1, fontScale = 1 } = {}) {
  const haptics = [];
  const stateUpdates = [];
  const exports = {};
  const native = {
    Animated: mockAnimated("ScrollView"),
    I18nManager: { isRTL: false },
    useWindowDimensions: () => ({ height: 320, fontScale, scale }),
    FlatList: "FlatList",
    Modal: "Modal",
    Platform: { OS: platform, select: (options) => options[platform] ?? options.default },
    Pressable: "Pressable",
    ScrollView: "ScrollView",
    StyleSheet: {
      create: (styles) => styles,
      flatten: (styles) => Object.assign({}, ...[styles].flat(Infinity)),
      hairlineWidth: 1,
    },
    Text: "Text",
    TouchableOpacity: "TouchableOpacity",
    View: "View",
  };
  const modules = {
    react: {
      ...React,
      useContext: (context) => context._currentValue,
      useEffect: () => {},
      useMemo: (create) => create(),
      useRef: (current) => ({ current }),
      useState: (initial) => [
        typeof initial === "function" ? initial() : initial,
        (update) => stateUpdates.push(update),
      ],
    },
    "react-native": native,
    "./wheel-interaction": require("../dist/wheel-interaction"),
  };
  vm.runInNewContext(pickerSource, { exports, require: (name) => modules[name] ?? require(`../dist/${name.slice(2)}`) });
  const tree = exports.default({ defaultValue: new Date(2025, 0, 1, 9, 5), onHaptic: (style) => { haptics.push(style); }, ...props });
  return { tree, haptics, stateUpdates };
}

function findAll(node, predicate) {
  if (!React.isValidElement(node)) return [];
  if (typeof node.type === "function") return findAll(node.type(node.props), predicate);
  return [
    ...(predicate(node) ? [node] : []),
    ...React.Children.toArray(node.props.children).flatMap((child) => findAll(child, predicate)),
  ];
}

function style(node) {
  return Object.assign({}, ...[node.props.style].flat());
}

test("short calendar sheets shrink the scrollable body below the header", () => {
  const { tree } = renderPicker();
  const sheet = tree;
  const [header, divider, body] = React.Children.toArray(sheet.props.children);
  assert.ok(header);
  assert.ok(divider);
  assert.equal(style(body).height, 180);
  assert.equal(findAll(body, (node) => node.type === "ScrollView").length, 1);
});

test("compact calendars reduce padding and respect the available body height", () => {
  const { tree } = renderPicker({ compact: true, minBodyHeight: 500, styleSlots: { body: { opacity: 0.8 } } });
  const [header, , body] = React.Children.toArray(tree.props.children);
  assert.equal(style(header).paddingHorizontal, 6);
  assert.equal(style(body).height, 180);
  assert.equal(style(body).opacity, 0.8);
  const capped = renderPicker({ maxBodyHeight: 120 });
  assert.equal(style(React.Children.toArray(capped.tree.props.children)[2]).height, 120);
});

test("time styling applies to the band, columns, and confirmation action", () => {
  const { tree } = renderPicker({
    mode: "time",
    styleSlots: {
      selectionBand: { backgroundColor: "red" },
      timeColumn: { opacity: 0.8 },
      action: { borderWidth: 2 },
    },
  });
  assert.equal(findAll(tree, (node) => style(node).backgroundColor === "red").length, 1);
  assert.equal(findAll(tree, (node) => style(node).opacity === 0.8).length, 2);
  assert.equal(style(findAll(tree, (node) => node.props.accessibilityLabel === "Done")[0]).borderWidth, 2);
});

test("narrow calendars fit the labels and markers within flexible day columns", () => {
  const { tree } = renderPicker();
  const dayCells = findAll(tree, (node) => node.type === "TouchableOpacity" &&
    style(node).flex === 1);
  assert.ok(dayCells.length >= 28);
  for (const cell of dayCells) {
    assert.equal(style(cell).minWidth, 0);
    assert.equal(style(cell.props.children).width, "100%");
    assert.equal(style(cell.props.children).maxWidth, 36);
  }
  const weekdays = findAll(tree, (node) => node.type === "Text" && style(node).minWidth === 0);
  assert.equal(weekdays.length, 7);
  assert.ok(weekdays.every((node) => style(node).flex === 1));
});

test("short and narrow 12-hour sheets can clip outer rows while retaining three flexible wheel columns", () => {
  const { tree } = renderPicker({ mode: "time", is24Hour: false });
  const [viewport] = findAll(tree, (node) => style(node).overflow === "hidden" && style(node).justifyContent === "center");
  assert.equal(style(viewport).justifyContent, "center");
  assert.equal(findAll(viewport, (node) => node.props.accessibilityRole === "adjustable").length, 3);
  const [, hour, separator, minute, period] = React.Children.toArray(viewport.props.children.props.children);
  assert.equal(style(hour).flex, 1);
  assert.equal(style(minute).flex, 1);
  assert.equal(style(separator).marginHorizontal, 4);
  assert.equal(style(period).flex, 0.8);
});

const scroll = (index) => ({ nativeEvent: { contentOffset: { y: index * 32 } } });

test("Android wheels preserve momentum and snap the last minute to a physical pixel", () => {
  const scale = 2.8125;
  const { tree, stateUpdates } = renderPicker({ mode: "time" }, { platform: "android", scale });
  const [, minute] = findAll(tree, (node) => typeof node.props.onScrollBeginDrag === "function");
  const rowPixels = Math.round(32 * scale);
  const offsets = Array.from(minute.props.snapToOffsets);
  assert.equal(minute.props.snapToInterval, undefined);
  assert.equal(minute.props.decelerationRate, 0.99);
  assert.equal(offsets.length, 60);
  assert.ok(Math.abs(offsets[59] * scale - 59 * rowPixels) < 1e-8);
  assert.ok(Math.abs(minute.props.contentOffset.y * scale - 5 * rowPixels) < 1e-8);

  const lastRow = { nativeEvent: { contentOffset: { y: offsets[59] } } };
  minute.props.onScrollBeginDrag(scroll(5));
  minute.props.onScrollEndDrag(scroll(6));
  minute.props.onMomentumScrollBegin();
  minute.props.onMomentumScrollEnd(lastRow);
  assert.equal(stateUpdates.at(-1).getMinutes(), 59);
});

test("a thin selection band compacts Android rows and recalculates snap positions", () => {
  const device = { platform: "android", scale: 2.8125 };
  const baseline = renderPicker({ mode: "time" }, device);
  const thin = renderPicker({
    mode: "time",
    styleSlots: { selectionBand: { height: 24, borderRadius: 12 } },
  }, device);
  const [band] = findAll(thin.tree, (node) => style(node).width === "80%");
  assert.equal(style(band).height, 24);
  assert.equal(style(band).borderRadius, 12);
  const texts = findAll(thin.tree, (node) => node.type === "Text");
  assert.equal(style(texts.find((node) => node.props.children === ":")).fontSize, 18);
  const selected = texts.find((node) => node.props.children === "05");
  const neighbor = texts.find((node) => node.props.children === "06");
  assert.equal(style(selected).fontSize, 16);
  assert.equal(style(neighbor).fontSize, style(selected).fontSize);
  const [position, curvature] = style(selected).transform;
  assert.equal(position.translateY.outputRange[3], 0);
  assert.equal(curvature.scaleY.outputRange[3], 1);
  assert.ok(curvature.scaleY.outputRange[2] >= 0.9);
  assert.ok(curvature.scaleY.outputRange[4] >= 0.9);
  assert.ok(curvature.scaleY.outputRange[0] < curvature.scaleY.outputRange[2]);
  assert.ok(curvature.scaleY.outputRange[6] < curvature.scaleY.outputRange[4]);

  const isWheel = (node) => typeof node.props.onScrollBeginDrag === "function";
  const baselineWheels = findAll(baseline.tree, isWheel);
  const rowHeight = Math.round(28 * device.scale) / device.scale;
  for (const [index, wheel] of findAll(thin.tree, isWheel).entries()) {
    const original = baselineWheels[index];
    assert.ok(style(wheel).height < style(original).height);
    assert.equal(style(wheel).height, rowHeight * 5);
    assert.ok(Math.abs(wheel.props.contentContainerStyle.paddingVertical - rowHeight * 2) < 1e-8);
    assert.deepEqual(Array.from(wheel.props.snapToOffsets),
      Array.from(original.props.snapToOffsets, (_, index) => rowHeight * index));
  }
  const [, minute] = findAll(thin.tree, isWheel);
  assert.equal(minute.props.contentOffset.y, rowHeight * 5);
  const lastRow = { nativeEvent: { contentOffset: { y: rowHeight * 59 } } };
  minute.props.onScrollBeginDrag();
  minute.props.onScrollEndDrag({ nativeEvent: { contentOffset: { y: rowHeight * 6 } } });
  minute.props.onMomentumScrollBegin();
  minute.props.onMomentumScrollEnd(lastRow);
  assert.equal(thin.stateUpdates.at(-1).getMinutes(), 59);
});

test("Android keeps wheel highlights and selections on the same row at different scales", () => {
  for (const scale of [1, 2.625, 2.8125]) {
    for (const fontScale of [1, 1.4, 2]) {
      for (const height of [24, 40, 60]) {
        const { tree, stateUpdates } = renderPicker({
          mode: "time",
          defaultValue: new Date(2025, 0, 1, 9, 58),
          styleSlots: { selectionBand: { height } },
        }, { platform: "android", scale, fontScale });
        const [, minute] = findAll(tree, (node) => typeof node.props.onScrollBeginDrag === "function");
        const offsets = minute.props.snapToOffsets;
        const row = offsets[1];
        const [digit] = findAll(minute, (node) => node.type === "Text" && node.props.children === "58");
        assert.ok(Math.abs(row * scale - Math.round(row * scale)) < 1e-8);
        assert.equal(style(minute).height, 5 * row);
        assert.equal(minute.props.contentOffset.y, offsets[58]);
        assert.equal(style(digit).transform[0].translateY.inputRange[3], offsets[58]);
        assert.ok(style(digit).fontSize * fontScale < height);
        minute.props.onScrollBeginDrag();
        minute.props.onScrollEndDrag({ nativeEvent: { contentOffset: { y: offsets[59] } } });
        assert.equal(stateUpdates.at(-1).getMinutes(), 59);
      }
    }
  }
});

test("hour, minute and period wheels ignore programmatic scrolls and repeated native events", () => {
  const { tree, haptics, stateUpdates } = renderPicker({ mode: "time", is24Hour: false });
  const lists = findAll(tree, (node) => node.props.accessibilityRole === "adjustable");
  for (const [wheel, index] of lists.map((node, column) => [node.props, column === 0 ? 0 : 1])) {
    const count = haptics.length;
    const updates = stateUpdates.length;
    const event = scroll(index);
    wheel.onScroll(event);
    wheel.onMomentumScrollBegin(event);
    wheel.onMomentumScrollEnd(event);
    assert.equal(haptics.length, count);
    assert.equal(stateUpdates.length, updates);

    wheel.onScrollBeginDrag(event);
    wheel.onScroll(event);
    wheel.onScrollEndDrag(event);
    wheel.onMomentumScrollBegin(event);
    wheel.onScroll(event);
    wheel.onMomentumScrollEnd(event);
    wheel.onScroll(event);
    assert.equal(haptics.length, count + 1);
    assert.equal(stateUpdates.length, updates + 1);
  }
});

test("a disabled haptics prop suppresses feedback during user interaction", () => {
  const { tree, haptics } = renderPicker({ mode: "time", haptics: false });
  const [hour] = findAll(tree, (node) => node.props.accessibilityRole === "adjustable");
  hour.props.onScrollBeginDrag(scroll(0));
  hour.props.onScroll(scroll(1));
  assert.deepEqual(haptics, []);
});

test("haptic styles can enable day feedback and disable wheel feedback independently", () => {
  const hapticStyle = { day: "medium", time: false };
  const calendar = renderPicker({ hapticStyle, locale: "en-US" });
  const [day] = findAll(calendar.tree, (node) => node.props.accessibilityLabel === "Thursday, January 2, 2025");
  day.props.onPress();
  assert.deepEqual(calendar.haptics, ["medium"]);

  const wheel = renderPicker({ mode: "time", hapticStyle });
  const [hour] = findAll(wheel.tree, (node) => node.props.accessibilityRole === "adjustable");
  hour.props.onScrollBeginDrag(scroll(0));
  hour.props.onScroll(scroll(1));
  assert.deepEqual(wheel.haptics, []);
  assert.ok(wheel.stateUpdates.length > 0);
});

test("a reset suppresses programmatic momentum and a later gesture can return to a prior value", () => {
  const { createWheelInteraction } = require("../dist/wheel-interaction");
  const wheel = createWheelInteraction();
  wheel.beginDrag(0);
  assert.equal(wheel.accept(1), true);
  wheel.endDrag();
  wheel.beginMomentum();
  assert.equal(wheel.accept(2), true);
  assert.equal(wheel.accept(1), true);
  wheel.reset();
  wheel.beginMomentum();
  assert.equal(wheel.accept(2), false);
  wheel.beginDrag(2);
  assert.equal(wheel.accept(1), true);
});

test("time pill and selected labels use the package theme for solid and custom materials", () => {
  for (const [preset, accent, ink, tint] of [
    ["light", "#123456", "#ffffff", "rgba(18,52,86,0.87)"],
    ["dark", "#dcfbea", "#0f1115", "rgba(220,251,234,0.87)"],
  ]) {
    for (const glass of [false, true]) {
      let appearance;
      const { tree } = renderPicker({
        mode: "time", is24Hour: false, theme: { preset, palette: { accent } },
        renderSelectionBand: glass ? (_, value) => { appearance = value; return null; } : undefined,
      });
      const [band] = findAll(tree, node => style(node).width === "80%");
      assert.equal(style(band).backgroundColor, glass ? "transparent" : accent);
      if (glass) {
        assert.equal(appearance.colorScheme, preset === "dark" ? "light" : "dark");
        assert.equal(appearance.tintColor, tint);
      }
      const selected = findAll(tree, node => node.type === "Text" &&
        (style(node).fontWeight === "600" || node.props.children === ":") &&
        ["09","05","AM",":"].includes(node.props.children));
      assert.equal(selected.length, 4);
      for (const label of selected) assert.equal(style(label).color, ink);
    }
  }
});
