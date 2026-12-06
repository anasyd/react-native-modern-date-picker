const { mockAnimated } = require("./support/mock-animated.cjs");
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const pickerPath = require.resolve('../dist/index.js');
const requireFromPicker = createRequire(pickerPath);
const { test } = require('node:test');

function load(viewMode, { nativeRTL = false, stateUpdates = [] } = {}) {
  const effects = [];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    createContext: (value) => ({ value }),
    useContext: (context) => context.value,
    useMemo: (fn) => fn(),
    useState: (value) => [viewMode && value === "days" ? viewMode : typeof value === "function" ? value() : value, (next) => stateUpdates.push(next)],
    useRef: (value) => ({ current: value }),
    useEffect: (fn) => effects.push(fn),
  };
  const native = {
    Animated: mockAnimated("ScrollView"),
    useWindowDimensions: () => ({ height: 800, fontScale: 1 }),
    ScrollView: 'ScrollView',
    I18nManager: { isRTL: nativeRTL },
    Platform: { OS: 'ios', select: (values) => values.ios },
    StyleSheet: { create: (value) => value, hairlineWidth: 1 },
    View: 'View', Text: 'Text', FlatList: 'FlatList', TouchableOpacity: 'TouchableOpacity',
  };
  const exports = {};
  vm.runInNewContext(readFileSync(pickerPath, 'utf8'), {
    exports, require: (name) => name === 'react' ? React : name === 'react-native' ? native : requireFromPicker(name),
    Date, Intl, setTimeout, clearTimeout,
  });
  return exports;
}
function find(node, type) {
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return find(node.type(node.props), type);
  return [ ...(node.type === type ? [node] : []),
    ...(node.props?.children ?? []).flat(Infinity).flatMap((child) => find(child, type)) ];
}
test('theme keeps a readable requested foreground and supports partial color overrides', () => {
  const { createTheme } = load();
  const theme = createTheme({ preset: 'light', palette: { secondary: '#333333' }, overrides: { colors: { accent: '#ff0000' } } });
  assert.equal(theme.colors.foreground, '#333333');
  assert.equal(theme.colors.accent, '#ff0000');
  assert.equal(typeof theme.colors.surface, 'string');
});
test('autoContrast false preserves the requested foreground', () => {
  const { createTheme } = load();
  assert.equal(createTheme({ palette: { secondary: '#777777' }, options: { autoContrast: false } }).colors.foreground, '#777777');
});
test('time mode preserves hours and minutes from the initial value', () => {
  const { default: Picker } = load();
  const tree = Picker({ mode: 'time', value: new Date(2026, 9, 24, 15, 37), haptics: false });
  const lists = wheels(tree);
  assert.equal(lists[0].props.contentOffset.y / lists[0].props.snapToInterval, 15);
  assert.equal(lists[1].props.contentOffset.y / lists[1].props.snapToInterval, 37);
});
test('maxDate permits time later on its calendar day and intervals never use a negative index', () => {
  const { default: Picker } = load();
  const tree = Picker({ mode: 'time', value: new Date(2026, 9, 24, 15, 37), maxDate: new Date(2026, 9, 24), minuteInterval: 15, haptics: false });
  const lists = wheels(tree);
  assert.equal(lists[0].props.contentOffset.y / lists[0].props.snapToInterval, 15);
  assert.equal(lists[1].props.contentOffset.y / lists[1].props.snapToInterval, 2);
});
test('AM/PM offers only available periods', () => {
  const { default: Picker } = load();
  const tree = Picker({ mode: 'time', value: new Date(2026, 9, 24, 9), is24Hour: false, maxTime: { hour: 11, minute: 0 } });
  assert.equal(wheels(tree)[2].props.accessibilityState.disabled, true);
});

