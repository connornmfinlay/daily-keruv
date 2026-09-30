# Siddur: bigger tap target for action triangles; tidy the Edot "בלחש:" label
Status: todo

## Goal
Follow-ups from tasks 079/082/083:
1. The inline action triangle (rendered in src/components/siddur/SiddurRowView.tsx from `splitActionMarks`) is a
   nested `<Text>` with no hitSlop, so it is hard to tap on a phone.
2. In Edot Arvit the source's own "בלחש:" label is shown next to the app's Baruch Shem cue, so the instruction
   reads twice.

## Acceptance criteria
- The triangle is easier to tap: e.g. pad it with a few non-breaking/thin spaces inside the pressable Text,
  enlarge the glyph slightly, or wrap it so it gets a ≥ 32pt effective target, without changing line height or
  breaking RTL/LTR text flow. Explain the choice in one line in the code.
- Where the Baruch Shem cue (the `quietLine` logic in src/lib/siddurText.ts and/or `baruchShem` in
  src/content/siddur/amidahNotes.json) is shown, the source's short "בלחש:" label is not also shown (or the cue
  is not added when the source already says it). Other services and Ashkenaz unchanged.
- Tests for both. `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/components/siddur/SiddurRowView.tsx, src/lib/siddurText.ts (quietLine, ~l.250 and ~l.342), tests

## Out of scope
- New action marks or source changes.
