# Siddur: the list still jumps backwards and forwards while reading (iOS)
Status: done

## Goal
User report (2026-10-29, iPhone, Expo SDK 58 / RN 0.88), after task 099: reading the Mincha Amidah, the list keeps jumping backwards and forwards to other places. It happens while scrolling down and even while holding a finger still on the screen. The elements that flash are further down in the order. Task 099's fix (maintainVisibleContentPosition only around "Show the earlier prayers") did not cure it. Find the real cause and fix it so the view never moves by itself.

## Orchestrator's hypothesis (unconfirmed)
The SectionList's virtualisation. Cells outside the render window (`windowSize={11}`, `maxToRenderPerBatch={6}`, `initialNumToRender={12}`) are replaced by spacer views whose height is *estimated* from the average measured cell length. Siddur rows vary hugely in height (one-line instructions vs long blessings, notes, action-marker lines), so every new batch changes the average. The spacer above the viewport then changes height and the content under the finger moves. That would explain jumps with no input, and cells further down "flashing" as the window is recomputed. The Ashkenaz Mincha Amidah has a section, so a sticky header, per blessing, which adds header re-layouts (`stickySectionHeadersEnabled`).

## Acceptance criteria
- **Confirm or refute the hypothesis:**
  - Read VirtualizedList / CellRenderMask / ListMetricsAggregator in node_modules/react-native (0.88) to see how spacer lengths are computed for unmeasured cells.
  - Write a small jest reproduction with mocked onLayout heights of very different sizes, showing whether the leading spacer changes length when later cells measure.
  - Record the finding in this task file. Also check whether anything else changes content height or offset without input: the sticky headers, the delayed download banner, SectionKavanah collapsing, the tachanun note, rows re-keyed by the action-mark transforms.
- **Fix it so content above the viewport never changes height while reading.** Preferred: remove virtualisation for the siddur reader.
  - Render the service in a plain ScrollView.
  - Mount progressively: render the first N sections, then append more as the user nears the end (onScroll / onEndReached-style threshold). Never unmount rows above the viewport. Memoise each section's rows so appending doesn't re-render earlier ones.
  - Keep section headers visible at the top: either one sticky "current section" bar computed from section offsets, or ScrollView `stickyHeaderIndices` if it stays smooth. Justify the choice.
  - Alternatively, if you show the jump is caused by something else, fix that instead, with evidence.
- **Keep the other behaviour working:**
  - Jump to a section (now a `scrollTo` to the measured section offset, after the sections up to it are mounted).
  - "Show the earlier prayers", or drop that mechanism if jump-by-scroll makes it unnecessary.
  - The kavanah notes, refuah link, Tachanun note, PrayedButton footer, download banner slot and all existing testIDs (update tests where the structure changes).
  - Performance: opening Shacharit must still show the first screen quickly. Mount progressively, don't render the whole service at once.
- **Tests:**
  - Appending sections never re-renders or re-keys earlier rows.
  - Jump-to-section calls scrollTo with the section's measured y.
  - No virtualised list (or no unmounting above the viewport).
  - The existing siddur screen tests pass.
- `scripts/check.sh` passes. List exactly what the user should try on the iPhone.

## Files likely touched
- src/components/siddur/SiddurReader.tsx, possibly new src/components/siddur/useProgressiveSections.ts, src/components/siddur/SiddurRowView.tsx (memo), src/__tests__/siddur-*.test.tsx

## Out of scope
- Content changes.

## Finding (dev, 2026-10-29): hypothesis confirmed
- RN 0.88 `VirtualizedList.render` sizes each spacer as `last.offset + last.length - first.offset` from
  `ListMetricsAggregator.getCellMetricsApprox`. An unmeasured cell gets `length = averageCellLength`, and
  its offset is `averageCellLength * index` when a higher cell has been measured, so it ignores the real
  offsets of the cells before it. The average changes on every new `onLayout`, so a spacer above the
  viewport changes height whenever cells *below* are measured.
- The render window (`computeWindowedRenderLimits`) binary-searches those same mixed real/estimated
  offsets for the visible range. Rendering the window changes the spacer, which changes the offsets, which
  picks a different window: a loop with no input. The closest sticky header above the window is kept
  mounted too (`_ensureClosestStickyHeader`), splitting the spacer.
- Evidence: `src/__tests__/siddur-virtualisation-repro.test.ts` drives RN's own `ListMetricsAggregator`,
  `CellRenderMask` and `computeWindowedRenderLimits`. (1) The spacer above changes height when later
  cells measure. (2) With a still offset, a siddur-like list flips forever between two windows with a
  different spacer above (in a random search, ~8-12% of lists did, with or without sticky headers). This
  matches the user's 4.4 s recording: Mincha's Amidah flips between "Justice..Rebuilding Jerusalem" and
  "Thanksgiving/Modim" every 0.2-0.5 s with no scrolling.
- Other sources checked: the download banner is outside the list and delayed (one shift at most, only if
  the download stays unfinished); SectionKavanah only changes on a tap; the Tachanun note is static; row
  keys stay stable when texts arrive (existing test). None move content by themselves.
- Fix: no virtualised list. A plain ScrollView with sections mounted progressively and never unmounted.
- Header choice: one "current section" bar over the text (absolute, pointerEvents none), worked out
  from the sections' measured tops on scroll. Not `stickyHeaderIndices`: RN's sticky headers re-commit
  their translate on every header layout, and task 099's jump came from the native view anchoring to a
  pinned header; an overlay changes no layout in the scroll content. Each section keeps its own heading
  in the text. "Show the earlier prayers" is dropped: a jump now keeps every section and scrolls.

## What to try on the iPhone
1. Open Mincha (Ashkenazi), scroll into the Amidah (Justice, Against Enemies, Thanksgiving, Modim), and
   hold a finger still for 10 s: nothing moves or flashes.
2. Scroll down through Shacharit slowly, then quickly: more sections appear below with no jump back.
3. Tap "Jump to Amidah", then a section button for an earlier and a later section: each lands on that
   section's heading.
4. The title bar pinned at the top matches the section being read, and tapping text or a link under it
   (e.g. a kavanah "Show note" or the refuah link) still works.
5. With the download still running, the banner does not push the text around while reading.
6. Reach the end of the service: the "Prayed" button is there.