test('a year remains selectable when the entire permitted range is within it', () => {
  const { default: Picker } = load('years');
  const tree = Picker({ value: new Date(2026, 5, 15), minDate: new Date(2026, 5, 1), maxDate: new Date(2026, 5, 30), haptics: false });
  const list = find(tree, 'FlatList')[0];
  assert.equal(list.props.renderItem({ item: 2026 }).props.disabled, false);
  assert.equal(list.props.renderItem({ item: 2025 }).props.disabled, true);
  assert.equal(list.props.getItemLayout(null, 2).offset, 96);
});
test('Done cannot confirm when no interval slot is available', () => {
  const { default: Picker } = load();
  let changes = 0;
  const tree = Picker({ mode: 'time', value: new Date(2026, 9, 24, 21), minTime: { hour: 17, minute: 1 }, maxTime: { hour: 17, minute: 2 }, minuteInterval: 15, haptics: false, onChange: () => changes++ });
  const done = find(tree, 'TouchableOpacity').find((node) => node.props.accessibilityLabel === 'Done');
  assert.equal(done.props.disabled, true);
  done.props.onPress();
  assert.equal(changes, 0);
});

function wheels(tree) {
  return find(tree, 'ScrollView').filter((node) => node.props.accessibilityRole === 'adjustable');
}

function dayButton(tree, date, locale = 'en-US') {
  return find(tree, 'TouchableOpacity').find(
    (node) => node.props.accessibilityLabel === new Intl.DateTimeFormat(locale, { calendar: "gregory", dateStyle: "full" }).format(date),
  );
}

test('a Monday-first January grid includes December spillover and disables it', () => {
  const { default: Picker } = load();
  const tree = Picker({ value: new Date(2026, 0, 1), firstDayOfWeek: 1, haptics: false });
  const days = find(tree, 'TouchableOpacity').filter(
    (node) => node.props.accessibilityState?.selected !== undefined && node.props.style?.[0]?.flex === 1,
  );
  assert.equal(days[0], dayButton(tree, new Date(2025, 11, 29)));
  assert.equal(days[0].props.disabled, true);
  assert.equal(dayButton(tree, new Date(2026, 0, 1)).props.disabled, false);
});

for (const [year, month, count] of [[2024, 1, 29], [2025, 1, 28], [2026, 2, 31]]) {
  test(`the calendar renders every local day for ${year}-${month + 1}`, () => {
    const { default: Picker } = load();
    const tree = Picker({ value: new Date(year, month, 1), haptics: false });
    const enabledDays = find(tree, 'TouchableOpacity').filter(
      (node) => node.props.accessibilityState?.selected !== undefined && node.props.style?.[0]?.flex === 1 && !node.props.disabled,
    );
    assert.equal(enabledDays.length, count);
    for (let day = 1; day <= count; day++) {
      assert.equal(enabledDays[day - 1], dayButton(tree, new Date(year, month, day)));
    }
  });
}

test('a same-day range completes even when the controlled start has a time', () => {
  const { default: Picker } = load();
  const start = new Date(2026, 2, 8, 15, 30);
  const end = new Date(2026, 2, 8);
  const events = [];
  const tree = Picker({
    value: start, range: true, rangeValue: { start, end: null }, haptics: false,
    onRangeChange: (range) => events.push(['range', range.start, range.end]),
    onSelect: (date) => events.push(['select', date]),
  });
  dayButton(tree, end).props.onPress();
  assert.deepEqual(events, [['range', end, end], ['select', end]]);
});

