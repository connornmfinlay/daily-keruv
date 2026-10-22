# Siddur: the list sometimes jumps back to earlier places while scrolling
Status: todo

## Goal
User report (2026-10-22): while reading the siddur, the app sometimes scrolls by itself back to a previous place. Find the cause and fix it, without breaking "jump to a section" or "Show the earlier prayers".

## Context (orchestrator's reading of `src/components/siddur/SiddurReader.tsx`, not yet confirmed)
- `maintainVisibleContentPosition={{ minIndexForVisible: 0 }}` is always on, although it is only needed for the moment "Show the earlier prayers" puts sections back above the view (commit 7749ae1). On a virtualised SectionList it re-anchors to the first visible cell whenever cells above the viewport change height, are measured late or are unmounted, which is known to make the list jump. It is suspect together with `removeClippedSubviews` on Android, variable-height text rows and sticky section headers.
- The `ListHeaderComponent` changes height while reading: the DownloadBanner appears and disappears with download progress or `lastError`, and "Show the earlier prayers" disappears after use.
- `useSectionTexts` reloads as the download progresses (`refreshKey`), so `sections` and every row are rebuilt; rows above the viewport may re-render and change measured height. `now` is stable (`useState` in `app/siddur/[service].tsx`).
- Other things to check: the action-marker / repetition / variant transforms creating new row keys between renders (which would remount cells); `key={jumps}`; any focus- or layout-driven scroll in SiddurRowView or SectionKavanah (collapsible notes changing height above the view).

## Acceptance criteria
- Identify the actual cause(s), with evidence (e.g. which re-render or prop triggers the jump; stable vs unstable `keyExtractor` keys between renders; header height changes). Write the finding in this task file.
- Fix it. Likely shape: enable `maintainVisibleContentPosition` only while "Show the earlier prayers" is inserting content (turn it off again once the inserted sections have laid out), or replace that mechanism with an explicit offset correction. Also keep row keys stable across re-renders, avoid rebuilding unchanged sections when unrelated texts arrive, and keep the list header's height stable (e.g. move the download banner out of the list header, or give it a fixed slot).
- Jump-to-section and "Show the earlier prayers" (the view stays put when earlier sections are added) still work; Android and iOS.
- Tests: keys are stable across a texts refresh (same section → same keys); `maintainVisibleContentPosition` is not set during normal reading and is set only around "show earlier"; the header does not change height when the download banner state changes (or the banner lives outside the list). Existing siddur screen tests pass.
- `scripts/check.sh` passes. Note anything that needs a device check.

## Files likely touched
- src/components/siddur/SiddurReader.tsx, src/components/siddur/useSectionTexts.ts, src/components/siddur/SiddurRowView.tsx, src/lib/siddurReader.ts (row keys), src/__tests__/siddur-screens.test.tsx

## Out of scope
- New siddur features.
