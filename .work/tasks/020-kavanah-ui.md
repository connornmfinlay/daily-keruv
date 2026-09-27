# Kavanah section UI + lesson player
Status: done
Blocked by: 004, 017, 019

## Goal
A big, inviting Kavanah tab: path map, lesson player, progress and XP.

## Acceptance criteria
- `app/(tabs)/kavanah.tsx`: path overview as a winding "road up to Jerusalem" map of units/lessons (react-native-svg), completed/current/locked states, path progress ring.
- `app/kavanah/[lessonId].tsx`: lesson player rendering each block type (text, source card with ref, reflect with a private on-device note field, practice, quiz with instant feedback), a satisfying completion screen (XP gained via `applyAction`, confetti-like SVG/Animated burst, haptic).
- Persisted store `src/state/progress.ts` (completed lesson ids, notes, XP state from src/lib/progress.ts).
- Content shown in the current language; RTL-safe layout.
- Render tests: overview shows units; lesson player completes a lesson and awards XP once.
- `scripts/check.sh` passes.

## Files likely touched
- app/(tabs)/kavanah.tsx, app/kavanah/[lessonId].tsx, src/components/kavanah/*, src/state/progress.ts, src/i18n/{en,he}.json, tests

## Out of scope
- Partner sync of progress.

- NOTE: Lesson XP comes from XP_RULES.kavanahLesson via applyAction; the per-lesson 'xp' field in content is currently unused (both 20). Reflection notes are keyed lessonId#blockIndex, so reordering blocks would orphan notes.
