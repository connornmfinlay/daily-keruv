# Kavanah: support several learning paths
Status: done

## Goal
Brief feature 14 calls Kavanah a flagship area with "learning paths". The code has one path
(`foundationsPath` in src/lib/kavanah.ts) wired in directly (Kavanah tab, LessonPlayer, SectionKavanah in the
siddur, journal, search, Home's daily lesson). New paths are being written as
src/content/kavanah/<id>.json with the same `Path` shape (tasks 094–097); make the app ready for them.

## Acceptance criteria
- src/lib/kavanah.ts: a `PATHS: Path[]` registry (foundations first) plus helpers: `findLesson(id)` →
  { path, lesson } across all paths, `allLessons()`, and `currentPath(chosenId, completedIds)` (the chosen path,
  else foundations; when the chosen one is finished, the first unfinished path in order). Keep
  `foundationsPath` exported for compatibility. A test asserts lesson ids are unique across PATHS.
- Settings/state: the user's chosen path id persisted on-device (existing settings or kavanah store).
- Kavanah tab: a list of path cards (title, description, progress ring, "Continue"/"Start"/"Done"); tapping
  opens the path's map (existing PathMap) on a route like `app/kavanah/path/[pathId].tsx` and sets it as the
  chosen path. With one path it still looks right.
- Home's "today's kavanah lesson" uses `currentPath`; LessonPlayer, SectionKavanah (lessons for a siddur
  section from every path), journal and search look lessons up across all paths.
- XP/badges unchanged (per-lesson XP as now). i18n en/he. Tests for the helpers and the tab.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/kavanah.ts, src/state/* (kavanah progress/settings), app/(tabs)/kavanah.tsx, app/kavanah/*,
  src/components/kavanah/*, src/components/siddur/SectionKavanah.tsx, src/lib/journal.ts, src/lib/search.ts,
  the Home kavanah card, src/i18n/{en,he}.json, tests

## Out of scope
- Writing new path content (094–097).

- NOTE: Home had no kavanah/reading card; added as task 098.
