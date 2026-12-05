# @anasyd/react-native-modern-date-picker

A customizable React Native calendar and time picker for Expo and bare React Native apps.

[![npm version](https://img.shields.io/npm/v/@anasyd/react-native-modern-date-picker)](https://www.npmjs.com/package/@anasyd/react-native-modern-date-picker)
[![CI](https://github.com/anasyd/react-native-modern-date-picker/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/anasyd/react-native-modern-date-picker/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/anasyd/react-native-modern-date-picker/blob/main/LICENSE)

- Pick a date, time, datetime, or date range.
- Apply date, age, and business-hour limits.
- Customize the light and dark themes, weekday order, and locale.
- Render inline or wrap the picker in your own modal.
- Use TypeScript declarations and optional haptic feedback.

[Install](#install) · [Quick start](#quick-start) · [API](#api) · [Development](#development)

## Install

```sh
npm install @anasyd/react-native-modern-date-picker
```

The registry currently serves **1.2.1**. Use the [v1.2.1 release](https://github.com/anasyd/react-native-modern-date-picker/releases/tag/v1.2.1) for that version's source and documentation. The examples below describe the upcoming inline API in the repository source. The package declares React 18+ and React Native 0.65+ as peers. The example tests the versions pinned in its lockfile.

## Quick start

```tsx
import { useState } from "react";
import DatePicker from "@anasyd/react-native-modern-date-picker";

export default function BookingDate() {
  const [date, setDate] = useState<Date | null>(null);
  return <DatePicker value={date} onChange={setDate} minDate={new Date()} />;
}
```

### Business hours in a modal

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

### Range and theme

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

## API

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
| `styleSlots` | Override the body, header, calendar, day, range day, time column, selection band, or action styles. |
| `wheelMomentum` | Set to `false` to reduce wheel momentum. The picker also respects the system Reduce Motion setting. |
| `onHaptic`, `haptics`, `hapticStyle` | Supply an adapter for light and medium feedback. Override or disable day, month, year, and time feedback individually, or set `haptics={false}` to disable it globally. |

Date and range values use local calendar days. Time and datetime edits stay in the picker until **Done**. A second tap on the same day completes a range. A tap on an earlier day starts a new range. When an initial time falls between valid slots, the picker chooses the nearest slot and favors the earlier one on a tie.

Use `createTheme` to resolve a preset and custom colors, `extendTheme` to override an existing theme, and `ThemeProvider` with `useTheme` to share it. For haptics, pass a callback that invokes the vibration or haptic provider already used by your app. See the [Expo adapter](https://github.com/anasyd/react-native-modern-date-picker/blob/main/example/haptics.js).

## Development

```sh
npm ci --prefix package
npm ci --prefix example
npm test
npm run check
npm run start:example
```

See [contributing and releases](https://github.com/anasyd/react-native-modern-date-picker/blob/main/CONTRIBUTING.md) and the [changelog](https://github.com/anasyd/react-native-modern-date-picker/blob/main/package/CHANGELOG.md).

## Other React Native pickers

System-style date and time controls are available from [React Native Community DateTimePicker](https://github.com/react-native-datetimepicker/datetimepicker), [Expo UI](https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/datetimepicker/), and [React Native Date Picker](https://github.com/henninghall/react-native-date-picker).

For calendars and date ranges, see [React Native Calendars](https://github.com/wix/react-native-calendars), [React Native UI DatePicker](https://github.com/farhoudshapouran/react-native-ui-datepicker), [React Native Paper Dates](https://web-ridge.github.io/react-native-paper-dates/), and [Flash Calendar](https://marceloprado.github.io/flash-calendar/).

## License

[MIT](https://github.com/anasyd/react-native-modern-date-picker/blob/main/LICENSE)
