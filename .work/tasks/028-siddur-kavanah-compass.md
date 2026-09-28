# Siddur: inline kavanah notes + compass at the Amidah
Status: done
Blocked by: 014, 019, 027

## Goal
Connect the siddur to the flagship Kavanah section and the compass (docs/PRODUCT.md → Siddur: "Each prayer section links to its related Kavanah lessons, and shows short kavanah notes inline, which can be collapsed"; Compass: "reachable from the Amidah").

## Acceptance criteria
- `src/content/siddur/kavanahNotes.json`: short bilingual notes keyed by `SiddurSectionId` for at least: Modeh Ani/morning blessings, Asher Yatzar, Pesukei DeZimra, Barchu, Shema (first verse), Amidah (opening, Avot), Aleinu, Birkat HaMazon, Kriat Shema al HaMita. 1–3 sentences each, warm, beginner-level; where drawing on a source, cite it (e.g. SA OC 101:1, OC 61:5, Berakhot 31a) — paraphrase marked as paraphrase; no invented quotes. List any unsure source with `- NOTE: verify ...` in this task file.
- Reader: a collapsible "Kavanah" note above each section that has one (collapsed state remembered per section), plus links to related lessons (lessons whose `relatedPrayer` matches) that open `app/kavanah/[lessonId]`.
- Amidah sections: a "Face Jerusalem" button opening the compass screen.
- Marking a service as prayed: a satisfying "I davened Shacharit/Mincha/Maariv ✓" button at the end, awarding `prayerMarked` XP via the progress store (once per service per day) and counting the day for the joint streak (`dayCompleted`).
- Tests: notes render/collapse, lesson link navigation, compass button on Amidah only, XP awarded once per service per day.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/siddur/kavanahNotes.json, src/components/siddur/*, app/siddur/[service].tsx, src/state/progress.ts, src/state/streak.ts, src/i18n/{en,he}.json, tests

## Out of scope
- New kavanah lessons.

- NOTE: verify SA OC 61:5 (covering the eyes for the first verse of Shema) and OC 63:4 (kavanah required in the first verse) cited in kavanahNotes.json shema note

- NOTE: verify SA OC 98:1 (standing as before the Shechinah) and OC 101:1 (kavanah at least in Avot) cited in the amidah note

- NOTE: verify Berakhot 60b (morning blessings tied to waking; Asher Yatzar), Berakhot 32a (praise before requests, R. Simlai), Berakhot 4b (Shema on one's bed) and Deuteronomy 8:10 cited in kavanahNotes.json

- NOTE: Barchu is its own section only in Edot HaMizrach (Arvit); in Ashkenaz it sits inside the 'shema' section, so the barchu note shows only for Edot

- NOTE: Face Jerusalem shows only at the 'amidah' section (start of the Amidah), not on each of the 19 blessing sections
