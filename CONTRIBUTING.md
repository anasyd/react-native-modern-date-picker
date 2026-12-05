# Contributing and releasing

Use Node.js 24 for the development and release commands.

```sh
npm ci --prefix package
npm ci --prefix example
npm test
TZ=America/New_York npm test
npm run check
```

The unit tests cover calendar arithmetic, age and time constraints, locale rules,
wheel offsets, and haptic gesture state. Component tests use mocked React Native
views to check callbacks, controlled state, and accessibility properties. CI runs
on Node.js 24. It validates the contents and 40 KiB size limit of the npm
tarball, installs it into the Expo example, typechecks the public TypeScript API,
and exports iOS and Android bundles.

## Issue triage and review

The bug and feature forms apply `bug` and `enhancement`, respectively.
When you need more details, ask the reporter a specific question in a comment
and apply `needs info`. After 30 days of inactivity, the daily workflow posts
a reminder, adds `reminder sent`, and leaves the issue open. When the reporter
replies, review their answer and remove both triage labels if present. If you
need another detail, ask for it and reapply `needs info`.

Maintainers can also run **Follow up on issues awaiting information** from
the Actions tab. Each run creates any missing triage labels.
GitHub requests review from @anasyd when another contributor opens a pull
request ready for review or marks a draft ready.

## Changes that need tests

Add regression coverage for behavior changes. Submit pull requests against
`main` and check the CI result before merging. For changes to gestures,
layout, accessibility, or haptics, include the devices and OS versions used
for native checks.

## CI checks

GitHub runs lint, the package suite in three timezones, npm package and Expo
consumer verification, bare React Native compatibility checks, and native
interaction tests as separate jobs. The compatibility matrix installs the
packed library and checks TypeScript and Metro bundles with React Native
0.72, 0.81, and 0.88. The native jobs run the example on an Android emulator
and an iPhone simulator. They cover range selection and clearing, plus time
adjustment, cancel, and confirmation.

To run the same Maestro flows locally, build the example with
`EXPO_PUBLIC_PICKER_E2E=1`, install it on a running emulator or simulator,
then run `maestro test example/.maestro` from the repository root.
The flag gives the example a fixed initial date and locale.

## Native smoke tests

Run the same scenarios on iOS and Android and record the device, OS, React
Native version, architecture, and result for each platform. Repeat installation
and the inline calendar and time-wheel scenarios in a bare React Native app
using the tarball from CI.

| Scenario | Expected result |
| --- | --- |
| Inline, modal, and bottom sheet | The picker fits the container. Confirm and cancel dismiss caller-owned presentations as configured. |
| Calendar, range, and age limits | Disabled days are skipped. A same-day range completes and a reversed range restarts. |
| Time and datetime | Every wheel settles on a valid slot after a slow drag, fling, or interrupted gesture. Done commits once. |
| Haptics on a physical device | Gesture changes produce feedback when enabled. Mounting and programmatic corrections stay silent. |
| Landscape, large text, and small containers | Calendar controls, wheel selections, and confirmation remain reachable. |
| Light and dark themes | Today, selected, range, and disabled states remain distinguishable. |
| RTL and long localized labels | Month navigation, weekday order, and wheel labels follow the selected locale. |
| VoiceOver, TalkBack, and Reduce Motion | Picker state is announced, wheels can be adjusted, and reduced motion suppresses animated repositioning. |

CI exports JavaScript bundles for both platforms. Record the results of native
interaction checks separately in the pull request.

## Publish a new version

Configure the npm package's trusted publisher for GitHub repository
`anasyd/react-native-modern-date-picker` and workflow `release.yml`. Leave the
environment blank and use staging-only permissions. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

Update the version and lockfile under `package/` and move the Unreleased notes
into the new version in `package/CHANGELOG.md`. Update the README's version
notice to match the new release. Commit the changes and push a matching
`vMAJOR.MINOR.PATCH` tag from the commit that passed review. The release workflow
validates the tag, runs CI, stages the verified tarball via npm OIDC, and
attaches the same artifact to a draft GitHub release. Approve the package with
2FA in npm's Staged Packages tab or with `npm stage approve <stage-id>`.
Publish the GitHub release draft after npm approval.

GitHub release `v1.2.1` mirrors the artifact already on npm.
