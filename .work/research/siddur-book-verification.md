# Siddur and book ref verification (task 091, 2026-09-30)

Checked live against Sefaria and he.wikisource.org from this machine. Tools:
`scripts/check-siddur-refs.mjs`, `SIDDUR_LIVE=1 npx jest src/__tests__/siddurLive.test.ts`
(report: `siddur-validation.md`), `scripts/check-book-refs.mjs` (new), `scripts/verify-tanakh.mjs`,
`scripts/sefaria-text.mjs`, `scripts/sefaria-grep.mjs`.

## 023: siddur refs and Edot heading matches — verified
- `check-siddur-refs.mjs`: 245/245 refs (both nusachs) resolve with non-empty Hebrew in the requested version.
- Live suite, all fail-level checks pass: non-empty Hebrew (and English unless `hebrewOnly`), served
  versions = requested ones, every served version freely licensed (Veyiten Lekha excepted by decision),
  **every Edot text rule (`matchHe`) matches in each Amidah**, 19 blessing endings in order in every
  weekday Amidah, English counts reconciled.
- The 023 NOTEs (guessed Amidah child nodes, Tachanun/Avinu Malkeinu refs, parent nodes, Mincha/Maariv
  segment numbers, Edot false positives on Birkat Kohanim / Avinu Malkeinu) were fixed in later tasks;
  all now resolve and match. Ashkenaz Shacharit Divine Might 2–3 = בקיץ/מוריד הטל, 4–6 = בחורף/משיב
  הרוח + note: matches the rules.
- One warning only (not a failure): Edot `mincha/vidui` rule 1–10 starts at "וידוי", not at a heading.
- Open (behaviour, not a ref): in Aseret Yemei Teshuvah the regular endings "האל הקדוש" (Holiness of God 2)
  and "מלך אוהב צדקה ומשפט" (Justice 2) still show next to the ASY wording; the source's own instruction
  line ("בעשי"ת מסיים") is shown with it.

## 025: Daat Hebrew version title — corrected
- `he: ''` (Sefaria default) served "Daat Siddur Ashkenaz" [Public Domain] for every section using it
  (Al Hamichyah, Barachot Rishonot, Tefillat HaDerech, Borei Nefashot, Blessings on Sights, and the
  Rosh Chodesh Musaf / Half Kaddish leaves).
- `src/content/siddur/ashkenaz.ts`: `DAAT_HE` and `DAAT_HE_CC0_EN` `he: ''` → `he: DAAT_TITLE`
  ('Daat Siddur Ashkenaz'). Live suite re-run: served = requested, no "default requested" left.

## 032 books and Tanakh
| Item | Result |
|---|---|
| Talmud Hebrew `Wikisource Talmud Bavli` | verified, CC-BY-SA; first/last daf samples non-empty |
| Talmud daf ranges (38 tractates vs Sefaria `/api/shape`) | verified, all match |
| Berakhot English | **corrected**: `Berakhot, translated by A. Cohen, 1921` → `Tractate Berakot by A. Cohen, Cambridge University Press, 1921` (Public Domain; English on every daf 2–64) |
| Talmud **Shekalim** | **open**: not in the Bavli on Sefaria (`Shekalim 2a-2b` → "Could not find title"); its 21 units fail to load. Daf Yomi reads the Yerushalmi. Sefaria's own calendar maps Shekalim daf N to `Jerusalem Talmud Shekalim` segment ranges (e.g. 2 → 1:1:1-15, 3 → 1:1:35-2:12), but those don't match the text's current segmentation (1:1 has 16 segments), so no mapping was guessed. Free versions: Guggenheimer Hebrew and English, both CC-BY (would need a credit). |
| SA OC Hebrew `Maginei Eretz: Shulchan Aruch Orach Chaim, Lemberg, 1893` | verified, Public Domain |
| SA OC English `Sefaria Community Translation` | verified, CC0; missing on some simanim (e.g. 1), shown Hebrew only (by decision) |
| MB `On Your Way` (187–697) | verified, Public Domain (187 and 697 non-empty) |
| MB Wikisource titles 1, 15, 25, 100, 186 | verified via `action=parse`: all resolve with text; site licence CC BY-SA 4.0 (siteinfo rightsinfo) |
| Tanakh `Miqra according to the Masorah` / `The Holy Scriptures: A New Translation (JPS 1917)` | verified, CC-BY-SA / Public Domain; Genesis 1, Psalms 150, Malachi 3, II Chronicles 36, Exodus 18:1-20:23 non-empty in both |
| Tanakh chapter counts (39 books) | verified (`verify-tanakh.mjs`, 0 mismatches) |
| About (`about.books`, `about.wikisource`) licence claims | verified, all match the served licences |
| Orot / Tanchuma / Midrash Rabbah | verified gone: no book, ref or string left. Only `'orot'` as an arbitrary book id in `src/state/__tests__/reading.test.ts`, and "Tanchuma, Tzav" inside an MB citation in `actionMarks.json` (a source, not a book). |

## 038 Omer (sourced parts)
- Missed night: **corrected** in `src/content/omer.json` (en + he). "Count during the day without a blessing,
  then keep counting with a blessing" was cited as SA OC 489:8; it is **SA OC 489:7** ("שכח ולא בירך כל הלילה
  יספור ביום בלא ברכה") with **Mishnah Berurah 489:34** ("מכאן ולהבא סופר בכל לילה בברכה"). Now cited as
  489:7; MB 489:34. The whole-day case ("סופר בשאר ימים בלא ברכה") is 489:8: that citation was added to
  the second line. "Other authorities hold you may still bless" is supported by MB 489:36/38 (the view that
  each day is a separate mitzvah). "Practice differs between communities" is not stated in these sources: open.
- בעומר / לעומר: verified against Sefaria's siddurim. Siddur Ashkenaz (Metsudah) "היום … ימים שהם … בָּעֹֽמֶר"
  (Ashkenazi → בָּעֹמֶר, word at the end). Siddur Edot HaMizrach (Shaliehsaboo) "… ימים לָעֹֽמֶר, שֶׁהֵם …"
  (Sephardi → לָעֹמֶר). **Corrected** the Sephardi word order in `src/lib/omer.ts`: לָעֹמֶר now comes right
  after the days and before the weeks, as in the source (test added). All 49 counts in both traditions now
  match the source text letter for letter (nikud and punctuation ignored). The nikud itself was not proofread.
