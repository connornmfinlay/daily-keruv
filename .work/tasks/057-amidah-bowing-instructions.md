# Amidah: bundled bowing and stepping instructions
Status: done

## Goal
User request (2026-09-29): "add instructions to the Amidah for when to do the bowing". Add short, sourced, bilingual instruction rows at the right places in every weekday Amidah (Shacharit, Mincha, Maariv; both nusachim), tradition-aware.

## Acceptance criteria
- New bundled content `src/content/siddur/amidahNotes.json`: a list of notes `{ id, nusach: 'ashkenaz'|'edot'|'both', beforeHe: string, en, he, source }`. A note is shown as an instruction row immediately BEFORE the first segment of the Amidah (any Amidah section of Shacharit/Mincha/Maariv) whose `normaliseHe(normalizeDivineName(text,'standard'))` contains `beforeHe`. Shown once per service.
- Notes (wording warm and short; each with its source; practice differences stated):
  1. Before the Amidah (before `אדני שפתי תפתח`): take three steps forward, stand with feet together, face Jerusalem (SA OC 95:1; Rema OC 95:1 / MB 95:3 for the steps; OC 94:1).
  2. Start of Avot (before the first `ברוך אתה יהוה אלהינו ואלהי אבותינו`): Ashkenaz: bend the knees at "Baruch", bow at "Atah", straighten up at God's Name (SA OC 113:7; MB 113:12). Edot: bow at "Baruch" and straighten up before God's Name (SA OC 113:7). Both: bow again at "Baruch atah… Magen Avraham" at the end of this blessing (SA OC 113:1).
  3. Modim (before `מודים אנחנו לך`): bow at "Modim" and straighten up before God's Name; bow again at "Baruch atah… hatov shimcha" at the end (SA OC 113:1, 113:5). Say that the congregation's Modim (Modim deRabbanan) during the repetition is said while bowing (SA OC 127:1).
  4. Oseh Shalom (before `עשה שלום`): bow and take three steps back; at "Oseh shalom bimromav" turn/bow to the left, at "hu ya'aseh shalom aleinu" to the right, at "v'al kol Yisrael" bow forward; then stand a moment before stepping forward again (SA OC 123:1–2).
  5. Kedushah (before `קדוש קדוש קדוש` / `נקדישך`/`נקדש`): feet together; many rise on their toes at "Kadosh, kadosh, kadosh", "Baruch" and "Yimloch" (a widespread custom; Tur/Beit Yosef OC 125).
  6. A general line at note 2: "Do not bow at the start or end of other blessings" (SA OC 113:1).
- Where the source already prints a similar instruction (e.g. Edot "בברכת מודים יכרע…", Metsudah Modim note), keep the source's row as well; ours is a short, consistent version.
- `src/lib/siddurReader.ts`: `buildRows` (or a small new pure helper) inserts these rows with a new row flag `note: true`, `he`/`en` as instruction `Segment`s; unit tests with both nusachim's real segment shapes (copy 2–3 short sample segments into the test, not the whole text). Notes appear in Mincha and Maariv too (Ashkenaz: each blessing is its own section; the note attaches to whichever section holds the matching segment).
- `SiddurRowView` renders note rows in instruction style (small, muted) with a subtle bow icon or marker; layouts he/en/both respect the language choice. Screen test in `src/__tests__/siddur-screens.test.tsx` style.
- All wording carries "customs vary; ask your rabbi" once (in note 2), not on every note. Record every source as `- NOTE: verify …` in this task file for the double-check batch.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/siddur/amidahNotes.json, src/lib/siddurReader.ts, src/components/siddur/SiddurRowView.tsx, src/components/siddur/SiddurReader.tsx, src/lib/__tests__/siddurReader*.test.ts, src/__tests__/siddur-screens.test.tsx

## Out of scope
- Section order/content (056), the healing names (058), English-instructions layout (059).

- NOTE: verify Amidah notes sources (src/content/siddur/amidahNotes.json): steps: SA OC 94:1, 95:1, Rema OC 95:1, MB 95:3; avot (Ashkenaz): SA OC 113:1, 113:7, MB 113:12; avot (Edot): SA OC 113:1, 113:7; kedushah: Tur/Beit Yosef OC 125 (custom); modim: SA OC 113:1, 113:5, 127:1; oseh shalom: SA OC 123:1-2. Also verify the Hebrew wording.
