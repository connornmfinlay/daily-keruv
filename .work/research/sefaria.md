# Sefaria research: citations, licences, siddur structure

Checked against sefaria.org on 2026-09-28 (API v3 texts, `api/texts/versions`, `api/v2/raw/index`).
The licences below are the labels Sefaria shows for each version.

## A. Citation fixes

Every `source` in `kashrutFacts.json` (25), `shabbatFacts.json` (23) and `mitzvot.json` (43) was checked.
Items without a `source` were skipped. All Chumash/Tanakh refs exist and match their facts.

| File | id | Old source | New source | Text changed |
|---|---|---|---|---|
| kashrutFacts | glatt | Shulchan Aruch, Yoreh De'ah 39 | Shulchan Aruch, Yoreh De'ah 39:10; Rema, Yoreh De'ah 39:13 | no |
| kashrutFacts | fish-and-meat | Pesachim 76b; Shulchan Aruch, Yoreh De'ah 116:2 | Pesachim 76b; Shulchan Aruch, Yoreh De'ah 116:2-3 | no |
| shabbatFacts | thirty-nine-melachot | Mishnah Shabbat 7:2 | (unchanged) | yes: "cooking" → "baking" (בישול → אפייה). The Mishnah lists אופה; cooking is only a derivative |
| shabbatFacts | melachot-from-mishkan | Shabbat 49b | Shabbat 49b; Rashi on Shemot 31:13 | no |
| shabbatFacts | havdalah-order | Pesachim 103a | Pesachim 103a; Rema, Orach Chaim 298:2 | no |