test('an earlier calendar day restarts the range and an out-of-bounds tap is ignored', () => {
  const { default: Picker } = load();
  const start = new Date(2026, 2, 9);
  const minDate = new Date(2026, 2, 8, 15);
  const earlier = new Date(2026, 2, 8);
  const events = [];
  const tree = Picker({
    value: start, range: true, rangeValue: { start, end: null }, minDate, haptics: false,
    onRangeChange: (range) => events.push([range.start, range.end]),
    onSelect: (date) => events.push(date),
  });
  const disabledDay = dayButton(tree, new Date(2026, 2, 7));
  assert.equal(disabledDay.props.disabled, true);
  assert.equal(disabledDay.props.onPress, undefined);
  assert.equal(dayButton(tree, earlier).props.disabled, false);
  dayButton(tree, earlier).props.onPress();
  find(tree, 'TouchableOpacity').find((node) => node.props.accessibilityLabel === 'Clear range').props.onPress();
  assert.deepEqual(events, [[earlier, null], [null, null]]);
});

function weekdayRow(tree) {
  return find(tree, 'View').find((node) => node.props.children.flat().filter((child) => child?.type === 'Text').length === 7);
}

for (const [locale, firstDay, direction] of [
  ['en-US', 0, 'ltr'], ['fr-FR', 1, 'ltr'], ['de-DE', 1, 'ltr'], ['es-ES', 1, 'ltr'],
  ['ja-JP', 0, 'ltr'], ['zh-CN', 1, 'ltr'], ['ur-PK', 0, 'rtl'], ['fa-IR', 6, 'rtl'],
  ['ar-EG', 6, 'rtl'],
]) {
  test(`${locale} localizes the week and keeps headings aligned with the grid`, () => {
    const { default: Picker } = load();
    const tree = Picker({ locale, value: new Date(2026, 0, 1), haptics: false });
    const row = weekdayRow(tree);
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const first = new Date(2025, 11, 28 + (firstDay === 6 ? -1 : firstDay));
    const expected = Array.from({ length: 7 }, (_, i) => weekday.format(new Date(2025, 11, first.getDate() + i)));
    assert.deepEqual(Array.from(row.props.children[0], (cell) => cell.props.children[0]), expected);
    assert.equal(row.props.style[1].direction, direction);
    const firstButton = dayButton(tree, first, locale);
    assert.equal(find(tree, 'View').find((node) => node.props.children[0]?.[0] === firstButton).props.style[1].direction, direction);
  });
}

test('an explicit Sunday overrides a Monday locale for both headings and dates', () => {
  const { default: Picker } = load();
  const tree = Picker({ locale: 'fr-FR', firstDayOfWeek: 0, value: new Date(2026, 0, 1) });
  const sunday = new Date(2025, 11, 28);
  assert.equal(weekdayRow(tree).props.children[0][0].props.children[0], new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(sunday));
  const firstDay = find(tree, 'TouchableOpacity').find((node) => node.props.accessibilityState?.selected !== undefined && node.props.style?.[0]?.flex === 1);
  assert.equal(firstDay, dayButton(tree, sunday, 'fr-FR'));
});

for (const [view, previous, next] of [
  ['days', [2025, 11], [2026, 1]], ['months', [2025, 0], [2027, 0]],
  ['years', [2014, 0], [2038, 0]],
]) {
  test(`RTL ${view} navigation mirrors arrows and preserves chronological actions`, () => {
    const stateUpdates = [];
    const { default: Picker } = load(view, { stateUpdates });
    const tree = Picker({ locale: 'ar-EG', value: new Date(2026, 0, 1), haptics: false });
    const buttons = find(tree, 'TouchableOpacity');
    const previousButton = buttons.find((node) => node.props.accessibilityLabel === 'Previous');
    const nextButton = buttons.find((node) => node.props.accessibilityLabel === 'Next');
    assert.equal(previousButton.props.children[0].props.children[0], '›');
    assert.equal(nextButton.props.children[0].props.children[0], '‹');
    const header = find(tree, 'View').find((node) => node.props.children.includes(previousButton));
    assert.equal(header.props.style[1].direction, 'rtl');
    previousButton.props.onPress();
    nextButton.props.onPress();
    assert.deepEqual(stateUpdates.map((date) => [date.getFullYear(), date.getMonth()]), [previous, next]);
  });
}

