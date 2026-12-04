# @anasyd/react-native-modern-date-picker

Modern, customizable date/time picker for React Native and Expo. Now **standalone** - no modal/sheet wrapper! You control where and how to display it.

## Features

- ✅ **Standalone component** - No built-in modal, place it anywhere (in your own modal, bottom sheet, inline, etc.)
- ✅ **Multiple modes**: `date`, `time`, `datetime`
- ✅ **Range selection** support
- ✅ **Age restrictions** (minAge/maxAge)
- ✅ **Time constraints** (minTime/maxTime)
- ✅ **Smart time validation** - When minDate=today, only allows times after current time
- ✅ **Haptic feedback** (iOS/Android)
- ✅ **Fully themeable** with semantic color tokens
- ✅ **Light/Dark presets**
- ✅ **TypeScript** support
- ✅ Works with **Expo** and **bare React Native**

## Installation

```sh
npm install @anasyd/react-native-modern-date-picker
```

## Basic Usage

The picker is now a **standalone component**. You decide where to render it - inline, in your own modal, bottom sheet, etc.

### Inline Date Picker

```tsx
import React, { useState } from 'react';
import { View } from 'react-native';
import ModernDatePicker from '@anasyd/react-native-modern-date-picker';

function MyComponent() {
  const [date, setDate] = useState(new Date());

  return (
    <View>
      <ModernDatePicker
        mode="date"
        value={date}
        onChange={setDate}
        theme={{
          preset: "light",
          palette: {
            primary: "#ffffff",
            secondary: "#000000",
            accent: "#2563eb",
          },
        }}
      />
    </View>
  );
}
```

### In Your Own Modal

```tsx
import React, { useState } from 'react';
import { View, Modal, Button, Pressable } from 'react-native';
import ModernDatePicker from '@anasyd/react-native-modern-date-picker';

function MyComponent() {
  const [date, setDate] = useState(new Date());
  const [visible, setVisible] = useState(false);

  return (
    <View>
      <Button title="Pick Date" onPress={() => setVisible(true)} />

      <Modal visible={visible} transparent animationType="slide">
        <Pressable
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={() => setVisible(false)}
        >
          <View style={{ paddingHorizontal: 20, paddingBottom: 40 }}>
            <ModernDatePicker
              mode="date"
              value={date}
              onChange={setDate}
              onSelect={(newDate) => {
                setDate(newDate);
                setVisible(false); // Close modal when date is selected
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
```

### Time Picker

```tsx
<ModernDatePicker
  mode="time"
  value={time}
  onChange={setTime}
  is24Hour={true}
  minuteInterval={15}
/>
```

### DateTime Picker

```tsx
<ModernDatePicker
  mode="datetime"
  value={datetime}
  onChange={setDatetime}
  is24Hour={false}
  minuteInterval={15}
  minDate={new Date()} // Only allow today and future, with times after current time if today
/>
```

### Age Restricted Picker

```tsx
<ModernDatePicker
  mode="date"
  value={birthDate}
  onChange={setBirthDate}
  minAge={18}  // Must be at least 18 years old
  maxAge={65}  // Must be at most 65 years old
/>
```

### Business Hours Picker

```tsx
<ModernDatePicker
  mode="time"
  value={appointmentTime}
  onChange={setAppointmentTime}
  minTime={{ hour: 9, minute: 0 }}   // 9:00 AM
  maxTime={{ hour: 17, minute: 0 }}  // 5:00 PM
  is24Hour={false}
  minuteInterval={15}
/>
```

## Selection and constraints

Omit `value` to use internal state seeded by `defaultValue`. Pass `value`
to control the selection, or `null` to clear it. Supply `rangeValue` with
`onRangeChange` to control the range.

Dates use the device's local timezone. Date and range selections return
local calendar days. Time and datetime selections are drafts until **Done**,
which calls `onChange` followed by `onSelect`. Completing a range calls
`onRangeChange` followed by `onSelect` with the endpoint. An earlier second
tap starts a new range. The same day can be both endpoints.