Confirmed and left as they were:
- `bishul-yisrael-sephardi` / `-ashkenazi`: both are in **YD 113:7**. The Mechaber says only placing the food counts; the Rema says lighting or stoking the fire is enough, "וכן נוהגין".
- `glatt`: YD 39:10 is the Mechaber (any adhesion is treif, no rubbing). The lenient Rema (rubbing is allowed) is at 39:13.
- `kiddush-on-bread`: **OC 272:9** confirmed. On Friday night, without wine, kiddush is over bread and not beer (Rosh); the Rema agrees.
- `fish-and-meat`: 116:2 is the ban. The "eat and drink something in between" practice is the Rema at 116:3, so the range was widened.
- `havdalah-order`: Pesachim 103a covers the order (יקנה"ז). The "more than one wick" detail comes from the Rema at OC 298:2 (a candle with two wicks counts as an אבוקה).
- Notes (no change): `candle-blessing-ashkenazi`, Rema OC 263:5, says to put a *hand in front of the candles*; "covering the eyes" is today's common form of this. `waiting-ashkenazi`, Rema YD 89:1, mentions six hours and one hour; the three-hour German custom is correct but isn't in the Rema.

## A5. Pending 019 corrections (`src/content/kavanah/foundations.json`, not applied)

| Lesson / block | Current ref | Finding | Wanted change |
|---|---|---|---|
| foundations-shema-halacha [1] | SA OC 60:5 | The "mitzvot need intention, and this is the halacha" ruling is in **OC 60:4**. 60:5 is about the first verse of Shema. | ref → `Shulchan Arukh, Orach Chayim 60:4` |
| foundations-shema-halacha [2] | SA OC 63:4 | The paraphrase is correct but leaves some out. The text reads: "the main kavanah is in the first verse; if one did not focus then, one has not fulfilled the obligation **and must go back and say it again**; even the view that mitzvot don't require intention agrees here." | Add to en: "…and must say it again. Even those who hold that mitzvot do not need intention agree here." he: "…וחוזר וקורא. ואפילו למאן דאמר מצוות אינן צריכות כוונה מודה כאן." |
| foundations-what-rambam [1] | Mishneh Torah, Prayer 4:15-16 | Matches: 4:15 says a prayer without kavanah is not prayer; 4:16 says clear the heart, stand before the Shechinah, sit a little first, and don't pray like someone dropping a load. The lesson leaves out the ruling that **you repeat a prayer said without kavanah** (4:15), which is optional to add. | none needed |
| foundations-shema-eyes [1] | Berakhot 13b | Confirmed. Rebbi "passed his hands over his face" (מעביר ידיו על פניו), which is the Gemara's wording. The lesson's Hebrew has "ידו על פניו" (singular). | he: "ידיו"; en: "hands" |
| foundations-shema-eyes [2] | (text says "the Shulchan Aruch records this") | **SA OC 61:5** confirmed: "נוהגין ליתן ידיהם על פניהם בקריאת פסוק ראשון…" | add a source block with ref `Shulchan Arukh, Orach Chayim 61:5` |
| foundations-what-heart [1] | Sanhedrin 106b | The Gemara reads **"הקדוש ברוך הוא ליבא בעי"**, not "רחמנא ליבא בעי" (that popular form comes via Rashi and later sources). | he: "הַקָּדוֹשׁ בָּרוּךְ הוּא לִבָּא בָּעֵי"; en: "The Holy One, blessed be He, desires the heart." |
| foundations-shema-first-verse [2] | Berakhot 13b | Confirmed: "עד כאן צריכה כוונת הלב, דברי ר' מאיר… הלכה כר' מאיר". | none |

Also verified with no change needed: Mishnah Berakhot 2:1; Berakhot 13a ("mitzvot require intent"); Berakhot 17a; I Samuel 1:13;
Berakhot 31a; Mishnah Berakhot 5:1; SA OC 98:1; SA OC 101:1; Berakhot 35a; Psalms 24:1; Berakhot 40b; SA OC 5:1; Deut 8:10.

## B. Licences

"Free" means CC0, PD, CC-BY or CC-BY-SA. Coverage is from sampling 5–9 refs spread across each work.

| Item | Sefaria index | Hebrew version (licence) | English version (licence) | Complete? | Notes |
|---|---|---|---|---|---|
| Siddur Ashkenaz, weekday | `Siddur Ashkenaz` | The Metsudah siddur, 1981 (CC-BY) | Translation based on the Metsudah linear siddur, Avrohom Davis, 1981 (CC-BY) | he+en in 171 of 193 weekday/berachot nodes | **Free English exists.** No English for: Rosh Chodesh Hallel, Al Hamichyah, Borei Nefashot, sights/sounds blessings (their Hebrew is Daat, PD). CC-BY needs attribution. Also: Singer 1915 (PD) is listed but sparse. |
| Siddur Edot HaMizrach, weekday | `Siddur Edot HaMizrach` | Shaliehsaboo Edition (CC0); Torat Emet 357 (PD) | Sefaria Community Translation (CC0) | Hebrew complete; **English partial** | English is missing entirely for: Hanna's Prayer, Morning Prayer, Hodu, Torah Reading, Uva LeSion, Beit Yaakov, Song of the Day, Al Hamihya, Hallel, Hanukkah. It's thin in Pesukei D'Zimra (5/26), Vidui (9/34), Petichat Eliyahu (1/11) and the Amidah (91/108). **No complete free English.** |
| Siddur Sefard | `Siddur Sefard` | Metsudah 1981 (CC-BY); Torat Emet 357 (PD) | Metsudah (CC-BY), partial | en in ~41/67 weekday nodes | This is Nusach Sefard (Chassidic), **not** Edot HaMizrach, so it can't stand in for the Sephardi nusach. |
| Transliteration (Shema, Kaddish, Amidah opening) | – | – | Only "Mourner's Kaddish in Aramaic Transliteration" (unknown, from myjewishlearning) and Koren Shalem transliterations (**CC-BY-NC**) | – | **No usable transliteration on Sefaria.** |
| Talmud Bavli | `Berakhot` etc. | William Davidson (**CC-BY-NC**); Wikisource Talmud Bavli (CC-BY-SA, unvocalised, complete) | William Davidson (**CC-BY-NC**); A. Cohen 1921 (PD, **Berakhot only**, complete); Community (CC0, fragments) | en free: Berakhot only | Other tractates have **no free English** (the Community translation is a few segments per daf). |
| Midrash Rabbah | `Bereshit Rabbah` | TE default (unknown); Daat (PD) + Wikisource (CC-BY-SA), complete only when combined | The Sefaria Midrash Rabbah, 2022 (CC-BY) | en complete (also Shemot Rabbah) | Free Hebrew needs Daat + Wikisource merged; the default TE Hebrew has no licence. |
| Midrash Tanchuma | `Midrash Tanchuma` | Torat Emet (PD) | Berman, Tanhuma-Yelammedenu (CC-BY) for Bereshit–Shemot; Townsend, **Buber recension** (CC-BY) for Vayikra–Devarim | en ~complete across the two | The two English translations are of different recensions. |
| Tanya | `Tanya` | Kehot (**CC-BY-NC**) | Kehot (**CC-BY-NC**); Community (CC0, 2/8 sampled) | – | **Not usable in Hebrew or in English** as digitised on Sefaria. |
| Orot | `Orot` | Wikisource (CC-BY-SA) | Community (CC0, 1/5 sampled) | Hebrew yes | **No free English** in practice. |
| SA Orach Chaim | `Shulchan Arukh, Orach Chayim` | Maginei Eretz, Lemberg 1893 (PD), complete | Community (CC0), 8/9 sampled; default English is Dinovitser (unknown licence) | mostly | The Rema's glosses are **in the same text**, inline after "הגה" (en: "REMA:"/"Hagahah:"), not a separate book. Request the CC0 version explicitly. |
| Mishnah Berurah | `Mishnah Berurah` | On Your Way (PD), 5/8 sampled (not the early simanim); Wikitext / eu5 (unknown) | Community (CC0), 1/8 sampled | no | **No free English** in practice; the free Hebrew is partial. |

## C. Siddur structure

Refs can be pasted straight into `/api/v3/texts/<ref>`. Segment numbers are 1-based (`<ref> N` or `<ref>.N`).

### Siddur Ashkenaz (fine-grained nodes; prefix `Siddur Ashkenaz, `)

| Part | Ref |
|---|---|
| Birchot HaShachar | `Weekday, Shacharit, Preparatory Prayers, Morning Blessings` (also `…, Torah Blessings`, `…, Elokai Neshama`, `…, Tzitzit`) |
| Pesukei DeZimra | `Weekday, Shacharit, Pesukei Dezimra` (children: Introductory Psalm … Yishtabach, Half Kaddish) |
| Shema and brachot | `Weekday, Shacharit, Blessings of the Shema` (Barchu, First/Second Blessing before Shema, Shema, Blessing after Shema) |
| Amidah | `Weekday, Shacharit, Amidah` (19 blessing nodes: Patriarchs … Peace, plus Kedushah, Concluding Passage) |
| Tachanun | `Weekday, Shacharit, Post Amidah, Tachanun` (For Monday and Thursday, Nefilat Apayim, God of Israel, Shomer Yisrael, Half Kaddish); `…, Post Amidah, Vidui and 13 Middot`; `…, Avinu Malkenu` |
| Hallel | `Festivals, Rosh Chodesh, Hallel` (Berakhah before, Psalm 113–118, Berakhah after); **Hebrew only** |
| Kriat HaTorah (Mon/Thu) | `Weekday, Shacharit, Torah Reading` (Removing the Torah from Ark / Reading from Sefer / Returning Sefer to Aron) |
| Ashrei / U'va LeTzion | `Weekday, Shacharit, Concluding Prayers, Ashrei`; `…, Uva Letzion` |
| Aleinu | `Weekday, Shacharit, Concluding Prayers, Alenu` |
| Mincha | `Weekday, Minchah, Ashrei`; Amidah `Weekday, Minchah, Amida` (**"Amida"**, with a Kedushah node spelled "Keduasha"); Tachanun `Weekday, Minchah, Post Amidah, Tachanun`; `Weekday, Minchah, Concluding Prayers, Alenu` |
| Maariv | `Weekday, Maariv, Blessings of the Shema`; `Weekday, Maariv, Amidah`; `Weekday, Maariv, Sefirat HaOmer`; `Weekday, Maariv, Alenu` |
| Kriat Shema al HaMita | `Weekday, Maariv, Keri'at Shema al Hamita` |
| Birkat HaMazon | `Berachot, Birkat HaMazon` |
| Me'ein Shalosh | `Berachot, Birkat Hanehenin, Eating, Brachot Achronot, Al Hamichyah` (Hebrew only; Borei Nefashot is the sibling node) |
| Asher Yatzar | `Weekday, Shacharit, Preparatory Prayers, Asher Yatzar`. **Not** `Berachot, Asher Yatzar Etchem Badin`, which is the cemetery blessing. |
| Brachot on food | `Berachot, Birkat Hanehenin, Eating, Barachot Rishonot` (sic; Daat he + CC0 en) |
| Tefilat HaDerech | `Berachot, Tefillat HaDerech` (Daat he + CC0 en) |

Calendar inserts are **inline segments** within the blessing nodes (Shacharit shown; Mincha and Maariv are the same):
Zachreinu `…Amidah, Patriarchs 4` · Morid HaTal / Mashiv HaRuach `…Divine Might 3` / `5` · Mi Chamocha (ASY) `…Divine Might 8` ·
HaMelech HaKadosh `…Holiness of God 3` · V'Ten Tal U'Matar `…Prosperity 5` (one segment with the instruction; no separate V'Ten Beracha text) ·
HaMelech HaMishpat `…Justice 3` · Ya'aleh V'Yavo `…Temple Service 3` · Al HaNissim `…Thanksgiving 6` + Chanukah `7` / Purim `8` · Uchtov (ASY) `…Thanksgiving 10` ·
B'Sefer Chaim `…Peace 2` · Aneinu `Weekday, Minchah, Amida, Response to Prayer 3`. Separate nodes: `Festivals, Prayer for Dew`, `Festivals, Prayer for Rain` (the Musaf piyyutim).

### Siddur Edot HaMizrach (coarse nodes; prefix `Siddur Edot HaMizrach, `)

| Part | Ref |
|---|---|
| Birchot HaShachar | `Preparatory Prayers, Morning Blessings` (Asher Yatzar is segment 5); `Preparatory Prayers, Torah Blessings` |
| Pesukei DeZimra | `Weekday Shacharit, Hodu`; `Weekday Shacharit, Pesukei D'Zimra` |
| Shema and brachot | `Weekday Shacharit, The Shema` |
| Amidah | `Weekday Shacharit, Amida` (one node, 108 segments, which include Avinu Malkeinu 74–106) |
| Tachanun | `Weekday Shacharit, Vidui` (Vidui, 13 Middot, Nefilat Apayim) |
| Hallel | `Rosh Hodesh, Hallel` (Hebrew only) |
| Kriat HaTorah | `Weekday Shacharit, Torah Reading` (Hebrew only) |
| Ashrei / U'va LeTzion | `Weekday Shacharit, Ashrei`; `Weekday Shacharit, Uva LeSion` |
| Aleinu | `Weekday Shacharit, Alenu` |
| Mincha | `Weekday Mincha, Offerings`; `Weekday Mincha, Amida`; `Weekday Mincha, Vidui`; `Weekday Mincha, Alenu` |
| Maariv (Arvit) | `Weekday Arvit, Barchu`; `Weekday Arvit, The Shema`; `Weekday Arvit, Amidah` (**"Amidah" here, "Amida" in Shacharit/Mincha**); `Weekday Arvit, Alenu`; Omer is top-level `Counting of the Omer` |
| Kriat Shema al HaMita | `Bedtime Shema` |
| Birkat HaMazon | `Post Meal Blessing` |
| Me'ein Shalosh | `Al Hamihya` (Hebrew only) |
| Asher Yatzar | `Preparatory Prayers, Morning Blessings 5` |
| Brachot on food | `Blessings on Enjoyments` |
| Tefilat HaDerech | `Assorted Blessings and Prayers, Traveler's Prayer` |

Inserts are segments inside `Weekday Shacharit, Amida` (Mincha and Arvit use different numbering, so find them by their `<small>` headings rather than hard-coding):
Zachreinu inline in `3` · Morid HaTal / Mashiv HaRuach `5` (both in one segment, with `<small>בקיץ:</small>` / `<small>בחורף:</small>`) · Mi Chamocha inline in `6` ·
HaMelech HaKadosh inline in `10` · Aneinu (chazan) `15–17`, (individual, in Shema Koleinu) `30–31` · **Summer "Barchenu" `19–20` / winter "Barech Aleinu" (V'Ten Tal U'Matar) `21–22`: two whole alternative blessings** ·
HaMelech HaMishpat inline in `24` · Ya'aleh V'Yavo `34–39` (with the Rosh Chodesh / Pesach / Sukkot variants as separate segments `36–38`) · Al HaNissim `46–49` (Chanukah `48`, Purim `49`) · Uchtov inline in `50` · B'Sefer Chaim inline in `66`.

## Markup notes

Samples: `.work/research/sefaria-sample-ashkenaz.json` (`Patriarchs 3-4`), `.work/research/sefaria-sample-edot.json` (`Amida 9-10`).

- **Segmentation**: one segment is one paragraph or one whole blessing, **not phrase lines**. Line-break layout will have to split them itself (on `:` / `,` or by length). `<br>` is rare (~50 in 1,171 Metsudah segments; 100 in 1,214 Edot).
- **Metsudah he (Ashkenaz)**: the opening word is in `<b>`. Instructions are in `<small>`, either inline (`<small>בעשי"ת:</small> זָכְרֵֽנוּ…`) or as **whole segments of halachic notes** (e.g. `Patriarchs 1`, `5`), which need filtering or styling. Some passages carry cantillation (U+0591–U+05AF) and meteg. The Name is written out in full, `יְהֹוָה`.
- **Metsudah en**: instructions in `<i>`. Footnotes are `<sup class="footnote-marker">N</sup><i class="footnote">…</i>`, with **nested `<i>` inside the footnote**, so a non-greedy regex strip breaks; use a parser or depth counting. The first segment of the Amidah is a long preface ("Fundamentals of Kuzari…"). The Name is "Adonoy".
- **Edot he (Shaliehsaboo)**: headings in `<big><b>…</b></big>`; the opening word in `<b>`; instructions in `<small>`, sometimes nested `<small><small>`. The chazan's Kedushah is wrapped in `<small>`. Tanakh verses carry te'amim. **Kabbalistic vocalisations of the Name vary by blessing** (`יֹהֵוָהֵ`, `יַהַוַהַ`, `יֵהֵוֵהֵ`, `יוהוווהו`), which is a display decision. A few U+200F (RLM) characters and double spaces appear.
- **Edot en (Community)**: `&amp;` is escaped in the JSON string (1,400+ times), so it needs HTML-unescaping. It uses "L·rd", "G·d" (middle dot), and instructions in parentheses such as "(summer)" and "(10 days of repentance – the Holy King)". Segment counts differ from the Hebrew (Amida: 106 en vs 108 he), so **en[i] doesn't always line up with he[i]**.
- No `&nbsp;` or `&thinsp;` in any siddur segment we fetched.

## Open questions for the user

1. **Edot HaMizrach English**: no complete free English exists. Options: (a) use the CC0 community English and show Hebrew only where it's missing; (b) fill the gaps ourselves (psalm-based sections could use a PD Tanakh translation); (c) borrow Metsudah (CC-BY) wording where the text is shared with Ashkenaz.
2. **Ashkenaz** Metsudah is CC-BY, so we need an attribution line in the app. Is that OK? Hallel and Al Hamichyah / Borei Nefashot have no English, so the same options as (1) apply.
3. **Transliteration**: none usable on Sefaria (Koren's is CC-BY-NC). Should we write our own for Shema, the Kaddish responses and the Amidah opening?
4. **Books without free English**: Talmud (except Berakhot, Cohen 1921), Tanya (Hebrew is NC too), Orot, Mishnah Berurah. Drop them, show Hebrew only, or find another source?
5. For the Edot Amidah, should we show the Kabbalistic vocalisations of the Name as they are, or normalise them to `יְהֹוָה`?
