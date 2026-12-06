---
slug: /
title: React Native Modern Date Picker
---

Add a calendar, scrollable time wheels, or a date range picker to an Expo or bare React Native app.

[![npm version](https://img.shields.io/npm/v/@anasyd/react-native-modern-date-picker)](https://www.npmjs.com/package/@anasyd/react-native-modern-date-picker)
[![CI](https://github.com/anasyd/react-native-modern-date-picker/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/anasyd/react-native-modern-date-picker/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/LICENSE)

[Install](#install) · [Inline examples](#inline-examples) · [Props](#props) · [Run the gallery](#run-the-gallery)

<div class="picker-screenshots">

![iPhone showing the inline date picker](../../images/ios-calendar.png)

![iPhone showing the time wheels with the glass selection pill](../../images/ios-time.png)

![iPhone showing a selected date range](../../images/ios-range.png)

</div>

Calendar, time wheel, and date range in the Expo demo on Android.

## Install

This command installs the latest published release. To try the code on the main branch, use the [repository gallery](#run-the-gallery).

```sh
npm install @anasyd/react-native-modern-date-picker@2.1.0
```

For 1.x installs, use the [v1.2.1 usage guide](https://github.com/anasyd/react-native-modern-date-picker/blob/v1.2.1/package/README.md).

## Inline examples

The package declares React 18+ and React Native 0.65+ as peer dependencies.

### Booking date

Render a calendar inline and allow selections from today onward.

```tsx
import { useState } from "react";
import DatePicker from "@anasyd/react-native-modern-date-picker";

export default function BookingDate() {
  const [date, setDate] = useState<Date | null>(null);
  return <DatePicker value={date} onChange={setDate} minDate={new Date()} />;
}
```

### Business hours in a modal

Wrap the time picker in React Native’s `Modal` and close it when the user taps **Done**.

```tsx
import { useState } from "react";
import { Button, Modal, View } from "react-native";
import DatePicker from "@anasyd/react-native-modern-date-picker";

export default function AppointmentTime() {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState<Date | null>(null);
  return (
    <View>
      <Button title="Choose appointment time" onPress={() => setOpen(true)} />
      <Modal visible={open} onRequestClose={() => setOpen(false)}>
        <DatePicker
          mode="time"
          value={time}
          onChange={setTime}
          onSelect={() => setOpen(false)}
          minTime={{ hour: 9, minute: 0 }}
          maxTime={{ hour: 17, minute: 0 }}
          minuteInterval={15}
        />
        <Button title="Cancel" onPress={() => setOpen(false)} />
      </Modal>
    </View>
  );
}
```

### Styled date range

Let guests pick check-in and check-out dates and set a custom accent color.

```tsx
import { useState } from "react";
import DatePicker, { createTheme } from "@anasyd/react-native-modern-date-picker";

const theme = createTheme({ preset: "light", palette: { accent: "#0e7490" } });

export default function StayDates() {
  const [range, setRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  return <DatePicker range rangeValue={range} onRangeChange={setRange} theme={theme} />;
}
```

## Props

| Props | Behavior |
| --- | --- |
| `mode`, `range` | Date mode by default. Use `time` or `datetime` for wheels, or `range` for two calendar endpoints. |
| `value`, `defaultValue` | Use `value` for a controlled selection and `null` to clear it. Use `defaultValue` for an initial uncontrolled value. |
| `rangeValue`, `onRangeChange` | Read and update the range as `{ start, end }`, with nullable endpoints. |
| `onChange`, `onSelect` | Date selection and time confirmation call both in that order. Range completion calls `onRangeChange` before `onSelect`. |
| `minDate`, `maxDate`, `minAge`, `maxAge` | Inclusive calendar limits. Age limits use completed years and treat March 1 as the birthday for February 29 births in non-leap years. |
| `disabledDate`, `disabledTime` | Return `true` to block a local day or time slot. Date rules apply to both range endpoints. |
| `minTime`, `maxTime`, `minuteInterval`, `is24Hour` | Inclusive time limits with `{ hour, minute }` bounds. Defaults are one-minute steps and 24-hour labels. |
| `locale`, `firstDayOfWeek`, `weekStartsOn`, `showOutsideDays` | Configure locale, week start, and adjacent-month visibility. `firstDayOfWeek` takes precedence over the alias. |
| `initialView`, `onMonthChange` | Choose the initial supported view. Month changes report the first local day of the displayed month. |
| `renderDay`, `renderHeader` | Replace day content or the header. Both receive default content. Day content keeps the built-in button behavior. |
| `labels`, `accessibilityLabels` | Override visible text and screen-reader labels. |
| `theme`, `style`, `testID` | Configure theme tokens, container styles, and a test selector. |
| `compact`, `minBodyHeight`, `maxBodyHeight` | Use narrower padding and a shorter default body, or set the body height limits in points. The minimum is capped by the available window height. |
| `renderSelectionBand` | Draw a custom time-wheel pill with `(borderRadius, { tintColor, colorScheme })`. The default solid pill uses the theme accent, and selected labels use its contrasting text color. |
| `styleSlots` | Override the body, header, calendar, day, range day, time column, selection band, or action styles. |
| `loopTimeWheels` | Set to `true` to wrap the hour and minute wheels through the available values. Defaults to `false`. AM/PM stays bounded. |
| `wheelMomentum` | Set to `false` to reduce wheel momentum. The picker also respects the system Reduce Motion setting. |
| `onHaptic`, `haptics`, `hapticStyle` | Supply an adapter for light and medium feedback. Override or disable day, month, year, and time feedback individually, or set `haptics={false}` to disable it globally. |

Date and range values use local calendar days. Time and datetime edits stay in the picker until **Done**. A second tap on the same day completes a range. A tap on an earlier day starts a new range. When an initial time falls between valid slots, the picker chooses the nearest slot and favors the earlier one on a tie.

## Date and time constraints

Set `minDate` and `maxDate` for inclusive limits. For birth dates, set `minAge` and `maxAge` in completed years. Use `disabledDate` for rules such as blocking weekends. In range mode, a disabled day cannot be a range endpoint.

```tsx
import DatePicker from "@anasyd/react-native-modern-date-picker";

export default function WeekdayBooking() {
  return (
    <DatePicker
      minDate={new Date()}
      disabledDate={(date) => date.getDay() === 0 || date.getDay() === 6}
    />
  );
}
```

Use `minTime` and `maxTime` for inclusive clock bounds and `minuteInterval` to set the spacing between slots. Use `disabledTime` to block otherwise available slots. The callback receives the local date and time of each candidate slot.

## Theming

Use `createTheme` to start from a `light` or `dark` preset. Set `palette.primary` for surfaces, `palette.secondary` for text and icons, and `palette.accent` for the selection. Use `overrides.colors` to change individual tokens such as `header`, `surface`, or `onAccent`.

```tsx
import DatePicker, {
  createTheme,
  ThemeProvider,
} from "@anasyd/react-native-modern-date-picker";

const theme = createTheme({
  preset: "light",
  palette: { accent: "#0e7490" },
  overrides: { colors: { header: "#f0fdfa" } },
});

export default function ThemedPickers() {
  return (
    <ThemeProvider value={theme}>
      <DatePicker />
      <DatePicker mode="time" />
    </ThemeProvider>
  );
}
```

Pass `theme={theme}` to style one picker. Use `extendTheme(theme, overrides)` to create a variant of a resolved theme. Descendants of `ThemeProvider` can read the shared theme with `useTheme()`.

## Layout and custom rendering

Use `style` on the picker container and `compact` for tighter spacing. Set `minBodyHeight` and `maxBodyHeight` in React Native points. Use `styleSlots` when only one part needs styling, such as the `header`, `calendar`, or time wheel’s `selectionBand`.

Use `renderDay` to add content such as an availability marker inside a day button. It receives selection and disabled state along with `defaultContent`. The picker keeps the button’s selection and accessibility behavior. Use `renderHeader` to replace the header with controls that call the supplied navigation callbacks.

For a glass or blur treatment, wrap the inline picker in your app’s own surface. See the [Expo glass example](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/example/GlassPicker.js).

## Localization and accessibility

Set `locale` for localized calendar labels. Use `firstDayOfWeek={1}` to start the calendar on Monday, or `firstDayOfWeek={0}` for Sunday. Set `is24Hour={false}` to show a 12-hour clock.

Pass `labels` for visible text such as **Done** and `accessibilityLabels` for screen-reader descriptions. For custom date announcements, `accessibilityLabels.day` receives the local date and its formatted label. The time wheel respects the system Reduce Motion setting. To reduce its momentum for all users, set `wheelMomentum={false}`.

## Haptic feedback

Connect your app’s haptic provider through `onHaptic`. The callback receives `"light"` or `"medium"`. Use `hapticStyle` to change feedback for day, month, year, or time interactions. For example, pass `hapticStyle={{ time: false }}` to disable feedback on the time wheel. Set `haptics={false}` to disable all picker feedback. See the [Expo haptics adapter](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/example/haptics.js).

## Run the gallery

From the repository root, use Node.js 22.13 or later to start the Expo example. All examples share one screen. Use the switches at the top to change between light and dark themes and between glass and solid picker surfaces.

```sh
npm ci --prefix package
npm ci --prefix example
npm run start:example
```

The [glass example](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/example/GlassPicker.js) uses a transparent picker inside a caller-owned surface. It shows native Liquid Glass on supported iOS devices, frosted blur on Android 12 and later, and a solid surface on older devices or when iOS Reduce Transparency is enabled. To use the same wrapper in an Expo app, run `npx expo install expo-glass-effect expo-blur`.

Run `npm test` for the package tests and `npm run check` to type-check the example. See [contributing and releases](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/CONTRIBUTING.md) and the [changelog](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/package/CHANGELOG.md).

## Other React Native pickers

System-style date and time controls are available from [React Native Community DateTimePicker](https://github.com/react-native-datetimepicker/datetimepicker), [Expo UI](https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/datetimepicker/), and [React Native Date Picker](https://github.com/henninghall/react-native-date-picker).

For calendars and date ranges, see [React Native Calendars](https://github.com/wix/react-native-calendars), [React Native UI DatePicker](https://github.com/farhoudshapouran/react-native-ui-datepicker), [React Native Paper Dates](https://web-ridge.github.io/react-native-paper-dates/), and [Flash Calendar](https://marceloprado.github.io/flash-calendar/).

## License

[MIT](https://github.com/anasyd/react-native-modern-date-picker/blob/v2.1.0/LICENSE)
