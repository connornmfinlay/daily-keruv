# Parsha of the week: recap + explanation
Status: todo
Blocked by: 005, 026

## Goal
docs/PRODUCT.md feature 5: a recap and a beginner-friendly explanation of the weekly parsha, offline and small.

## Acceptance criteria
- `src/content/parsha/*.json` — one small file per parsha (54, including combined-parsha handling done in code): `{ id (hebcal name), titleEn, titleHe, recapEn, recapHe (4–6 sentences each), themes: [{en,he}] (2–3 short "big ideas"), questionEn, questionHe (a discussion question for the couple), refs: string[] (Sefaria-style chapter/verse ranges) }`. Accurate plot summaries of the Torah text only; any interpretive idea attributed ("Rashi explains…") only if well known and correct, else phrased as a question. Loaded lazily per parsha (dynamic require map), not all into memory.
- Combined parshiot (e.g. Vayakhel-Pekudei): show both recaps.
- `app/parsha.tsx` (from the Home parsha card): title, Hebrew date range of the week, recap, themes, couple discussion question, and "Read it" linking to the first aliyah text via the book reader/text store when available.
- Content test: all 54 present, en+he everywhere, ids match hebcal parsha names; render test.
- `scripts/check.sh` passes. List any uncertain interpretive statements as `- NOTE: verify`.

## Files likely touched
- src/content/parsha/*.json, src/lib/parsha.ts, app/parsha.tsx, src/components/ParshaCard.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Haftarah, audio.

- NOTE: verify: all 54 refs (Sefaria/Hebrew verse numbering) written from memory; check boundaries esp. Yitro 20:23, Vayikra 5:26/Tzav 6:1, Chukat 22:1, Pinchas 30:1, Ki Tavo 29:8.

- NOTE: verify: attributed/interpretive statements: Balak question (Rashi on Num 24:5, tent doors not facing each other); Korach question (Pirkei Avot 5:17); Kedoshim theme (Rabbi Akiva, 'klal gadol', Sifra); Tazria (tzara'at linked to lashon hara, Arachin 15b); Chukat (Miriam's well, Taanit 9a); Vaera (four cups = four expressions, Yerushalmi Pesachim 10:1); Vayakhel (39 melachot from the Mishkan, Shabbat 49b); Emor (eye for an eye = money, Bava Kamma 84a); Vayeilech (mitzvah to write a Sefer Torah from Deut 31:19, Sanhedrin 21b).

- NOTE: verify: factual claims: Tetzaveh 'Moses' name does not appear'; Ki Teitzei '74 mitzvot per Sefer HaChinuch'; Bo 'first mitzvah given to Israel as a people'; Beha'alotcha 'El na refa na lah' as five words. Hebrew recaps should get a native-speaker read.

- NOTE: 'Read it' is rendered disabled with a 'coming soon' line (ParshaView) until the book reader (032) exists; 032 should wire it to open refs[0].
