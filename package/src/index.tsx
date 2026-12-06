// ModernDatePicker.tsx — fully refactored with industry-standard theming
// React Native + TypeScript (drop into your project). No external deps.
//
// Highlights
// - Semantic color tokens (background, surface, foreground, accent, onAccent, ...)
// - Light/Dark presets
// - createTheme({ preset, palette, overrides }) factory
// - ThemeProvider + useTheme() context
// - Component reads only semantic tokens
// - WCAG-ish auto-contrast for onAccent & foreground
// - Back-compat: you can still pass a legacy `theme` with {primary, secondary} and it will be adapted
//
// Usage
// const theme = createTheme({
//   preset: "light",
//   palette: { primary: "#f4f2f2", secondary: "#000", accent: "#2563eb" },
// });
// <ThemeProvider value={theme}>
//   <ModernDatePicker />
// </ThemeProvider>

import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import {
  Animated,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
  FlatList,
  ScrollView,
  useWindowDimensions,
  AccessibilityInfo,
  NativeScrollEvent,
  NativeSyntheticEvent,
  I18nManager,
} from "react-native";
import {
  get24Hour,
  getDisplayHour,
  getLocalTimeSlots,
  getTimeSlots,
  getTimeWheelOptions,
  getWheelIndex,
  nearestTimeSlot,
  TIME_ROW_HEIGHT,
  TIME_WHEEL_HEIGHT,
} from "./time-picker";

import { createWheelInteraction } from "./wheel-interaction";
import { resolveCalendarLocale } from "./localization";

import {
  allowsDate,
  calendarDate,
  initialCalendarDay,
  intersectsDateBounds,
  resolveDateBounds,
  stripTime,
  validCalendarDay,
} from "./dateConstraints";

/*************************
 * THEME TYPES & HELPERS *
 *************************/

export type SemanticColors = {
  background: string; // main sheet bg
  surface: string; // card/body surfaces
  header: string; // header surface
  foreground: string; // primary text color on surfaces
  mutedForeground: string; // subdued text
  border: string; // borders (focus rings can derive from accent)
  divider: string; // hairlines
  accent: string; // selection bg / emphasis
  onAccent: string; // text on top of accent
  disabledForeground: string; // disabled text
};

export type Theme = {
  colorScheme: "light" | "dark";
  colors: SemanticColors;
  radii: { xs: number; sm: number; md: number; lg: number; full: number };
  space: { xs: number; sm: number; md: number; lg: number };
  fontSizes: { xs: number; sm: number; md: number; lg: number };
  shadows: ViewStyle;
};

export type ThemePalette = {
  primary?: string; // surfaces
  secondary?: string; // text/icons
  accent?: string; // selection
};

export type CreateThemeInput = {
  preset?: "light" | "dark";
  palette?: ThemePalette;
  overrides?: Omit<Partial<Theme>, "colors"> & { colors?: Partial<SemanticColors> };
  options?: { contrastThreshold?: number; autoContrast?: boolean };
};


/***********************
 * CONTRAST UTILITIES   *
 ***********************/