Date and time bounds include both endpoints. Invalid date bounds are ignored.
Conflicting date bounds or time limits without an available interval slot
disable selection. Invalid minute intervals use one-minute steps. The time
picker uses the nearest valid slot for an off-grid value, preferring the
earlier slot on ties. Age limits use completed years, with March 1 as the
birthday for February 29 births in non-leap years.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `Date \| null` | - | Current selected date/time |
| `defaultValue` | `Date` | - | Default date if value is not provided |
| `onChange` | `(date: Date) => void` | - | Fired when a date is selected or a time is confirmed |
| `onSelect` | `(date: Date) => void` | - | Callback when date/time is selected (fires when user completes selection - useful for closing modals) |
| `mode` | `'date' \| 'time' \| 'datetime'` | `'date'` | Picker mode |
| `range` | `boolean` | `false` | Enable range selection |
| `rangeValue` | `{ start: Date \| null; end: Date \| null }` | - | Range selection value |
| `onRangeChange` | `(range) => void` | - | Range selection callback |
| `minDate` | `Date` | - | Minimum selectable date. **Note:** If set to today, time picker will only allow times after current time |
| `maxDate` | `Date` | - | Maximum selectable date |
| `minAge` | `number` | - | Minimum age in years (birth date constraint) |
| `maxAge` | `number` | - | Maximum age in years (birth date constraint) |
| `minTime` | `{ hour: number; minute: number }` | - | Minimum selectable time |
| `maxTime` | `{ hour: number; minute: number }` | - | Maximum selectable time |
| `is24Hour` | `boolean` | `true` | Use 24-hour format |
| `minuteInterval` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 10 \| 12 \| 15 \| 20 \| 30` | `1` | Minute interval |
| `haptics` | `boolean` | `true` | Enable haptic feedback |
| `theme` | `Theme \| CreateThemeInput` | - | Theme configuration |
| `locale` | `string` | Runtime locale | Locale for date and time labels, week start, and calendar direction |
| `firstDayOfWeek` | `0-6` | Locale-dependent | Override the first day of the week (0=Sunday, 1=Monday) |
| `weekStartsOn` | `0-6` | Locale-dependent | Alias for `firstDayOfWeek`, which takes precedence when both are set |
| `showOutsideDays` | `boolean` | `true` | Show disabled dates from adjacent months. Set to `false` for blank cells |
| `style` | `ViewStyle` | - | Custom container styles |
| `testID` | `string` | - | Test identifier |

## Theming

### Using Presets

```tsx
<ModernDatePicker
  theme={{
    preset: "dark",  // or "light"
    palette: {
      primary: "#1f2937",
      secondary: "#ffffff",
      accent: "#f59e0b",
    },
  }}
/>
```

### Advanced Theming

```tsx
import { createTheme } from '@anasyd/react-native-modern-date-picker';

const myTheme = createTheme({
  preset: "light",
  palette: {
    primary: "#ffffff",
    secondary: "#000000",
    accent: "#2563eb",
  },
  overrides: {
    radii: { sm: 8, md: 12, lg: 16 },
    fontSizes: { sm: 14, md: 16, lg: 18 },
  },
  options: {
    autoContrast: true,
    contrastThreshold: 4.5,
  },
});

<ModernDatePicker theme={myTheme} />
```

### Theme Context

```tsx
import { ThemeProvider } from '@anasyd/react-native-modern-date-picker';

<ThemeProvider value={myTheme}>
  <ModernDatePicker />
</ThemeProvider>
```

## Key Features

### Smart Time Validation

When you set `minDate` to today's date, the time picker automatically prevents selecting times in the past:

```tsx
<ModernDatePicker
  mode="datetime"
  value={datetime}
  onChange={setDatetime}
  minDate={new Date()} // Only today and future dates
  // If user selects today, only times after current time are selectable
/>
```

### onSelect Callback

The `onSelect` callback fires when the user completes their selection, making it perfect for closing modals or triggering actions:

```tsx
<ModernDatePicker
  mode="date"
  value={date}
  onChange={setDate}
  onSelect={(selectedDate) => {
    // Fires when selection is complete
    setDate(selectedDate);
    closeModal(); // Perfect place to close your modal
  }}
/>
```

## Examples

Check out the [example app](./example) for complete usage examples including:
- Inline date picker
- Modal-wrapped pickers
- All picker modes (date, time, datetime)
- Age restrictions
- Business hours constraints
- Custom theming

## Build & Development

```sh
# Build the package
cd package && npm run build

# Run the example
cd example && npm start
```

## Release verification

CI runs the package tests, checks the npm tarball, and installs it in the Expo
example before typechecking. On iOS and Android, check inline and modal flows,
date and age boundaries, same-day ranges, and confirmation in all modes.
Check the time wheel with slow drags and flings, short landscape layouts,
large text, Reduce Motion, VoiceOver or TalkBack, and RTL. Use physical
devices to verify haptic timing.

## Versioning

```sh
cd package
npm version patch  # or minor, major
git push && git push --tags
npm publish --access public
```

## License

MIT
