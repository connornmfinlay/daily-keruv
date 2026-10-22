# Siddur: the list sometimes jumps back to earlier places while scrolling
Status: done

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
- User request (2026-10-22): make the section jump buttons (and the "Jump to the Amidah" chip) very slightly larger so they are easier to press: a bit more vertical padding, minHeight ~40, hitSlop ~6, same font and look.
- `scripts/check.sh` passes. Note anything that needs a device check.

## Files likely touched
- src/components/siddur/SiddurReader.tsx, src/components/siddur/useSectionTexts.ts, src/components/siddur/SiddurRowView.tsx, src/lib/siddurReader.ts (row keys), src/__tests__/siddur-screens.test.tsx

## Out of scope
- New siddur features.

## Finding (dev, 2026-10-22)
- Cause: `maintainVisibleContentPosition` was always on. On iOS (Fabric, `RCTScrollViewComponentView.mm` ~l.1060) and Android (`MaintainVisibleScrollPositionHelper.kt` `computeTargetView`) the native list picks as anchor the first subview from `minIndexForVisible` (+1 for the list header) whose frame bottom is past the scroll offset, before each mount, and scrolls by however far that view moved. With sticky section headers the pinned header is that view: its frame includes its `translateY`, which `ScrollViewStickyHeader` commits on Fabric via debounced `setTranslateY` (64 ms on iOS) and re-creates whenever the next header's `onLayout` changes. Right after a fresh mount (open, or a section button) the batches of rows (12, then 6 at a time) lay out and move the next header, so the pinned header's frame changes on each commit and the list is "corrected" by that delta: the view jumps back. Later scrolling does the same whenever a commit lands mid-scroll.
- Contributing: the list header changed height on open (`useSiddurDownload` sets `downloading` then `complete` on every open, so the DownloadBanner appeared and disappeared inside `ListHeaderComponent`).
- Keys: checked, they are stable (`${sectionId}-${n}` from `buildRows`; transforms derive from them). A texts refresh changes only the arrived section (plus the Avot bowing note moving back into it). `useSectionTexts` returned a new `{}` every render after a nusach switch; now one constant.
- Fix: mVCP only around "Show the earlier prayers": the press sets the anchor, then a frame later puts the sections back (set in the same commit, the native side would read it too late); the first drag turns it off. Off on every mount and jump. The download banner moved out of the list header into a slot above the list (the no-location note stays in the header, so it scrolls away).
- Device check (iOS first): open the siddur, tap section buttons, scroll during the first seconds; "Show the earlier prayers" keeps the view. After it, scrolling far up into the put-back sections may shift slightly as unmeasured rows replace the spacer estimate (mVCP is off then).
- Follow-up: the DownloadBanner shows only after the download has stayed unfinished for 300 ms (`BANNER_DELAY_MS`), so the downloading -> complete check on open never flashes it; the "show earlier" frame is cancelled on jump and unmount.
