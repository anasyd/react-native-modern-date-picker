# Changelog

## 2.1.0

- Add optional looping time wheels and custom renderers for calendar selections and the wheel selection band.
- Improve wheel sizing and fast scrolling, and adapt selection tints to the active theme.

## 2.0.0

- Added caller-owned modal and inline rendering, locale-aware week starts, RTL calendars, and localized wheel labels.
- Fixed invalid and contradictory constraints, leap-day age cutoffs, same-day ranges, controlled values, and time-wheel snapping.
- Time and datetime now call selection callbacks on confirmation. Supply an `onHaptic` adapter to connect the picker to an app's haptic provider.
- Added screen-reader states and adjustable time controls, system text scaling, and reduced-motion support.
- Added an Expo gallery, package contract tests, and a verified tarball release workflow.
- Added a compact layout, body height controls, style slots, and configurable wheel momentum and haptics.
- Added date and time exclusion callbacks, customizable day content and headers, label overrides, initial views, and month change notifications.

- Improved Android wheel momentum and TalkBack announcements, connected the calendar range highlight, and expanded the example with iOS Liquid Glass and Android blur.

### Upgrading from 1.2.1

- Move `open` and `onClose` into the app's modal or bottom-sheet wrapper. Use the wrapper to render its backdrop and handle dismissal.
- Close the wrapper from the picker's `onSelect` callback when the app should dismiss after selection. Time and datetime call it on confirmation.
- Pass `onHaptic` to connect the picker to the app's haptic provider.

## 1.2.1

Source and the original npm tarball are available in the [GitHub release](https://github.com/anasyd/react-native-modern-date-picker/releases/tag/v1.2.1).

## 1.1.0 - 2025-09-18

### Added

- Theming enhancements: `primary` and `secondary` semantic color shortcuts now map to selected background / today border and header / surface respectively.
- Backdrop customization props: `renderBackdrop(opacity)`, `showDefaultBackdrop`, and `backdropColor` allow full control or disabling the default backdrop.
- Radius cascade: setting `theme.radius` will auto-fill `topRadius`, `selectedDateRadius` (unless explicitly set), `selectedMonthRadius`, and `selectedYearRadius`.

### Changed

- Consolidated repository from a multi-workspace (bare & expo variants) into a single package at `package/`.
- Animation tuning: unified spring + fade for sheet and backdrop; fixed body height (360) to prevent layout jump.
- Simplified build & publish scripts (root scripts `build`, `pack`, `publish`).

### Removed

- Internal blur implementation (previously using `expo-blur` / `@react-native-community/blur`). Consumers can now provide any blur or backdrop via `renderBackdrop`.
- All legacy workspace directories (`packages/`, `expo_example/`).

### Fixed

- Date radius behavior: circle shape now applied when `selectedDateRadius` is `undefined`.
- Consistent today border rendering even without selection.

## 1.0.0

### Added

- Initial release of modern bottom-sheet date picker with days / months / years modes, animated sheet, and basic theming.
