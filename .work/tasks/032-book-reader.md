# Bite-sized book reader (Learn tab)
Status: todo
Blocked by: 016, 022, 026

## Goal
Daily bite-sized study of the chosen books (docs/PRODUCT.md → Books: Talmud Bavli (Daf Yomi option), Midrash (Rabbah, Tanchuma), Orot, Shulchan Aruch (tradition-aware: Rema glosses shown for Ashkenazi, hidden for Sephardi), Mishnah Berurah (Ashkenazi)). Licences and versions: `.work/research/sefaria.md` §B — request versions explicitly; show Hebrew only where no free English exists. No Tanya.

## Acceptance criteria
- `src/content/books.ts`: book catalogue `{ id, titleEn, titleHe, sefariaIndex, versions: { he, en? }, unit: 'daf'|'chapter'|'siman'|'section', tradition?, source: 'sefaria'|'wikisource' }`. Talmud: Hebrew Wikisource-on-Sefaria (CC-BY-SA) Hebrew; English only for Berakhot (A. Cohen 1921, PD). Midrash Rabbah: English "The Sefaria Midrash Rabbah, 2022" (CC-BY) + free Hebrew per §B. Tanchuma: Torat Emet Hebrew + CC-BY English per §B. Orot: Wikisource Hebrew. SA Orach Chaim: Maginei Eretz (PD) Hebrew + Community (CC0) English. Mishnah Berurah: Sefaria "On Your Way" (PD) for simanim 187–697; simanim 1–186 via Hebrew Wikisource MediaWiki API (`action=parse`, page `משנה ברורה על אורח חיים <siman in Hebrew letters>`) — implement a small `src/services/wikisource.ts` fetcher with gematria helper (tested) and CC-BY-SA credit.
- `src/lib/reading.ts` (pure): chunking of a fetched unit into bite-size chunks (~120–200 Hebrew words or a whole short segment, never mid-segment), `nextChunk(progress)`, `dafYomiFor(date)` (use @hebcal/core's DafYomi), tradition filter for Rema glosses (text after "הגה" marked; hidden for Sephardi), tested.
- `app/(tabs)/learn.tsx`: "Today's reading" card (continue where you left off), book list with progress rings, Daf Yomi toggle for Talmud. `app/learn/[bookId].tsx` reader using the siddur text styles/parser (single column, he/en by layout pref), "Done ✓" awards `learningChunk` XP once per chunk and counts the day for the joint streak; prefetches the next 3 chunks via the text store.
- Credits screen updated with any new sources (CC-BY-SA Wikisource).
- Tests with mocked store/fetch: chunking, daf yomi, Rema filter, Wikisource fetch + gematria, reader XP once.
- `scripts/check.sh` passes. List any version titles you could not confirm as `- NOTE: verify` (Sefaria is unreachable in the cloud container).

## Files likely touched
- src/content/books.ts, src/lib/reading.ts, src/services/wikisource.ts, app/(tabs)/learn.tsx, app/learn/[bookId].tsx, src/components/learn/*, src/state/reading.ts, app/about.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Tanakh/Mishnah/Pirkei Avot (later), search.

- NOTE: verify: Sefaria version titles in src/content/books.ts are unconfirmed (Sefaria unreachable): 'Wikisource Talmud Bavli', 'Berakhot, translated by A. Cohen, 1921', 'Daat Midrash Rabbah' + fallback 'Wikisource Midrash Rabbah', 'The Sefaria Midrash Rabbah, 2022', 'Torat Emet 357', 'Midrash Tanhuma, translated by Samuel A. Berman', 'Midrash Tanhuma, translated by John T. Townsend', 'Wikisource Orot', 'Maginei Eretz: Shulchan Aruch Orach Chaim, Lemberg, 1893', 'Sefaria Community Translation', 'On Your Way', 'Miqra according to the Masorah', 'The Holy Scriptures: A New Translation (JPS 1917)'.

- NOTE: verify: refs/node names: Talmud daf refs as 'Berakhot 2a-2b' (and Tamid starting 25), Tanchuma parasha node spellings, Orot section node names (OROT_SECTIONS are guesses), Bereshit Rabbah 100 / Shemot Rabbah 52 chapters; Wikisource MB page titles use letters without gershayim (e.g. 'קפו').

- NOTE: verify: Rema gloss is assumed to run from 'הגה' (en 'REMA:'/'Hagahah:') to the end of the se'if; check against Maginei Eretz markup.

- NOTE: @hebcal/core 6 no longer ships DafYomi; added @hebcal/learning (BSD-2) and import '@hebcal/learning/dafYomiBase'. Kinnim and Middot days show a 'Mishnah only' message. Text store routes 'wikisource:'-prefixed refs to src/services/wikisource.ts. Parsha 'Read it' now opens /learn/parsha?ref=... (Tanakh versions above).

- NOTE: idea: Sefaria returns its default English when a book has none; the reader discards it, but requesting only Hebrew would save bytes (needs a sefaria.ts option).
