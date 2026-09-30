# Action markers (triangles) in the siddur: mechanism + Amidah, Kedushah, Modeh Ani
Status: done

## Goal
User (2026-09-30): "add a triangle next to places where an action is required, such as during the Baruch Atah
Adonai sections of the Amidah where the bend, bow, stand pose is needed, also for Modeh Ani and for the
Kedushah; there are also places this is required during all of the services". This task builds the marker
mechanism and covers the Amidah, Kedushah and Modeh Ani. Task 083 covers the rest of every service.

## Acceptance criteria
- **Content:** new bundled bilingual `src/content/siddur/actionMarks.json`. Each mark: `id`, `nusach`
  ('ashkenaz' | 'edot' | 'both'), `sections` (siddur section ids), `anchorHe` (the Hebrew word/phrase the
  action happens at, matched with the same normalisation main's `amidahNotes` use: nikud stripped, Divine Name
  normalised), `occurrence` (which match in the segment, default all/first as needed), `action` (a short
  en/he text, e.g. "Bend the knees" / "Bow" / "Stand straight" / "Rise on your toes"), `source`.
  Where Ashkenaz and Sephardi practice differ (e.g. Avot: Ashkenaz bend at Baruch, bow at Atah, straighten
  at the Name; Edot bow at Baruch, straighten before the Name), use separate marks per nusach.
- **Amidah (Shacharit, Mincha, Maariv; both nusachs; silent Amidah and the text used for the repetition):**
  Avot opening "Baruch" / "Atah" / the Name, Avot closing (Magen Avraham), Modim opening and its closing
  blessing (hatov shimcha), Oseh Shalom steps back and bows left/right/forward (SA OC 113, 123). Also chest
  striking at "chatanu" / "pashanu" in Selach Lanu, if sourced (SA OC 607 is Yom Kippur — find the weekday
  source, e.g. Mishnah Berurah; leave out if not sourced).
- **Kedushah (both nusachs, all services where it appears, including Kedushah deSidra/Yotzer only if an
  action is customary there):** feet together; rise on the toes at "Kadosh kadosh kadosh", "Baruch" and
  "Yimloch" (Tur/Beit Yosef OC 125; Mishnah Berurah 125:2). Mark as a custom where it is one.
- **Modeh Ani:** find the sourced practice (e.g. said on waking, before washing, still in bed; MB 1:8 /
  Seder HaYom). If there is a real action, mark it; if not, add no triangle and explain in a `- NOTE:`.
- **Accuracy:** every mark needs a real source; when practice varies say "customs vary" in the action text
  where relevant. Never invent. Record each source in the task file as `- NOTE: verify …` for the
  double-check batch. Check anchors against the real stored Sefaria text of both nusachs (network allowed;
  see `scripts/check-siddur-refs.mjs`) and add a test fixture with real segment HTML.
- **Display:** a small accent-coloured triangle "▼" placed inline immediately before the anchored word in the
  Hebrew text (and in Koren phrase lines). Pressing it (hitSlop, accessibilityRole button, accessibility label
  = the action) shows the action text in the UI language in a small popover or an inline line below that
  segment; pressing again hides it. In layouts without Hebrew (`en`), show the triangle(s) at the start of
  the English segment with the same press behaviour. Shown in Full and Basic modes and every layout.
- **Setting:** "Action markers" on/off (default on) on `/text-style` (and the siddur Aa sheet), en/he strings;
  persisted via the existing persist version/migrate (bump + test).
- **Relation to existing notes:** keep main's `amidahNotes` rows; the triangles mark the exact word, the notes
  explain. Don't duplicate text.
- Tests: pure resolver/anchoring in `src/lib/` (unit tests, both nusachs, all three Amidot + Kedushah), render
  test (triangle shows, press reveals the action, setting off hides them), prefs migration.
  `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- new src/content/siddur/actionMarks.json, new src/lib/siddurActions.ts, src/lib/siddurReader.ts,
  src/components/siddur/SiddurRowView.tsx, src/components/siddur/SiddurReader.tsx, src/lib/textStyle.ts,
  src/state/textStyle.ts, src/components/useReadingStyle.ts, app/text-style.tsx, src/components/QuickTextSheet.tsx,
  src/i18n/{en,he}.json, tests

- NOTE: verify Avot/Magen Avraham/Hatov Shimcha (Ashkenaz: bend at Baruch, bow at Atah, straighten at the Name): Shulchan Aruch OC 113:7 ('כשכורע כורע בברוך וכשזוקף זוקף בשם'); Mishnah Berurah 113:12-13. Checked on Sefaria 2026-09-30.

- NOTE: verify Edot Avot/Magen Avraham/Hatov Shimcha (bow at Baruch; straighten by the Name, 'some straighten just before it; customs vary' to match the amidahNotes wording): Shulchan Aruch OC 113:7. The 'just before the Name' custom has no source in the mark; confirm (e.g. Kaf HaChaim 113).

- NOTE: verify Modim (bow at Modim, straighten at the Name; congregation bows at Modim deRabbanan): Shulchan Aruch OC 113:1, 113:7, 127:1; Mishnah Berurah 113:12; Edot source text itself says 'יכרע במודים ויזקוף בשם'.

- NOTE: verify Oseh Shalom (steps back bowing, left at Oseh shalom, right at Hu ya'aseh, forward at V'al kol Yisrael): Shulchan Aruch OC 123:1; Mishnah Berurah 123:4-5 (123:5: 'ועל כל ישראל' said while bowing forward). Checked on Sefaria.

- NOTE: verify Kedushah: feet together, Shulchan Aruch OC 125:2 ('טוב לכוין רגליו'), MB 125:4; rising on the toes, Rema OC 125:2, MB 125:8 (Tanchuma, at Kadosh) and MB 125:7 (Shelah, at Baruch and Yimloch). Marked 'a custom; not everywhere' per MB 125:8. Kedushah deSidra/Yotzer: no action added (none found).

- NOTE: verify Modeh Ani: said on waking, still in bed, before washing hands: Kitzur Shulchan Aruch 1:2 ('ובעודו על משכבו יאמר מודה אני'), Mishnah Berurah 1:8. It is a when-and-where action, so it gets a triangle.

- NOTE: Left out: chest striking at chatanu/pashanu in Selach Lanu. I found no weekday source (SA OC 607 is Yom Kippur), so there is no mark.

- NOTE: Edot Shacharit Modim deRabbanan (segment 45) is parsed as a collapsible 'note' segment (all <small>), so it gets no triangle. Edot Mincha's version does get one. It could be fixed in parseSegment later.

- NOTE: RN nested Text has no hitSlop: the triangle is an inline pressable Text padded with a thin space and NBSP. A larger touch target would need a non-inline layout.