function hexToRgb(hex?: string): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  let h = hex.replace(/^#/, "").trim();
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  if (h.length !== 6) return null;
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const int = parseInt(h, 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

function relLuminance({ r, g, b }: { r: number; g: number; b: number }) {
  const chan = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

function contrastRatio(fg: string, bg: string): number {
  const a = hexToRgb(fg);
  const b = hexToRgb(bg);
  if (!a || !b) return 1;
  const l1 = relLuminance(a) + 0.05;
  const l2 = relLuminance(b) + 0.05;
  return l1 > l2 ? l1 / l2 : l2 / l1;
}

function ensureReadable(desiredText: string, bg: string, threshold = 4.5) {
  if (contrastRatio(desiredText, bg) >= threshold) return desiredText;
  const candidates = [desiredText, "#ffffff", "#000000"]; // try intent first
  let best = candidates[0];
  let bestRatio = 0;
  for (const c of candidates) {
    const r = contrastRatio(c, bg);
    if (r > bestRatio) {
      bestRatio = r;
      best = c;
    }
  }
  if (bestRatio >= threshold) return best;
  // force the highest contrast between black/white
  return contrastRatio("#fff", bg) >= contrastRatio("#000", bg)
    ? "#fff"
    : "#000";
}

function withAlpha(hex: string, alpha: number) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${alpha})`;
}

/*********************
 * PRESETS & FACTORY *
 *********************/

const LIGHT: SemanticColors = {
  background: "#ffffff",
  surface: "#ffffff",
  header: "#ffffff",
  foreground: "#111827",
  mutedForeground: "#6B7280",
  border: "#e5e7eb",
  divider: "#e5e7eb",
  accent: "#2563eb",
  onAccent: "#ffffff",
  disabledForeground: "#9CA3AF",
};

const DARK: SemanticColors = {
  background: "#0f1115",
  surface: "#171923",
  header: "#171923",
  foreground: "#e5e7eb",
  mutedForeground: "#9ca3af",
  border: "#232735",
  divider: "#232735",
  accent: "#93c5fd",
  onAccent: "#0f1115",
  disabledForeground: "#6b7280",
};

const DEFAULT_THEME: Theme = {
  colorScheme: "dark",
  colors: DARK,
  radii: { xs: 6, sm: 8, md: 12, lg: 20, full: 9999 },
  space: { xs: 6, sm: 12, md: 16, lg: 20 },
  fontSizes: { xs: 12, sm: 13, md: 15, lg: 18 },
  shadows: Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOpacity: 0.3,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -4 },
    },
    android: { elevation: 18 },
    default: {},
  }) as ViewStyle,
};

export function createTheme(input: CreateThemeInput = {}): Theme {
  const { preset = "dark", palette = {}, overrides = {}, options = {} } = input;

  const baseScheme = preset === "light" ? LIGHT : DARK;
  const primary = palette.primary ?? baseScheme.background; // surfaces
  const secondary = palette.secondary ?? baseScheme.foreground; // text
  const accent = palette.accent ?? baseScheme.accent; // selection

  const threshold = options.contrastThreshold ?? 4.5;
  const autoContrast = options.autoContrast ?? true;

  // Resolve foreground against the actual surface the calendar uses (surface)
  const foreground = autoContrast ? ensureReadable(secondary, primary, threshold) : secondary;

  const resolved: Theme = {
    colorScheme: preset,
    colors: {
      background: primary,
      surface: palette.primary ?? baseScheme.surface,
      header: palette.primary ?? baseScheme.header,
      foreground,
      mutedForeground: withAlpha(foreground, 0.7),
      border: withAlpha(foreground, 0.15),
      divider: withAlpha(foreground, 0.15),
      accent,
      onAccent: autoContrast
        ? ensureReadable(baseScheme.onAccent, accent, threshold)
        : foreground,
      disabledForeground: withAlpha(foreground, 0.4),
    },
    radii: { ...DEFAULT_THEME.radii },
    space: { ...DEFAULT_THEME.space },
    fontSizes: { ...DEFAULT_THEME.fontSizes },
    shadows: { ...DEFAULT_THEME.shadows },
  };

  // Apply overrides (shallow for root, deep for colors)
  const out: Theme = {
    ...resolved,
    ...overrides,
    colors: { ...resolved.colors, ...overrides.colors },
  };

  return out;
}

export function extendTheme(
  base: Theme,
  overrides: Omit<Partial<Theme>, "colors"> & { colors?: Partial<SemanticColors> }
): Theme {
  return {
    ...base,
    ...overrides,
    colors: { ...base.colors, ...overrides.colors },
  };
}

/**********************
 * THEME CONTEXT API  *
 **********************/

const ThemeCtx = React.createContext<Theme>(DEFAULT_THEME);
export const ThemeProvider: React.FC<{
  value: Theme;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
);
export function useTheme(): Theme {
  return useContext(ThemeCtx);
}


/**********************
 * DATE UTILITIES     *
 **********************/

function addMonths(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  return x;
}
function addYears(d: Date, n: number) {
  const x = new Date(d);
  x.setFullYear(x.getFullYear() + n);
  return x;
}
function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function getMonthMatrix(year: number, month: number, firstDayOfWeek: number) {
  const firstOfMonth = calendarDate(year, month, 1);
  const startDay = (firstOfMonth.getDay() - firstDayOfWeek + 7) % 7;
  const daysInMonth = calendarDate(year, month + 1, 0).getDate();
  const cells: { date: Date; inMonth: boolean }[] = [];
  for (let i = 0; i < startDay; i++) {
    cells.push({
      date: calendarDate(year, month, i - startDay + 1),
      inMonth: false,
    });
  }
  for (let d = 1; d <= daysInMonth; d++)
    cells.push({ date: calendarDate(year, month, d), inMonth: true });
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    const nd = new Date(last);
    nd.setDate(nd.getDate() + 1);
    cells.push({ date: nd, inMonth: false });
  }
  const matrix: { date: Date; inMonth: boolean }[][] = [];
  for (let r = 0; r < cells.length; r += 7) matrix.push(cells.slice(r, r + 7));
  return matrix;
}

/**********************
 * COMPONENT PROPS    *
 **********************/

export type PickerView = "days" | "months" | "years" | "time";

export type PickerLabels = {
  selectTime: string;
  done: string;
  clear: string;
  noAvailableTimes: string;
};

export type PickerAccessibilityLabels = {
  previous: string;
  next: string;
  selectMonth: string;
  selectYear: string;
  selectTime: string;
  backToDate: string;
  clearRange: string;
  done: string;
  hours: string;
  minutes: string;
  period: string;
  today: string;
  rangeStart: string;
  rangeEnd: string;
  day: (date: Date, formattedDate: string) => string;
  openMonth: (month: Date, formattedMonth: string) => string;
  openYear: (year: number, formattedYear: string) => string;
};

export type RenderDayProps = {
  date: Date;
  label: string;
  inMonth: boolean;
  disabled: boolean;
  selected: boolean;
  today: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  inRange: boolean;
  defaultContent: React.ReactNode;
};

export type RenderHeaderProps = {
  view: PickerView;
  month: Date;
  monthLabel: string;
  yearLabel: string;
  direction: "ltr" | "rtl";
  goPrevious?: () => void;
  goNext?: () => void;
  setView: (view: PickerView) => void;
  clearRange?: () => void;
  confirmTime?: () => void;
  defaultContent: React.ReactNode;
};

const DEFAULT_LABELS: PickerLabels = {
  selectTime: "Select Time",
  done: "Done",
  clear: "Clear",
  noAvailableTimes: "No available times",
};

const DEFAULT_ACCESSIBILITY_LABELS: PickerAccessibilityLabels = {
  previous: "Previous",
  next: "Next",
  selectMonth: "Select month",
  selectYear: "Select year",
  selectTime: "Select time",
  backToDate: "Back to date",
  clearRange: "Clear range",
  done: "Done",
  hours: "Hours",
  minutes: "Minutes",
  period: "AM or PM",
  today: "Today",
  rangeStart: "Range start",
  rangeEnd: "Range end",
  day: (_, formattedDate) => formattedDate,
  openMonth: (_, formattedMonth) => `Open ${formattedMonth}`,
  openYear: (year) => `Open year ${year}`,
};

function withLabelOverrides<T extends object>(defaults: T, overrides?: Partial<T>): T {
  const labels = { ...defaults };
  for (const key in defaults) {
    const value = overrides?.[key];
    if (value !== undefined) labels[key] = value;
  }
  return labels;
}

export type ModernDatePickerProps = {
  value?: Date | null;
  defaultValue?: Date;
  onChange?: (date: Date) => void;
  onSelect?: (date: Date) => void; // Callback when date/time is selected (can be used to close modal, etc.)
  // Range selection
  range?: boolean;
  rangeValue?: { start: Date | null; end: Date | null };
  onRangeChange?: (range: { start: Date | null; end: Date | null }) => void;
  // Date constraints
  /** Receives a local calendar day. In range mode, applies to endpoints. */
  disabledDate?: (date: Date) => boolean;
  minDate?: Date;
  maxDate?: Date;
  minAge?: number; // Minimum age in years (e.g., 18 for adults only)
  maxAge?: number; // Maximum age in years (e.g., 100)
  // Time constraints
  /** Receives a local date and time for each otherwise available wheel slot. */
  disabledTime?: (date: Date) => boolean;
  minTime?: { hour: number; minute: number }; // Minimum time (e.g., { hour: 9, minute: 0 })
  maxTime?: { hour: number; minute: number }; // Maximum time (e.g., { hour: 17, minute: 30 })
  // Picker mode
  mode?: "date" | "time" | "datetime";
  is24Hour?: boolean;
  minuteInterval?: 1 | 2 | 3 | 4 | 5 | 6 | 10 | 12 | 15 | 20 | 30;
  // Haptic feedback
  haptics?: boolean;
  /** Change or disable feedback for a user interaction. */
  hapticStyle?: Partial<Record<PickerHapticInteraction, PickerHapticStyle | false>>;
  onHaptic?: (intensity: PickerHapticStyle) => void | Promise<void>;
  // Theming: you can pass a resolved Theme or a CreateThemeInput
  theme?: Theme | CreateThemeInput;
  locale?: string;
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  weekStartsOn?: ModernDatePickerProps["firstDayOfWeek"];
  showOutsideDays?: boolean;
  /** Starting view on mount and when the picker mode changes. */
  initialView?: PickerView;
  /** Called after the displayed month changes, with its first local day. */
  onMonthChange?: (month: Date) => void;
  /** Replaces the day button's content while preserving selection and accessibility. */
  renderDay?: (props: RenderDayProps) => React.ReactNode;
  renderHeader?: (props: RenderHeaderProps) => React.ReactNode;
  labels?: Partial<PickerLabels>;
  accessibilityLabels?: Partial<PickerAccessibilityLabels>;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  minBodyHeight?: number;
  maxBodyHeight?: number;
  styleSlots?: PickerStyleSlots;
  selectedDayTextColor?: TextStyle["color"];
  renderCalendarSelection?: (part: "day" | "range" | "endpoint") => React.ReactNode;
  renderSelectionBand?: (borderRadius: number, appearance: { tintColor: string; colorScheme: "light" | "dark" }) => React.ReactNode;
  wheelMomentum?: boolean;
  loopTimeWheels?: boolean;
};

export type PickerStyleSlots = Partial<Record<
  "body" | "header" | "calendar" | "day" | "rangeDay" | "timeColumn" | "selectionBand" | "action",
  StyleProp<ViewStyle>
>>;

export type PickerHapticStyle = "light" | "medium";
export type PickerHapticInteraction = "day" | "month" | "year" | "time";

const defaultHapticStyle: Partial<Record<PickerHapticInteraction, PickerHapticStyle>> = {
  year: "medium",
  time: "light",
};

/**********************
 * MAIN COMPONENT     *
 **********************/

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

function TimeWheel({
  options,
  selected,
  labelFor,
  selectedTextColor,
  theme,
  onSelect,
  style,
  label,
  rowHeight,
  labelScale,
  wheelHeight,
  labelSize,
  reduceMotion,
  loop = false,
}: {
  loop?: boolean;
  label: string;
  rowHeight: number;
  labelScale: number;
  wheelHeight: number;
  labelSize: number;
  reduceMotion: boolean;
  options: number[];
  selected: number;
  labelFor: (option: number) => string;
  selectedTextColor: string;
  theme: Theme;
  onSelect: (option: number) => void;
  style: StyleProp<ViewStyle>;
}) {
  const selectedIndex = options.indexOf(selected);
  const looping = loop && options.length > 1;
  // Leave several screens of travel on both sides so a fast fling can coast across revolutions.
  const bufferRows = looping ? Math.ceil(Math.max(24, 16 * wheelHeight / rowHeight) / options.length) * options.length : 0;
  const rows = useMemo(() => bufferRows ? Array.from(
    { length: options.length + 2 * bufferRows }, (_, index) => options[index % options.length]
  ) : options, [bufferRows, options]);
  const centerIndex = Math.max(0, selectedIndex) + bufferRows;
  const selectedOffset = centerIndex * rowHeight;
  const isAndroid = Platform.OS === "android";
  // Android truncates a snap interval in pixels. Absolute offsets avoid cumulative drift.
  const snapOffsets = useMemo(
    () => isAndroid ? Array.from({ length: rows.length }, (_, index) => index * rowHeight) : undefined,
    [isAndroid, rows.length, rowHeight]
  );
  const initialOffset = useRef({ x: 0, y: selectedOffset });
  const lastOffset = useRef(selectedOffset);
  const lastIndex = useRef(centerIndex);
  const pendingAnnouncement = useRef<number | null>(null);
  const interaction = useRef(createWheelInteraction()).current;
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [scrollOffset] = useState(() => new Animated.Value(selectedOffset));
  const rowProfiles = useMemo(() => Array.from({ length: looping ? 0 : rows.length }, (_, index) => {
    const inputRange = [-3, -2, -1, 0, 1, 2, 3].map((offset) => (index + offset) * rowHeight);
    const project = (outputRange: number[]) =>
      scrollOffset.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
    return {
      opacity: project([0.45, 0.82, 1, 1, 1, 0.82, 0.45]),
      transform: [
        { translateY: project([-0.72, -0.38, -0.08, 0, 0.08, 0.38, 0.72].map((factor) => rowHeight * factor)) },
        { scaleY: project([0.48, 0.78, 0.95, 1, 0.95, 0.78, 0.48]) },
      ],
    };
  }), [looping, rows.length, rowHeight, scrollOffset]);

  useEffect(() => {
    // Selection updates from a drag can render after a newer native scroll event.
    if (interaction.isActive()) return;
    if (looping && lastIndex.current % options.length === selectedIndex) return;
    if (lastIndex.current !== centerIndex || lastOffset.current !== selectedOffset) {
      lastOffset.current = selectedOffset;
      lastIndex.current = centerIndex;
      scrollOffset.setValue(selectedOffset);
      scrollRef.current?.scrollTo({ y: selectedOffset, animated: false });
    }
  }, [interaction, scrollOffset, selectedOffset, centerIndex, looping, options.length, selectedIndex]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>, allowRecenter = true) => {
    if (!interaction.isActive()) return;
    const offset = event.nativeEvent.contentOffset.y;
    const index = getWheelIndex(offset, rows.length, rowHeight);
    if (index < 0) return;
    const logicalIndex = index % options.length;
    lastIndex.current = index;
    lastOffset.current = offset;
    const visibleMargin = Math.ceil(wheelHeight / rowHeight / 2) + 1;
    if (looping && allowRecenter && interaction.isDragging() && (index < visibleMargin || index >= rows.length - visibleMargin)) {
      // Move to identical rows before the end becomes visible, even with the finger down.
      lastIndex.current = bufferRows + logicalIndex;
      lastOffset.current = offset + (lastIndex.current - index) * rowHeight;
      scrollRef.current?.scrollTo({ y: lastOffset.current, animated: false });
    }
    if (interaction.accept(logicalIndex)) onSelect(options[logicalIndex]);
  };
  const scrollListener = useRef(handleScroll);
  useEffect(() => { scrollListener.current = handleScroll; });
  const animatedScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollOffset } } }],
    {
      useNativeDriver: true,
      listener: (event) => scrollListener.current(event as NativeSyntheticEvent<NativeScrollEvent>),
    }
  ), [scrollOffset]);

  useEffect(() => {
    if (pendingAnnouncement.current !== selected) return;
    pendingAnnouncement.current = null;
    AccessibilityInfo.announceForAccessibility(`${label}, ${labelFor(selected)}`);
  }, [label, labelFor, selected]);

  const accessibilityProps = {
    accessible: true,
    accessibilityRole: "adjustable" as const,
    accessibilityLabel: label,
    accessibilityValue: { text: labelFor(selected) },
    accessibilityState: { disabled: options.length < 2 },
    accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
    onAccessibilityAction: ({ nativeEvent }: NativeSyntheticEvent<{ actionName: string }>) => {
      const step = nativeEvent.actionName === "increment" ? 1 : nativeEvent.actionName === "decrement" ? -1 : 0;
      const index = looping ? (selectedIndex + step + options.length) % options.length : selectedIndex + step;
      if (step === 0 || options[index] === undefined) return;
      const next = options[index];
      if (isAndroid) pendingAnnouncement.current = next;
      onSelect(next);
    },
  };

  const wheel = (
    <Animated.ScrollView
      ref={scrollRef}
      style={style}
      {...(isAndroid ? { importantForAccessibility: "no-hide-descendants" as const } : accessibilityProps)}
      contentContainerStyle={{ paddingVertical: (wheelHeight - rowHeight) / 2 }}
      contentOffset={initialOffset.current}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      snapToOffsets={snapOffsets}
      snapToInterval={isAndroid ? undefined : rowHeight}
      snapToAlignment={isAndroid ? undefined : "start"}
      decelerationRate={reduceMotion ? 0 : isAndroid ? 0.99 : 0.994}
      overScrollMode="never"
      scrollEventThrottle={16}
      onScrollBeginDrag={() => interaction.beginDrag(lastIndex.current % options.length)}
      onScrollEndDrag={(event) => {
        handleScroll(event, false);
        interaction.endDrag();
      }}
      onMomentumScrollBegin={() => interaction.beginMomentum()}
      onMomentumScrollEnd={(event) => {
        handleScroll(event, false);
        interaction.reset();
        if (looping) {
          const centered = bufferRows + lastIndex.current % options.length;
          if (centered !== lastIndex.current || lastOffset.current !== centered * rowHeight) {
            lastIndex.current = centered;
            lastOffset.current = centered * rowHeight;
            scrollOffset.setValue(lastOffset.current);
            scrollRef.current?.scrollTo({ y: lastOffset.current, animated: false });
          }
        }
      }}
      onScroll={looping ? handleScroll : animatedScroll}
      nestedScrollEnabled
    >
      {rows.map((option, index) => {
        // Repeated rows must look identical when the native scroll view recenters.
        // Keep each label in its own row and derive its curvature from the logical value.
        const distance = Math.abs(index % options.length - selectedIndex);
        const steps = Math.min(distance, options.length - distance, 3);
        const profile = looping ? {
          opacity: [1, 1, 0.82, 0.45][steps],
          transform: [{ scaleY: [1, 0.95, 0.78, 0.48][steps] }],
        } : rowProfiles[index];
        return (
          <View
            key={index}
            style={[styles.timeItem, { height: rowHeight }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Animated.Text
              style={{
                color: option === selected ? selectedTextColor : theme.colors.mutedForeground,
                fontSize: labelSize * labelScale,
                fontWeight: option === selected ? "600" : "400",
                fontVariant: ["tabular-nums"],
                ...profile,
              }}
            >
              {labelFor(option)}
            </Animated.Text>
          </View>
        );
      })}
    </Animated.ScrollView>
  );

  // A native Android ScrollView also responds to TalkBack's scroll actions.
  // Keep the adjustable control separate so each action changes only one slot.
  return isAndroid ? <View style={styles.timeList} {...accessibilityProps}>{wheel}</View> : wheel;
}

const ModernDatePicker: React.FC<ModernDatePickerProps> = ({
  value,
  defaultValue,
  onChange,
  onSelect,
  range,
  rangeValue,
  onRangeChange,
  minDate,
  disabledDate,
  maxDate,
  minAge,
  maxAge,
  minTime,
  disabledTime,
  maxTime,
  mode = "date",
  is24Hour = true,
  minuteInterval = 1,
  haptics = true,
  hapticStyle,
  onHaptic,
  theme,
  locale,
  firstDayOfWeek,
  weekStartsOn,
  showOutsideDays = true,
  initialView,
  onMonthChange,
  renderDay,
  renderHeader,
  labels: labelOverrides,
  accessibilityLabels,
  testID,
  style,
  compact = false,
  minBodyHeight,
  maxBodyHeight,
  styleSlots,
  selectedDayTextColor,
  renderCalendarSelection,
  renderSelectionBand,
  wheelMomentum = true,
  loopTimeWheels = false,
}) => {
  // Resolve THEME: prefer context, then create from prop, else default
  const ctx = useTheme();
  const THEME: Theme = useMemo(() => {
    if (!theme) return ctx || DEFAULT_THEME;

    // If it's already a Theme (has colors.foreground and colorScheme), trust it
    const maybeTheme = theme as Theme;
    if (
      (maybeTheme as any)?.colors?.foreground &&
      (maybeTheme as any)?.colorScheme
    ) {
      return extendTheme(ctx, maybeTheme);
    }

    // Otherwise treat as CreateThemeInput
    const created = createTheme(theme as CreateThemeInput);
    return extendTheme(ctx, created);
  }, [theme, ctx]);

  const labels = withLabelOverrides(DEFAULT_LABELS, labelOverrides);
  const a11y = withLabelOverrides({
    ...DEFAULT_ACCESSIBILITY_LABELS,
    done: labels.done,
    selectTime: labelOverrides?.selectTime ?? DEFAULT_ACCESSIBILITY_LABELS.selectTime,
  }, accessibilityLabels);
  const now = new Date();
  const today = stripTime(now);
  const bounds = resolveDateBounds(today, minDate, maxDate, minAge, maxAge);
  const isDateAllowed = (date: Date) =>
    allowsDate(date, bounds) && !disabledDate?.(stripTime(date));
  const [uncontrolledValue, setUncontrolledValue] = useState<Date | null>(() => defaultValue ?? null);
  const [uncontrolledRange, setUncontrolledRange] =
    useState<NonNullable<ModernDatePickerProps["rangeValue"]>>({ start: null, end: null });
  const rangeSelection = rangeValue ?? uncontrolledRange;
  const startDate = validCalendarDay(rangeSelection.start);
  const endDate = validCalendarDay(rangeSelection.end);
  const committedValue = value === undefined ? uncontrolledValue : value;
  const committedDay = initialCalendarDay(today, bounds, committedValue);
  const committed = new Date(committedDay);
  const [initialClock] = useState(() => new Date());
  const clock = committedValue && validCalendarDay(committedValue) ? committedValue : initialClock;
  if (mode !== "date") committed.setHours(clock.getHours(), clock.getMinutes());

  const pickerMode = range ? "date" : mode;
  const supportsView = (view: PickerView) =>
    pickerMode === "datetime" || (pickerMode === "time" ? view === "time" : view !== "time");
  const startingView = initialView && supportsView(initialView)
    ? initialView
    : pickerMode === "time" ? "time" : "days";
  const [viewMode, setViewMode] = useState<PickerView>(startingView);
  const [draft, setDraft] = useState<Date | null>(null);
  const committedTime = committed.getTime();
  const [session, setSession] = useState({ pickerMode, committedTime, range });
  const viewChanged = session.pickerMode !== pickerMode || session.range !== range;
  if (viewChanged || session.committedTime !== committedTime) {
    setSession({ pickerMode, committedTime, range });
    setDraft(null);
    if (viewChanged) setViewMode(startingView);
  }
  const selected = draft ?? committed;
  const anchor = (range && (startDate ?? endDate)) || committedDay;
  const anchorTime = anchor.getTime();
  const [cursor, setCursor] = useState(() => calendarDate(anchor.getFullYear(), anchor.getMonth(), 1));
  useEffect(() => {
    const day = new Date(anchorTime);
    setCursor(calendarDate(day.getFullYear(), day.getMonth(), 1));
  }, [anchorTime, pickerMode]);

  const cursorYear = cursor.getFullYear();
  const cursorMonth = cursor.getMonth();
  const monthIndex = cursorYear * 12 + cursorMonth;
  const previousMonth = useRef(monthIndex);
  useEffect(() => {
    if (previousMonth.current === monthIndex) return;
    previousMonth.current = monthIndex;
    onMonthChange?.(calendarDate(cursorYear, cursorMonth, 1));
  }, [cursorYear, cursorMonth, monthIndex, onMonthChange]);

  const selectedDay = stripTime(selected).getTime();
  const startsToday = validCalendarDay(minDate)?.getTime() === today.getTime() && selectedDay === today.getTime();
  const earliestMinute = startsToday ? now.getHours() * 60 + now.getMinutes() : 0;
  const timeSlots = useMemo(() => {
    const day = new Date(selectedDay);
    if (pickerMode === "date" || !isDateAllowed(day)) return [];
    const slots = getTimeSlots(minuteInterval, minTime, maxTime);
    return getLocalTimeSlots(slots.filter((slot) => slot >= earliestMinute), day, disabledTime);
  }, [pickerMode, selectedDay, bounds.min?.getTime(), bounds.max?.getTime(), minuteInterval, minTime, maxTime, earliestMinute, disabledDate, disabledTime]);
  const selectedTime = nearestTimeSlot(timeSlots, selected.getHours() * 60 + selected.getMinutes());
  const selectedHour = selectedTime === null ? selected.getHours() : Math.floor(selectedTime / 60);
  const selectedMinute = selectedTime === null ? selected.getMinutes() : selectedTime % 60;
  const yearListRef = useRef<FlatList>(null);
  const { height: windowHeight, fontScale, scale = 1 } = useWindowDimensions();
  const horizontalPadding = compact ? THEME.space.xs : THEME.space.md;
  const availableHeight = Math.max(64, windowHeight - 140);
  const defaultMaxHeight = viewMode === "time" ? TIME_WHEEL_HEIGHT * Math.max(1, fontScale) : compact ? 304 : 360;
  const maxHeight = maxBodyHeight && Number.isFinite(maxBodyHeight) && maxBodyHeight > 0
    ? maxBodyHeight
    : defaultMaxHeight;
  const minHeight = minBodyHeight && Number.isFinite(minBodyHeight) && minBodyHeight > 0
    ? Math.min(minBodyHeight, availableHeight)
    : 0;
  const bodyHeight = Math.max(minHeight, Math.min(maxHeight, availableHeight));
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduceMotion(enabled);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  const triggerHaptic = (interaction: PickerHapticInteraction) => {
    const intensity = hapticStyle?.[interaction] ?? defaultHapticStyle[interaction];
    if (!haptics || !onHaptic || !intensity) return;
    try {
      void Promise.resolve(onHaptic(intensity)).catch(() => {});
    } catch {
      // Feedback failures should not interrupt selection.
    }
  };

  useEffect(() => {
    if (viewMode !== "years") return;
    const timer = setTimeout(() => {
      yearListRef.current?.scrollToIndex({ index: 60, animated: false, viewPosition: 0.5 });
    }, 50);
    return () => clearTimeout(timer);
  }, [viewMode, cursorYear]);

  const { weekStart, direction } = useMemo(
    () => resolveCalendarLocale(locale, firstDayOfWeek ?? weekStartsOn, I18nManager?.isRTL ?? false),
    [locale, firstDayOfWeek, weekStartsOn, I18nManager?.isRTL]
  );
  const rtl = direction === "rtl";
  const calendarDirection = useMemo<ViewStyle>(() => ({ direction }), [direction]);

  const { monthNames, orderedWeekdays, number, paddedNumber, dayPeriods, timeLabel } =
    useMemo(() => {
      const dateOptions = { calendar: "gregory", timeZone: "UTC" } as const;
      const month = new Intl.DateTimeFormat(locale || undefined, { ...dateOptions, month: "long" });
      const weekday = new Intl.DateTimeFormat(locale || undefined, { ...dateOptions, weekday: "short" });
      const number = new Intl.NumberFormat(locale || undefined, { useGrouping: false });
      const paddedNumber = new Intl.NumberFormat(locale || undefined, {
        useGrouping: false,
        minimumIntegerDigits: 2,
      });
      const timeOptions = { timeZone: "UTC", hour: "2-digit", minute: "2-digit" } as const;
      const displayTimeOptions = { ...timeOptions, hourCycle: is24Hour ? "h23" : "h12" };
      const time = new Intl.DateTimeFormat(locale || undefined, displayTimeOptions);
      const period = new Intl.DateTimeFormat(locale || undefined, { ...timeOptions, hour12: true });
      const timeAt = (hour: number, minute = 0) => new Date(Date.UTC(2020, 0, 1, hour, minute));

      return {
        monthNames: Array.from({ length: 12 }, (_, m) => month.format(new Date(Date.UTC(2020, m, 1)))),
        orderedWeekdays: DAYS.map((d) => weekday.format(new Date(Date.UTC(2020, 10, 1 + (d + weekStart) % 7)))),
        number,
        paddedNumber,
        dayPeriods: [0, 12].map((hour, index) =>
          period.formatToParts?.(timeAt(hour)).find((part) => part.type === "dayPeriod")?.value ??
          (index === 0 ? "AM" : "PM")
        ),
        timeLabel: (hour: number, minute: number) => time.format(timeAt(hour, minute)),
      };
    }, [locale, weekStart, is24Hour]);

  const matrix = useMemo(
    () => getMonthMatrix(cursor.getFullYear(), cursor.getMonth(), weekStart),
    [cursor, weekStart]
  );

  const commitValue = (date: Date) => {
    if (value === undefined) setUncontrolledValue(new Date(date));
    onChange?.(date);
    onSelect?.(date);
  };

  const commitRange = (next: NonNullable<ModernDatePickerProps["rangeValue"]>) => {
    if (rangeValue === undefined) {
      setUncontrolledRange({
        start: next.start && new Date(next.start),
        end: next.end && new Date(next.end),
      });
    }
    onRangeChange?.(next);
  };

  const handleSelect = (date: Date) => {
    if (!isDateAllowed(date)) return;
    triggerHaptic("day");
    if (range) {
      if (startDate && !endDate && isDateAllowed(startDate) && date >= startDate) {
        commitRange({ start: startDate, end: date });
        onSelect?.(date);
      } else {
        commitRange({ start: date, end: null });
      }
    } else if (pickerMode === "date") {
      commitValue(date);
    } else {
      const next = new Date(date);
      next.setHours(selectedHour, selectedMinute, 0, 0);
      setDraft(next);
      setViewMode("time");
    }
  };

  const handleClearRange = () => commitRange({ start: null, end: null });
  const goPrev = () =>
    setCursor(
      viewMode === "days"
        ? addMonths(cursor, -1)
        : viewMode === "months"
        ? addYears(cursor, -1)
        : addYears(cursor, -12)
    );
  const goNext = () =>
    setCursor(
      viewMode === "days"
        ? addMonths(cursor, 1)
        : viewMode === "months"
        ? addYears(cursor, 1)
        : addYears(cursor, 12)
    );

  const confirmTime = selectedTime === null ? undefined : () => {
    const finalDate = new Date(selected);
    finalDate.setHours(selectedHour, selectedMinute, 0, 0);
    commitValue(finalDate);
  };

  const renderDefaultHeader = () => {
    if (viewMode === "time") {
      return (
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: THEME.space.sm,
              backgroundColor: THEME.colors.header,
            },
            styleSlots?.header,
          ]}
        >
          <View style={[styles.timeHeader, calendarDirection]}>
            {pickerMode === "datetime" && (
              <TouchableOpacity
                onPress={() => setViewMode("days")}
                accessibilityRole="button"
                accessibilityLabel={a11y.backToDate}
                style={styles.backButton}
              >
                <Text style={[styles.chev, { color: THEME.colors.foreground }]}>
                  {rtl ? "›" : "‹"}
                </Text>
              </TouchableOpacity>
            )}
            <Text
              style={[
                styles.monthText,
                {
                  color: THEME.colors.foreground,
                  fontSize: THEME.fontSizes.lg,
                  textAlign: "center",
                  flex: 1,
                },
              ]}
            >
              {labels.selectTime}
            </Text>
            {pickerMode !== "date" && (
              <TouchableOpacity
                onPress={() => confirmTime?.()}
                accessibilityRole="button"
                disabled={selectedTime === null}
                accessibilityState={{ disabled: selectedTime === null }}
                accessibilityLabel={a11y.done}
                style={[styles.doneButton, styleSlots?.action]}
              >
                <Text style={[styles.doneText, { color: THEME.colors.accent }]}>
                  {labels.done}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      );
    }

    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const monthLabel = monthNames[month];
    return (
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: THEME.space.sm,
            backgroundColor: THEME.colors.header,
          },
          styleSlots?.header,
        ]}
      >
        <TouchableOpacity
          onPress={() => setViewMode("years")}
          accessibilityRole="button"
          accessibilityLabel={a11y.selectYear}
        >
          <Text
            style={[
              styles.yearText,
              {
                color: THEME.colors.mutedForeground,
                fontSize: THEME.fontSizes.sm,
              },
            ]}
          >
            {number.format(year)}
          </Text>
        </TouchableOpacity>
        <View style={[styles.headerRow, calendarDirection]}>
          <TouchableOpacity
            onPress={goPrev}
            accessibilityRole="button"
            accessibilityLabel={a11y.previous}
          >
            <Text style={[styles.chev, { color: THEME.colors.foreground }]}>
              {rtl ? "›" : "‹"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setViewMode(viewMode === "days" ? "months" : "days")}
            accessibilityRole="button"
            accessibilityLabel={a11y.selectMonth}
            style={styles.headerCenter}
          >
            <Text
              style={[
                styles.monthText,
                {
                  color: THEME.colors.foreground,
                  fontSize: THEME.fontSizes.lg,
                },
              ]}
            >
              {monthLabel}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={goNext}
            accessibilityRole="button"
            accessibilityLabel={a11y.next}
          >
            <Text style={[styles.chev, { color: THEME.colors.foreground }]}>
              {rtl ? "‹" : "›"}
            </Text>
          </TouchableOpacity>
        </View>
        {range && (startDate || endDate) && (
          <TouchableOpacity
            onPress={handleClearRange}
            style={[styles.clearButton, styleSlots?.action]}
            accessibilityRole="button"
            accessibilityLabel={a11y.clearRange}
          >
            <Text style={[styles.clearButtonText, { color: THEME.colors.accent }]}>
              {labels.clear}
            </Text>
          </TouchableOpacity>
        )}
        {pickerMode === "datetime" && viewMode === "days" && (
          <TouchableOpacity
            onPress={() => setViewMode("time")}
            style={[styles.timeToggle, styleSlots?.action]}
            accessibilityRole="button"
            accessibilityLabel={a11y.selectTime}
          >
            <Text
              style={[styles.timeToggleText, { color: THEME.colors.accent }]}
            >
              {timeLabel(selectedHour, selectedMinute)}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const dayFormatter = useMemo(() => {
    const options = { calendar: "gregory", weekday: "long", year: "numeric", month: "long", day: "numeric" } as const;
    return new Intl.DateTimeFormat(locale || undefined, options);
  }, [locale]);
  const renderDays = () => {
    const rangeStartTime = startDate?.getTime();
    const rangeEndTime = endDate?.getTime();
    const showRangeFill = range && rangeStartTime !== undefined &&
      rangeEndTime !== undefined && rangeStartTime < rangeEndTime;
    const rangeFillColor = withAlpha(THEME.colors.accent, 0.2);

    const isDateInRange = (date: Date) => {
      if (rangeStartTime === undefined || rangeEndTime === undefined) return false;
      const time = stripTime(date).getTime();
      return time > rangeStartTime && time < rangeEndTime;
    };

    return (
      <View
        style={[{
          paddingHorizontal: horizontalPadding,
          paddingBottom: THEME.space.md,
        }, styleSlots?.calendar]}
      >
        <View style={[styles.weekRow, calendarDirection]}>
          {orderedWeekdays.map((w: string, i: number) => (
            <Text
              key={i}
              style={[styles.weekLabel, { color: THEME.colors.mutedForeground }]}
            >
              {w}
            </Text>
          ))}
        </View>
        {matrix.map((row, r) => {
          const filledDays = showRangeFill ? row.flatMap((cell, index) => {
            const time = cell.date.getTime();
            return (cell.inMonth || showOutsideDays) && time >= rangeStartTime && time <= rangeEndTime
              ? [{ time, index }]
              : [];
          }) : [];
          const first = filledDays[0];
          const last = filledDays[filledDays.length - 1];
          const start = first && first.index + (!renderCalendarSelection && first.time === rangeStartTime ? 0.5 : 0);
          const end = last && last.index + (!renderCalendarSelection && last.time === rangeEndTime ? 0.5 : 1);
          const days = row.map((cell, c) => {
            if (!cell.inMonth && !showOutsideDays) {
              return <View key={c} style={styles.dayCell} />;
            }

            const disabled = !cell.inMonth || !isDateAllowed(cell.date);
            const isCurrent = !disabled && !range && value !== null && isSameDay(cell.date, selected);
            const isToday = isSameDay(cell.date, today);
            const isStartDate = range && startDate && isSameDay(cell.date, startDate);
            const isEndDate = range && endDate && isSameDay(cell.date, endDate);
            const inRange = range && isDateInRange(cell.date);

            const dayStyles: ViewStyle = {
              borderRadius: THEME.radii.full,
              borderWidth: isToday && !isCurrent ? 1 : 0,
              borderColor: THEME.colors.accent,
              backgroundColor: (isCurrent || isStartDate || isEndDate) && !renderCalendarSelection ? THEME.colors.accent : "transparent",
            };
            const txtStyles: TextStyle = {
              color: isCurrent || isStartDate || isEndDate
                ? selectedDayTextColor ?? (renderCalendarSelection ? THEME.colors.foreground : THEME.colors.onAccent)
                : disabled
                ? THEME.colors.disabledForeground
                : inRange
                ? (renderCalendarSelection ? selectedDayTextColor ?? THEME.colors.foreground : THEME.colors.accent)
                : THEME.colors.foreground,
              fontSize: THEME.fontSizes.md,
            };
            const daySelected = Boolean(isCurrent || isStartDate || isEndDate || inRange);
            const label = number.format(cell.date.getDate());
            const defaultContent = (
              <View style={[styles.dayPill, dayStyles, styleSlots?.day, inRange && styleSlots?.rangeDay]}>
                {(isCurrent || isStartDate || isEndDate) && renderCalendarSelection?.(showRangeFill && (isStartDate || isEndDate) ? "endpoint" : "day")}
                <Text style={[styles.dayText, txtStyles]}>{label}</Text>
              </View>
            );
            return (
              <TouchableOpacity
                key={c}
                style={[styles.dayCell, { paddingVertical: 3 }]}
                disabled={disabled}
                onPress={disabled ? undefined : () => handleSelect(stripTime(cell.date))}
                accessibilityRole="button"
                accessibilityLabel={a11y.day(stripTime(cell.date), dayFormatter.format(cell.date))}
                accessibilityState={{ disabled, selected: daySelected }}
                accessibilityHint={[
                  isToday && a11y.today,
                  isStartDate && a11y.rangeStart,
                  isEndDate && a11y.rangeEnd,
                ].filter(Boolean).join(", ") || undefined}
              >
                {renderDay ? renderDay({
                  date: stripTime(cell.date),
                  label,
                  inMonth: cell.inMonth,
                  disabled,
                  selected: daySelected,
                  today: isToday,
                  rangeStart: Boolean(isStartDate),
                  rangeEnd: Boolean(isEndDate),
                  inRange: Boolean(inRange),
                  defaultContent,
                }) : defaultContent}
              </TouchableOpacity>
            );
          });
          if (start !== undefined && end !== undefined) {
            days.unshift(
              <View
                key="range"
                pointerEvents="none"
                style={[styles.rangeFill, {
                  start: `${start / row.length * 100}%`,
                  end: `${(row.length - end) / row.length * 100}%`,
                  backgroundColor: renderCalendarSelection ? "transparent" : rangeFillColor,
                }]}
              >
                {renderCalendarSelection?.("range")}
              </View>
            );
          }
          return <View key={r} style={[styles.weekRow, calendarDirection]}>{days}</View>;
        })}
      </View>
    );
  };

  const renderMonths = () => {
    const months = monthNames.map((name: string, idx: number) => ({
      name,
      idx,
    }));
    return (
      <View
        style={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: THEME.space.md,
        }}
      >
        <View style={[styles.monthGrid, calendarDirection]}>
          {months.map((m) => {
            const year = cursor.getFullYear();
            const selectable = intersectsDateBounds(
              calendarDate(year, m.idx, 1),
              calendarDate(year, m.idx + 1, 0),
              bounds
            );
            const isCurrent =
              m.idx === (selected as Date).getMonth() &&
              cursor.getFullYear() === (selected as Date).getFullYear();
            return (
              <TouchableOpacity
                key={m.idx}
                style={[styles.monthCell, { borderRadius: THEME.radii.sm }]}
                disabled={!selectable}
                onPress={() => {
                  triggerHaptic("month");
                  setCursor(calendarDate(year, m.idx, 1));
                  setViewMode("days");
                }}
                accessibilityRole="button"
                accessibilityLabel={a11y.openMonth(calendarDate(year, m.idx, 1), m.name)}
                accessibilityState={{ disabled: !selectable, selected: isCurrent }}
              >
                <View
                  style={[
                    styles.monthChip,
                    {
                      backgroundColor: isCurrent
                        ? THEME.colors.accent
                        : THEME.colors.surface,
                      borderRadius: isCurrent ? THEME.radii.md : THEME.radii.sm,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isCurrent
                        ? THEME.colors.onAccent
                        : THEME.colors.foreground,
                    }}
                  >
                    {m.name}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderYears = () => {
    const years = Array.from({ length: 121 }, (_, index) => cursorYear + index - 60);

    const item = ({ item: y }: { item: number }) => {
      const inRange = intersectsDateBounds(
        calendarDate(y, 0, 1),
        calendarDate(y, 11, 31),
        bounds
      );
      const isCurrent = y === (selected as Date).getFullYear();
      return (
        <TouchableOpacity
          disabled={!inRange}
          onPress={inRange ? () => {
            triggerHaptic("year");
            setCursor(calendarDate(y, cursor.getMonth(), 1));
            setViewMode("months");
          } : undefined}
          style={[
            styles.yearRow,
            {
              backgroundColor: isCurrent ? THEME.colors.accent : "transparent",
              borderRadius: THEME.radii.sm,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={a11y.openYear(y, number.format(y))}
          accessibilityState={{ disabled: !inRange, selected: isCurrent }}
        >
          <Text
            style={{
              color: isCurrent
                ? THEME.colors.onAccent
                : inRange
                ? THEME.colors.foreground
                : THEME.colors.disabledForeground,
              fontSize: THEME.fontSizes.md,
            }}
          >
            {number.format(y)}
          </Text>
        </TouchableOpacity>
      );
    };

    return (
      <View style={{ maxHeight: 320, paddingVertical: 20 }}>
        <FlatList
          ref={yearListRef}
          data={years}
          keyExtractor={(y: number) => String(y)}
          getItemLayout={(_, index: number) => ({
            length: 48,
            offset: 48 * index,
            index,
          })}
          renderItem={item}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 20 }}
        />
      </View>
    );
  };

  const renderTimePicker = () => {
    if (selectedTime === null) {
      return (
        <View style={styles.timePickerContainer}>
          <Text style={{ color: THEME.colors.mutedForeground }}>{labels.noAvailableTimes}</Text>
        </View>
      );
    }

    const textScale = Math.max(1, fontScale);
    const bandStyle = styleSlots?.selectionBand;
    const band = bandStyle ? StyleSheet.flatten(bandStyle) : undefined;
    const bandHeight = band?.height;
    const selectedTextColor = typeof band?.backgroundColor === "string" && hexToRgb(band.backgroundColor)
      ? ensureReadable(THEME.colors.onAccent, band.backgroundColor)
      : THEME.colors.onAccent;
    const numericBandHeight = typeof bandHeight === "number" && bandHeight > 0 && Number.isFinite(bandHeight)
      ? bandHeight
      : undefined;
    const defaultRowHeight = TIME_ROW_HEIGHT * textScale;
    const rowSize = numericBandHeight === undefined
      ? defaultRowHeight
      : Math.min(60 * textScale, numericBandHeight + 4 * textScale);
    const rowHeight = Math.round(rowSize * scale) / scale;
    const wheelHeight = numericBandHeight === undefined ? TIME_WHEEL_HEIGHT * textScale : rowHeight * 5;
    const labelSize = numericBandHeight === undefined ? 23.5 : 32;
    const labelScale = numericBandHeight === undefined
      ? 1
      : Math.min(1, numericBandHeight / (48 * textScale));
    const columnWidth = Math.max(48, 64 * labelScale) * textScale;
    const hour = selectedHour;
    const minute = selectedMinute;
    const { hours, minutes, periods } = getTimeWheelOptions(timeSlots, selectedTime, is24Hour);

    const selectTime = (slot: number | null) => {
      if (slot === null) return;
      const next = new Date(selected);
      next.setHours(Math.floor(slot / 60), slot % 60, 0, 0);
      setDraft(next);
      triggerHaptic("time");
    };
    const formatNumber = (number: number) => paddedNumber.format(number);

    return (
      <View style={styles.timeViewport}>
        <View style={[styles.timePickerContainer, { height: wheelHeight, width: "100%", maxWidth: 320 * textScale, alignSelf: "center" }]}>
          <View style={styles.timeSelectionIndicator} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View
              style={[
                styles.selectionBox,
                {
                  backgroundColor: renderSelectionBand ? "transparent" : THEME.colors.accent,
                  borderRadius: rowHeight / 2,
                  height: rowHeight,
                },
                bandStyle,
              ]}
            >
              {renderSelectionBand?.((numericBandHeight ?? rowHeight) / 2, {
                tintColor: withAlpha(THEME.colors.accent, 0.87),
                colorScheme: THEME.colorScheme === "dark" ? "light" : "dark",
              })}
            </View>
          </View>
          <View style={[styles.timeColumn, { maxWidth: columnWidth }, styleSlots?.timeColumn]}>
            <TimeWheel
              key={`${rowHeight}:${hours.join(",")}`}
              loop={loopTimeWheels}
              options={hours}
              label={a11y.hours}
              rowHeight={rowHeight}
              wheelHeight={wheelHeight}
              selectedTextColor={selectedTextColor}
              labelSize={labelSize}
              labelScale={labelScale}
              reduceMotion={reduceMotion || !wheelMomentum}
              selected={hour}
              theme={THEME}
              labelFor={(option) => formatNumber(is24Hour ? option : getDisplayHour(option))}
              onSelect={(option) => selectTime(nearestTimeSlot(
                timeSlots.filter((slot) => Math.floor(slot / 60) === option),
                option * 60 + minute
              ))}
              style={[styles.timeList, { height: wheelHeight }]}
            />
          </View>
          <View
            style={styles.timeSeparator}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={[styles.timeSeparatorText, { color: selectedTextColor, fontSize: (numericBandHeight === undefined ? 23.5 : 36) * labelScale }]}>:</Text>
          </View>
          <View style={[styles.timeColumn, { maxWidth: columnWidth }, styleSlots?.timeColumn]}>
            <TimeWheel
              key={`${rowHeight}:${minutes.join(",")}`}
              loop={loopTimeWheels}
              options={minutes}
              label={a11y.minutes}
              rowHeight={rowHeight}
              wheelHeight={wheelHeight}
              selectedTextColor={selectedTextColor}
              labelSize={labelSize}
              labelScale={labelScale}
              reduceMotion={reduceMotion || !wheelMomentum}
              selected={minute}
              theme={THEME}
              labelFor={formatNumber}
              onSelect={(option) => selectTime(hour * 60 + option)}
              style={[styles.timeList, { height: wheelHeight }]}
            />
          </View>
          {!is24Hour && (
            <View style={[styles.ampmColumn, { maxWidth: columnWidth }, styleSlots?.timeColumn]}>
              <TimeWheel
                key={`${rowHeight}:${periods.join(",")}`}
                options={periods}
                label={a11y.period}
                rowHeight={rowHeight}
                wheelHeight={wheelHeight}
                selectedTextColor={selectedTextColor}
                labelSize={labelSize}
                labelScale={labelScale}
                reduceMotion={reduceMotion || !wheelMomentum}
                selected={Math.floor(hour / 12)}
                theme={THEME}
                labelFor={(option) => dayPeriods[option]}
                onSelect={(period) => selectTime(nearestTimeSlot(
                  timeSlots.filter((slot) => Math.floor(slot / 720) === period),
                  get24Hour(getDisplayHour(hour), period) * 60 + minute
                ))}
                style={[styles.ampmList, { height: wheelHeight }]}
              />
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: THEME.colors.background,
          borderRadius: THEME.radii.lg,
          overflow: "hidden",
          ...(THEME.shadows as object),
        },
        style,
      ]}
    >
      {renderHeader ? renderHeader({
        view: viewMode,
        month: calendarDate(cursorYear, cursorMonth, 1),
        monthLabel: monthNames[cursorMonth],
        yearLabel: number.format(cursorYear),
        direction,
        goPrevious: viewMode === "time" ? undefined : goPrev,
        goNext: viewMode === "time" ? undefined : goNext,
        setView: (view) => {
          if (supportsView(view)) setViewMode(view);
        },
        clearRange: range && (startDate || endDate) ? handleClearRange : undefined,
        confirmTime: viewMode === "time" ? confirmTime : undefined,
        defaultContent: renderDefaultHeader(),
      }) : renderDefaultHeader()}
      <View
        style={[styles.divider, { backgroundColor: THEME.colors.divider }]}
      />
      <View style={[{ backgroundColor: THEME.colors.surface, height: bodyHeight }, styleSlots?.body]}>
        {viewMode === "days" && <ScrollView nestedScrollEnabled>{renderDays()}</ScrollView>}
        {viewMode === "months" && <ScrollView nestedScrollEnabled>{renderMonths()}</ScrollView>}
        {viewMode === "years" && (
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              paddingBottom: THEME.space.md,
              flex: 1,
            }}
          >
            {renderYears()}
          </View>
        )}
        {viewMode === "time" && (
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              paddingBottom: THEME.space.md,
              flex: 1,
            }}
          >
            {renderTimePicker()}
          </View>
        )}
      </View>
    </View>
  );
};

/**********************
 * STYLES             *
 **********************/

const styles = StyleSheet.create({
  container: { width: "100%", maxWidth: 400 },
  header: { paddingBottom: 8 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerCenter: { paddingVertical: 8, paddingHorizontal: 12 },
  chev: { fontSize: 28, paddingHorizontal: 8 },
  yearText: { textAlign: "center", marginBottom: 2 },
  monthText: { textAlign: "center", fontWeight: "600" },
  divider: { height: StyleSheet.hairlineWidth },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 2,
  },
  weekLabel: {
    flex: 1,
    minWidth: 0,
    textAlign: "center",
    paddingVertical: 6,
    fontWeight: "500",
  },
  dayCell: { flex: 1, minWidth: 0, alignItems: "center" },
  rangeFill: { position: "absolute", top: 3, bottom: 3 },
  dayPill: {
    width: "100%",
    maxWidth: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: { fontWeight: "500" },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  monthCell: { width: "32%", marginBottom: 8 },
  monthChip: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  yearRow: {
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
    marginVertical: 2,
  },
  // Time picker styles
  timeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  backButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  doneButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  doneText: {
    fontSize: 16,
    fontWeight: "600",
  },
  timeToggle: {
    alignItems: "center",
    paddingVertical: 8,
  },
  timeToggleText: {
    fontSize: 16,
    fontWeight: "500",
  },
  clearButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: "500",
  },
  timeViewport: { flex: 1, overflow: "hidden", justifyContent: "center" },
  timePickerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    position: "relative",
  },
  timeColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  timeList: {
    alignSelf: "stretch",
  },
  timeItem: {
    justifyContent: "center",
    alignItems: "center",
  },
  timeSeparator: {
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 4,
  },
  timeSeparatorText: {
    fontWeight: "200",
  },
  ampmColumn: {
    flex: 0.8,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    marginStart: 4,
  },
  ampmList: { alignSelf: "stretch" },
  timeSelectionIndicator: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 0,
    pointerEvents: "none",
  },
  selectionBox: {
    width: "80%",
  },
});

export default ModernDatePicker;
