# Home-screen widget (research first)
Status: parked (user chose not now, 2026-09-28)
Blocked by: 007, 010

## Goal
Decide whether a home-screen widget (next zman + streak) is feasible in this managed Expo app, and if so build a minimal one. A widget shows information without opening the app, but it must respect the Shabbat and Yom Tov rule.

## Acceptance criteria
- Write `.work/research/widgets.md`: what Expo SDK 57 supports for iOS (WidgetKit) and Android (app widgets) in a managed workflow (config plugins / `expo-widgets` or community packages), whether a development build or prebuild is required, licence and maintenance status of each option, and a recommendation. **Stop and ask the user before adding native dependencies that break the managed workflow.**
- If feasible: a small widget showing the next zman/prayer (from a snapshot the app writes to shared storage on each open and each background refresh, computed locally, no network) and the current streak.
- **Shabbat/Yom Tov rule:** during the candle-lighting to havdalah window the widget shows a rest message ("Shabbat shalom") instead of times, and does not count as "opening the app" (it must never wake the app's JS or record an open). Decide and document how the widget's own refresh behaves in that window; nothing that makes a network call.
- Privacy: the snapshot contains only the next zman label/time and the streak number; no name, no location beyond what is needed to draw it.
- Tests for the snapshot builder (pure); widget UI itself goes into the device double-check batch.
- `scripts/check.sh` passes.

## Files likely touched
- .work/research/widgets.md, src/lib/widgetSnapshot.ts, app.json (config plugin, only if approved), tests

## Out of scope
- Lock-screen or watch complications.
- NOTE: research + pure snapshot builder done (.work/research/widgets.md, src/lib/widgetSnapshot.ts). Widget itself needs expo-widgets (dev build + iOS App Group); awaiting user.
