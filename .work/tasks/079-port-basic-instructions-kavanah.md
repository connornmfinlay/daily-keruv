# Port: Basic instructions mode and Kavanah notes switch
Status: done
Blocked by: 078

## Goal
Port from branch `siddur-minimal-english-instructions` (commit 632c4be; task file 056-basic-prayer-cues.md there), adapted to main.
User: "I want to choose whether to have basic instructions for when to bow and get up on my knees and hide all
of the extra commentary, it should only apply to when the main text is hebrew" (confirmed: every Hebrew-led
layout) and "I want to be able to pick if I show kavanah notes as well".

## Acceptance criteria
- Prefs: `instructions: 'full' | 'basic'` (default full) and `kavanahNotes: boolean` (default true), global
  (not per reader), through main's persist `version`/`migrate` (bump + test). On `/text-style` and in the
  quick "Aa" sheet (`QuickTextSheet`, siddur reader only), en/he strings.
- **Reuse main's bowing notes** (`src/content/siddur/amidahNotes.json`, note rows) as the Basic-mode cues; do
  NOT bring over the branch's `cues.json` wholesale. Only add what main lacks, from the branch's cues: Shema
  "cover your eyes" (SA OC 61:5), Baruch Shem "say quietly" (61:13), Ashkenaz Tachanun "rest your head on your
  arm" (131:1 / Rema), and the closing Modim bow if main's note doesn't cover it. Keep sources.
- Basic mode applies to Hebrew-led layouts (`he`, `heEnInstructions`, `koren`, `interlinear`,
  `sideBySide`): hide Sefaria note segments, instruction-only segments, instruction runs inside text and
  footnotes; keep prayer text, headings, today's inserts and the bundled note rows. In `heEnInstructions`
  the bundled notes show in English. `en` layout renders as full.
- Kavanah notes off: hides the inline kavanah notes/lesson links (`SectionKavanah`) but keeps the Amidah's
  compass button (the brief requires it).
- Tests: prefs migration, the Basic filter, render tests (basic vs full, en unchanged, kavanah off), Aa sheet.
  `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/textStyle.ts, src/state/textStyle.ts, src/components/useReadingStyle.ts, app/text-style.tsx,
  src/components/QuickTextSheet.tsx, src/lib/siddurText.ts, src/lib/siddurReader.ts, content/siddur/amidahNotes.json,
  src/components/siddur/{SiddurReader,SiddurRowView,SectionKavanah}.tsx, src/i18n/{en,he}.json, tests

- NOTE: Shema/Tachanun cues are basicOnly rows in amidahNotes.json (sources SA OC 61:5, 61:13, 131:1+Rema, carried over from the branch, not re-verified). Modim closing bow already covered by main's modim note. In Edot Arvit the source's own 'בלחש:' label stays next to the Baruch Shem cue in basic mode.
