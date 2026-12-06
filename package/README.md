# @anasyd/react-native-modern-date-picker

Add a calendar, scrollable time wheels, or a date range picker to an Expo or bare React Native app.

[![npm version](https://img.shields.io/npm/v/@anasyd/react-native-modern-date-picker)](https://www.npmjs.com/package/@anasyd/react-native-modern-date-picker)
[![CI](https://github.com/anasyd/react-native-modern-date-picker/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/anasyd/react-native-modern-date-picker/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/anasyd/react-native-modern-date-picker/blob/main/LICENSE)

[Install](#install) · [Booking date](#booking-date) · [API reference](https://github.com/anasyd/react-native-modern-date-picker#props)

<p>
  <img src="https://raw.githubusercontent.com/anasyd/react-native-modern-date-picker/HEAD/docs/images/ios-calendar.png" width="240" alt="iPhone showing the inline date picker" />
  <img src="https://raw.githubusercontent.com/anasyd/react-native-modern-date-picker/HEAD/docs/images/ios-time.png" width="240" alt="iPhone showing the time wheels with the glass selection pill" />
  <img src="https://raw.githubusercontent.com/anasyd/react-native-modern-date-picker/HEAD/docs/images/ios-range.png" width="240" alt="iPhone showing a selected date range" />
</p>

Calendar, time wheel, and date range in the Expo demo on Android.

## Install

```sh
npm install @anasyd/react-native-modern-date-picker
```

Version 2.0 renders inline. If you use a modal or bottom sheet, your app controls when it opens and closes. Apps staying on 1.x can use the [v1.2.1 usage guide](https://github.com/anasyd/react-native-modern-date-picker/blob/v1.2.1/package/README.md).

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

## Examples and API reference

The [full guide](https://github.com/anasyd/react-native-modern-date-picker/blob/main/README.md) includes modal time wheels, styled date ranges, the props reference, and instructions for running the example app.

## License

[MIT](https://github.com/anasyd/react-native-modern-date-picker/blob/main/LICENSE)