test('a locale override controls layout and the native direction applies without one', () => {
  const { default: Picker } = load(undefined, { nativeRTL: true });
  assert.equal(weekdayRow(Picker({})).props.style[1].direction, 'rtl');
  assert.equal(weekdayRow(Picker({ locale: 'en-US' })).props.style[1].direction, 'ltr');
});

test('Persian month names use the Gregorian grid and localized numerals', () => {
  const { default: Picker } = load();
  const date = new Date(2026, 2, 15);
  const tree = Picker({ locale: 'fa-IR', value: date });
  const month = find(tree, 'TouchableOpacity').find((node) => node.props.accessibilityLabel === 'Select month');
  assert.equal(month.props.children[0].props.children[0], new Intl.DateTimeFormat('fa-IR', { calendar: 'gregory', month: 'long' }).format(date));
  assert.equal(find(dayButton(tree, date, 'fa-IR'), 'Text')[0].props.children[0], new Intl.NumberFormat('fa-IR').format(15));
});

test('time wheels localize numeric labels and day periods', () => {
  const { default: Picker } = load();
  const tree = Picker({ mode: 'time', locale: 'ja-JP', is24Hour: false, value: new Date(2026, 0, 1, 9, 5) });
  const [, , periods] = wheels(tree);
  assert.deepEqual(Array.from(find(periods, 'Text'), (node) => node.props.children[0]), ['午前', '午後']);
  const arabic = Picker({ mode: 'time', locale: 'ar-EG', value: new Date(2026, 0, 1, 9, 5) });
  const [, minutes] = wheels(arabic);
  assert.equal(minutes.props.accessibilityValue.text, '٠٥');
});

test('week starts work without Intl.Locale and honor Unicode override tags', () => {
  const exports = {};
  vm.runInNewContext(readFileSync(require.resolve('../dist/localization.js'), 'utf8'), {
    exports, Intl: { DateTimeFormat: Intl.DateTimeFormat },
  });
  const { resolveCalendarLocale } = exports;
  assert.equal(resolveCalendarLocale('ar-EG', undefined, false).weekStart, 6);
  assert.equal(resolveCalendarLocale('dv-MV', undefined, false).weekStart, 5);
  assert.equal(resolveCalendarLocale('en-GB-u-rg-uszzzz', undefined, false).weekStart, 0);
  assert.equal(resolveCalendarLocale('ar-EG-u-fw-tue', undefined, false).weekStart, 2);
});

test('weekStartsOn overrides the locale and firstDayOfWeek takes precedence', () => {
  const { default: Picker } = load();
  const props = { locale: 'en-US', value: new Date(2026, 0, 1), weekStartsOn: 1 };
  assert.equal(weekdayRow(Picker(props)).props.children[0][0].props.children[0], 'Mon');
  assert.equal(weekdayRow(Picker({ ...props, firstDayOfWeek: 0 })).props.children[0][0].props.children[0], 'Sun');
});

test('showOutsideDays hides only adjacent-month dates and keeps their grid space', () => {
  const { default: Picker } = load();
  const first = new Date(2026, 0, 1);
  const props = { value: first, firstDayOfWeek: 0, haptics: false };
  assert.equal(dayButton(Picker(props), new Date(2025, 11, 28)).props.disabled, true);
  const tree = Picker({ ...props, showOutsideDays: false });
  const firstButton = dayButton(tree, first);
  const firstWeek = find(tree, 'View').find((node) => node.props.children[0]?.includes?.(firstButton));
  assert.equal(firstWeek.props.children[0].length, 7);
  assert.equal(firstWeek.props.children[0][4], firstButton);
  assert.equal(firstWeek.props.children[0][0].type, 'View');
  assert.equal(firstButton.props.disabled, false);
  assert.equal(dayButton(tree, new Date(2025, 11, 28)), undefined);
  assert.equal(dayButton(tree, new Date(2026, 1, 1)), undefined);
});
