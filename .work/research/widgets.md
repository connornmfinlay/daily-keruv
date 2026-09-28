# Home-screen widgets: research (task 044)

Date: 2026-09-28. Project: Expo SDK 57 (`expo ~57.0.25`, RN 0.86.3), managed, expo-router.

## How this was checked, and what could not be verified
- Verified: `expo-widgets` is listed in the installed `node_modules/expo/bundledNativeModules.json` (`~57.0.21`), so it is the SDK 57 aligned package. It is NOT installed in the project. I downloaded the tarball with `npm pack` into a scratch dir (not the project) and read its README, `plugin/src/*`, `src/Widgets.ts`, Swift and Kotlin sources, and CHANGELOG. `npm view` gave licence, peer deps and modified dates for the other options.
- NOT verified: the docs.expo.dev page (README links to `/versions/latest/sdk/widgets/`; no web access used), whether the plugin works with expo-router + this project's prebuild on a real device, App Store / Play behaviour, Android widget behaviour (plugin flag says it is opt-in), and the bundled Android widget's UI API. Nothing was built or run on a device. Third-party package internals (`@bacons/apple-targets`, `react-native-android-widget`, Voltra) were only checked at npm metadata level.

## Option A: `expo-widgets` (first-party, SDK 57)
- Licence MIT. Version 57.0.21 (published 2026-09-24, changelog entries every week but "no user-facing changes"). Depends on `@expo/ui ~57.0.20` and `@expo/plist`. Peer deps: expo, react, react-native. Platforms in module config: apple and android.
- It is a config plugin (`app.plugin.js` -> `withWidgets`): options `bundleIdentifier`, `groupIdentifier` (default `group.<bundle id>`), `enablePushNotifications`, `frequentUpdates`, `enableAndroid` (default false, "will be enabled by default in the future", so Android is still experimental), and `widgets: [{ name, displayName, description, ios.supportedFamilies, android.{minWidth,minHeight,targetCell*,resizeMode} }]`.
- iOS: the plugin adds a WidgetKit extension target and an App Group (needs `ios.bundleIdentifier` in app config; deployment target default 16.4). Widget UI is written in JS with `@expo/ui` components and runs in a separate widget JS runtime (`WidgetsJSRuntime.swift`), not in the app's JS. The app pushes data with `createWidget(...).updateTimeline([{ timestamp, props }])` / `reload()`; the extension stores the entries in the app group and the provider returns them with policy `.atEnd`. This matches the timeline shape in `src/lib/widgetSnapshot.ts`.
- Android: Glance-based provider (`ExpoWidgetsGlanceWidget.kt`, `ExpoWidgetsAppWidgetProvider.kt`) behind `enableAndroid`.
- Needs a native rebuild: yes. Not usable in Expo Go; needs a development build (`expo prebuild` / EAS build). Adds an Apple extension target and an App Group entitlement, which needs an Apple developer team capable of App Groups. This changes the build pipeline, so it is not "just JS".
- Maintenance: Expo team, released with each SDK. Lowest risk of the options.

## Option B: community packages
- `@bacons/apple-targets` 5.0.0 (MIT, modified 2026-07-17): generates arbitrary Apple targets (widgets in SwiftUI) during prebuild. iOS only, you write Swift. Maintained by an Expo engineer.
- `react-native-android-widget` 0.22.1 (MIT, modified 2026-08-17, peer expo >= 54): Android widgets defined in React-like components, config plugin. Android only.
- Voltra (`callstackincubator/voltra`, MIT, 2.3.2, 2026-09-22): iOS widgets and Live Activities from React. Newer project.
- Both A and B need prebuild and a dev build. B needs two packages for two platforms and the app-group bridge written by hand, so it costs more than A.

## Shabbat / Yom Tov behaviour (design, applies to any option)
- The app never opens or records an open because of a widget. Widgets render from the stored snapshot; on iOS the provider reads the app group file, and with `expo-widgets` the widget JS runs in its own runtime, not the app's. Android widget updates run in the widget provider, not `MainActivity`. Widget taps must be disabled inside the rest window (no deep link), so tapping cannot open the app on Shabbat. Check on device (double-check batch).
- Rest window: the snapshot (`buildWidgetSnapshot`) contains a `rest` entry from candle lighting to havdalah with no times, and the widget shows "Shabbat shalom" (Hebrew equivalent in he). Because entries are precomputed and consecutive, the widget switches at candle lighting and back at havdalah without any code running in the app. The streak number is not a time, but showing it is optional; recommend the rest message only.
- Widget refresh in the window: no network call anywhere (all local). The OS decides when to redraw, and the timeline entry boundary is exactly candle lighting / havdalah. Do not request frequent updates (`frequentUpdates: false`). The app rewrites the snapshot on each open and each background refresh, which is only when it is legitimately open on a weekday, plus the horizon is 36 h, which does not cover a full Friday-to-Saturday-night rest window from a Thursday morning, so a snapshot written by then may hit the end of entries mid-Shabbat. The fallback when entries run out is therefore the neutral rest-safe text (no times), never stale times. Recommended: also rebuild on Thursday/Friday app open, and make the widget fallback when `entryAt` is null show a neutral message without times.
- Stale snapshot: if the app is not opened for days, entries run out and the widget shows the neutral fallback.

## Privacy
Snapshot fields: `version`, `generatedAt`, `lang`, `streak`, and entries with prayer key and epoch ms instants (or rest kind). No name, coordinates, time zone or place name; the widget formats times in the device time zone. Stored in the app group (iOS) / private app storage (Android), on-device only.

## Delivered in this task
- `src/lib/widgetSnapshot.ts` (pure): `buildWidgetSnapshot`, `entryAt`, `nextRefreshAt`, with tests in `src/lib/__tests__/widgetSnapshot.test.ts`.
- Not done (needs the user's decision): dependency, config plugin, `app.json` change, widget UI, app-side writer to shared storage.

## Recommendation
Use `expo-widgets` (first-party, MIT, SDK 57 aligned), iOS first, with `enableAndroid` left off until the iOS widget is verified on a device. Cost: the project needs a development build / prebuild (no more Expo Go for the native part), an Apple App Group, and an extra iOS extension target on each EAS build. Widget UI is a separate small JS entry using `@expo/ui`. If the user does not want to leave the current managed/Expo Go workflow, skip widgets.

## Question for the user
Do you want a home-screen widget (next prayer + streak, "Shabbat shalom" during Shabbat / Yom Tov) badly enough to add `expo-widgets` (a config plugin that requires a development build and an iOS App Group, changing `package.json` and `app.json`)? If yes, iOS only first, or iOS and Android together?
