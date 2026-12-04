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
views to check callbacks, controlled state, and accessibility properties. CI also
installs the verified npm tarball into the Expo example, typechecks the public
TypeScript API, and exports iOS and Android bundles.

## Changes that need tests

Add regression coverage for behavior changes. Submit pull requests against
`main` and check the CI result before merging. For changes to gestures,
layout, accessibility, or haptics, include the devices and OS versions used
for native checks.

## Native smoke tests

Open the example gallery on iOS and Android. Exercise inline and modal flows,
same-day ranges, date and age boundaries, and time confirmation. Check slow drags,
flings, constrained time slots, large text, landscape, RTL, Reduce Motion,
VoiceOver and TalkBack. Test haptics on physical devices.

## Publish a new version

Configure the npm package's trusted publisher for GitHub repository
`anasyd/react-native-modern-date-picker` and workflow `release.yml`, with
publish permission. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

Update the version and lockfile under `package/` and move the Unreleased notes
into the new version in `package/CHANGELOG.md`. Update the README's version
notice to match the new release. Commit the changes and push a matching
`vMAJOR.MINOR.PATCH` tag from the commit that passed review. The release workflow
validates the tag, runs CI, publishes the verified tarball via npm OIDC, and
attaches the same artifact to a GitHub release.

GitHub release `v1.2.1` mirrors the artifact already on npm.
