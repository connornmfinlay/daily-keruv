# Siddur action markers: every service (task 083)

Audit of physical actions in every service of both nusachs, for the triangle markers of task 082
(`src/content/siddur/actionMarks.json`, `src/lib/siddurActions.ts`). Checked 2026-09-30.

How it was checked:
- Texts: the stored Sefaria text of every section (`scripts/dump-siddur-text.mjs <cacheDir> all --json=…`).
  Every anchor was run against the full text of both nusachs; the placements were read by hand. The
  segments that hold an anchor (or a look-alike) are in `src/lib/__tests__/fixtures/siddur-action-marks.json`.
- Sources: read on Sefaria (`scripts/sefaria-text.mjs "<ref>"`, `scripts/sefaria-search.mjs "<phrase>"`).
  SA = Shulchan Aruch Orach Chayim, MB = Mishnah Berurah, BIH = Ben Ish Chai (Halachot, 1st year unless marked).
- Type: **H** = halacha (SA/MB ruling), **C** = custom (marked "a custom" / "the custom" in the app).
- Anchors are bare Hebrew words; `@n` is the anchor word the triangle goes before (default 0).

## Weekday Amidah (task 082, shown for completeness)
Avot, Magen Avraham, Hatov Shimcha, Modim, Kedushah, Oseh Shalom, Modeh Ani: see task 082.
Changed here: the Edot bows now follow BIH Beshalach 6 (bow the body at "ברוך", the head too at "אתה",
straighten at the Name, body then head). This replaces 082's unsourced "some straighten just before the
Name" wording.

## Shacharit: preparatory prayers
| Action | Nusach | Anchor | Source | Type | Status |
|---|---|---|---|---|---|
| Wash first (three times each hand), then bless | A | ברוך אתה … על נטילת ידים | SA 4:1–2 | H | added |
| Same; raise hands to head height as you bless | E | same (section morningBlessings) | SA 4:1–2; BIH Toldot 4 | H + C | added |
| Stand, bless, wrap in the tallit (proper to cover the head) | A, E | ברוך אתה … להתעטף בציצית | SA 8:1–2 | H | added |
| Hand tefillin on the upper arm facing the heart (left arm if right-handed); bless, then tighten | A | ברוך אתה … להניח תפלין | SA 25:8, 27:1, 27:6 | H | added |
| Same, then the head tefillin; one blessing for both | E | ברוך אתה … להניח תפלין (occurrence 1) | SA 25:5, 25:8, 27:1, 27:6 | H | added |
| Head tefillin above the hairline, centred; bless, then tighten | A | ברוך אתה … על מצות תפלין | SA 25:5 (Rema), 25:8 (Rema), 27:9 | H (Ashkenaz) | added |
| "Baruch shem" after the head tefillin | A | ברוך שם כבוד מלכותו (tefillin) | Rema 25:5 | C | added |
| Wind the strap on the middle finger at "Ve'erastich" | E | וארשתיך לי לעולם | BIH Vayera 16 | C | added |
| Same | A | וארשתיך לי לעולם | none found | – | left out: no source found (the siddur's own note stays) |
| Tallit katan blessing | A | על מצות ציצת | – | – | left out: no physical action beyond saying it; timing varies |

## Shacharit: Pesukei deZimra
| Action | Nusach | Anchor | Source | Type | Status |
|---|---|---|---|---|---|
| Stand for "Hashem melech…" (Hodu) | E | יהוה מלך יהוה מלך יהוה ימלך | BIH Vayigash 2 (Arizal) | C | added |
| Baruch She'amar: stand, hold the two front tzitzit, kiss them at the end | A | ברוך שאמר והיה העולם | Rema 51:7; MB 51:1 | C | added |
| Same | E | same | BIH Vayigash 7 | C | added |
| Vayevarech David: stand until "Atah hu Hashem ha-Elohim" | A | ויברך דויד את יהוה לעיני כל הקהל | Rema 51:7; MB 51:19 | C | added |
| Same | E | same | Kaf HaChayim 51:43 | C | added |
| "You may sit again" at "Asher bacharta" | A, E | אשר בחרת באברם | MB 51:19; Kaf HaChayim 51:43 (and 48:10, on SA 48:1) | C | added |
| Tzedakah at "V'atah moshel bakol", standing | A | ואתה מושל בכל | MB 51:19 (Arizal) | C | added |
| Same | E | same | BIH Vayigash 13 | C | added |
| "Poteach et yadecha": concentrate, else repeat | A, E | פותח את ידך ומשביע לכל חי רצון (pesukeiDezimra, ashrei, Edot Mincha offerings) | SA 51:7 | H | added |
| Touch the tefillin at "Poteach" | A, E | – | none found | – | left out: no source found |
| Stand for Yishtabach | A | ישתבח שמך לעד מלכנו (pesukeiDezimra) | Rema 51:7 | C | added |
| Same | E | – | SA 53:1 is only for the leader | – | left out: no source for the individual |
| Stand for Az Yashir | A, E | – | none found | – | left out: no source found |

## Barchu, Shema and its blessings (Shacharit, Maariv, Kriat Shema al HaMita)
| Action | Nusach | Anchor | Source | Type | Status |
|---|---|---|---|---|---|
| Leader bows at "Barchu", straightens at the Name | A | ברכו את יהוה המברך @0, @2 | Ta'amei HaMinhagim 55:2 (citing Kol Bo 7) | C | added |
| Same | E | – | no Sephardi source found | – | left out |
| Congregation bows at "Baruch Hashem hamevorach" | A, E | – | none found | – | left out |
| Touch the hand tefillin at Yotzer Or | E | יוצר אור ובורא חשך | BIH Shemot 1 | C | added |
| Sit for Kedushat Yotzer | E | קדוש קדוש קדוש יהוה צבאות (shema) | BIH Shemot 2 | C | added |
| Gather the tzitzit at "Vahavi'enu", hold them in the left hand by the heart | A | והביאנו לשלום מארבע כנפות | SA 24:2; Arukh HaShulchan 60:9 | H + C | added (Shacharit only) |
| Tallit sides over the shoulders at "Maher vehavei aleinu" | E | מהר והבא עלינו ברכה ושלום | BIH Shemot 5 | C | added |
| Gather the tzitzit at "Me'arba kanfot" | E | … מארבע כנפות @6 | SA 24:2; BIH Shemot 5 | H + C | added |
| Cover the eyes with the right hand for the first verse | A, E | שמע ישראל יהוה אלהינו יהוה אחד | SA 61:5; MB 61:17 | C ("נוהגין") | added (Shacharit, Maariv, bedtime) |
| "Baruch shem" quietly | A, E | ברוך שם כבוד מלכותו לעולם ועד (occurrence 1) | SA 61:13 | H | added (Shacharit, Maariv, bedtime) |
| Touch hand / head tefillin at "Ukshartam" / "Vehayu letotafot", both paragraphs | A | וקשרתם לאות על ידך; והיו לטטפת בין עיניך; וקשרתם אתם לאות על ידכם; והיו לטוטפת בין עיניכם | SA 28:1; MB 61:39 ("וכן בפרשה שניה") | H | added (Shacharit) |
| Same, both paragraphs | E | also וקשרתם אתם לאות על ידכם; והיו לטוטפת בין עיניכם | SA 28:1; BIH Vaera 21 | H + C | added (Shacharit) |
| Look at the tzitzit at "Ure'item oto" | A | וראיתם אתו | MB 24:4; Arukh HaShulchan 60:9 | C | added |
| Look twice, pass over the eyes, kiss | E | וראיתם אתו | BIH Vaera 22 | C | added |
| Pass the tzitzit over the eyes and kiss at "Ve'acharei eineichem" | E | ואחרי עיניכם | BIH Vaera 22 | C | added |
| Kiss at each "tzitzit" in the third paragraph | A | ועשו להם ציצת @2; ונתנו על ציצת @2; והיה לכם לציצת @2 | Kitzur SA 17:7 ("ונוהגין שבכל פעם שאומר תבת ציצית, נושקן") | C | added (2026-09-30) |
| Same | E | – | not in BIH Vaera 21–22 or Shemot 5–8, nor marked in the source siddur | – | left out |
| Kiss the tzitzit at "la'ad" and let go | A | ונחמדים לעד @1 | MB 24:4 | C | added |
| Same, passing them over the eyes | E | ונחמדים לעד @1 | BIH Shemot 8 | C | added |
| Stand at "Tehillot le'El elyon" | E | תהילות לאל עליון | BIH Shemot 8 | C | added |
| Stand at "Tzur Yisrael" | A | – | none found for standing | – | left out |
| Tzitzit and tefillin in Maariv / bedtime | A, E | – | not worn at night | – | not marked (by design) |

## Amidah start, Musaf of Rosh Chodesh, Modim deRabbanan
| Action | Nusach | Anchor | Source | Type | Status |
|---|---|---|---|---|---|
| Feet together; many first take three steps forward | A, E | אדני שפתי תפתח (amidah, musafRoshChodesh) | SA 95:1 (steps: Rema, "some say") | H + C | added |
| Musaf: the weekday Amidah bows, Kedushah, Modim, Oseh Shalom | A, E | as 082; Ashkenaz Musaf writes the Name ה' (anchors with ה; Magen Avraham = 2nd "ברוך אתה ה") | as 082; Edot Kedushah at "כתר" | H / C as 082 | added |
| Congregation bows at Modim deRabbanan | E | מודים דרבנן (its title row; the text itself is small print) | SA 127:1 | H | added (082 carry-over) |
| Birkat Kohanim: the congregation's part | A, E | – | SA 128 | – | left out: printed as notes; needs its own look |

## Tachanun, Aleinu, Kaddish
| Action | Nusach | Anchor | Source | Type | Status |
|---|---|---|---|---|---|
| Sit, head on the arm without tefillin (Shacharit) / the left arm (Mincha); only where there is a Torah scroll, else no face-covering | A | רחום וחנון חטאתי לפניך | SA 131:1–2 with Rema; MB 131:10 | H + C | added |
| Stand at "Mah na'aseh" | A | ואנחנו לא נדע מה נעשה @3 | MB 131:9 (Shelah) | C | added |
| Nefilat apayim | E | – | the Edot text has no leaning; no source checked for one | – | not marked |
| Chest striking in Vidui / Selach Lanu | A, E | – | only Yom Kippur sources (SA 607); Ta'amei HaMinhagim 401:2 only says when not to | – | left out (as in 082) |
| Aleinu: bend the knees and bow at "Va'anachnu kor'im" | A | ואנחנו כורעים ומשתחוים | MB 132:9 | H | added |
| Aleinu: bow deeply at "Va'anachnu mishtachavim" | E | ואנחנו משתחוים לפני מלך | Ba'er Hetev 132:4 (Arizal) | C | added |
| Kaddish: the one saying it bows at Yitgadal, Yehei shmei rabba, Yitbarach, Brich hu | A, E | יתגדל ויתקדש; יהא שמה/שמיה רבא מברך; יתברך וישתבח ויתפאר; (ד)קודשא/דקדשא בריך הוא @1 within יתברך וישתבח | SA 56:4 | H (for the leader) | added (all sections of Shacharit, Mincha, Maariv, Birkat HaLevana) |
| Kaddish: bow at "Amen" | A, E | – | SA 56:4 says "and at Amen" but not which Amen; sources differ | – | left out |
| Kaddish: three steps back before Oseh Shalom | A, E | עושה שלום במרומיו (Kaddish spells עושה, the Amidah עשה) | SA 56:5 | H | added |
| Kaddish: bows left/right at Oseh Shalom | A, E | – | only Shulchan Aruch HaRav 56:8 ("as after the Amidah") | – | left out |
| Standing for Kaddish | A, E | – | customs differ (MB 56:7–8) | – | left out |

## Other services
| Action | Nusach | Anchor | Source | Type | Status |
|---|---|---|---|---|---|
| Sit for Birkat HaMazon | A, E | ברוך אתה … מלך העולם within הזן (occurrence 1) | SA 183:9 | H | added |
| Mayim acharonim before Birkat HaMazon | A, E | – | SA 181 | – | left out: before the text, no anchor word (Edot prints it as a note) |
| Sit for Me'ein Shalosh | A, E | – | not verified | – | left out |
| Hold the food, drink or spices in the right hand | A, E | ברוך אתה within each before-blessing (and בשמים) | SA 206:4 | H | added (not after-blessings or Shehecheyanu) |
| Havdalah: stand, cup in the right hand | A | הנה אל ישועתי | SA 296:6 with Rema | C (Ashkenazi) | added |
| Havdalah: cup in the right hand, spices in the left | E | כוס ישועות אשא | SA 296:6 | H | added (sitting/standing left out: practice varies) |
| Havdalah: spices in the right hand, smell after the blessing | A, E | ברוך אתה within בשמים | SA 206:4, 296:6 | H | added |
| Havdalah: look at the fingernails by the flame | A | ברוך אתה within מאורי האש | SA 298:3 with Rema | C | added |
| Same, fingers curled over the thumb | E | same | SA 298:3; BIH Vayetzei (2nd year) 15 | C | added |
| Birkat HaLevana: stand, feet together, look at the moon, bless | A | ברוך אתה … אשר במאמרו | SA 426:2 | H | added |
| Look at the moon at "Ki er'eh"; not during the blessing; feet together | E | כי אראה שמיך; ברוך אתה … אשר במאמרו | BIH Vayikra (2nd year) 23; SA 426:2 | C | added |
| Rise on the toes three times | A | כשם שאני רוקד | Rema 426:2 | C | added |
| Same | E | כשם שאנחנו מרקדים | BIH Vayikra (2nd year) 25 | C | added |
| "Shalom aleichem" to those around | A, E | שלום עליכם | Rema 426:2 | C | added |
| Chanukah: light the first light, then say "Haneirot halalu" while lighting the rest | A, E | הנרות הללו (occurrence 1) | SA 676:4; MB 676:8 | H | added |
| Chanukah: which light first (Rema 676:5) | A, E | – | – | – | left out: not tied to a word of the text |
| Sefirat HaOmer: stand | A, E | ברוך אתה … על ספירת העמר | SA 489:1 | H | added |
| Tefilat HaDerech: stop walking if you can | A, E | יהי רצון מלפניך within שתוליכנו לשלום | SA 110:4 | H | added |
| Hallel: waving the lulav (Sukkot) | A, E | – | SA 651:9 with Rema | – | left out: Sukkot only and the order differs by custom; needs its own task |
| Torah reading: the oleh's actions, "Vezot haTorah" | A, E | – | – | – | left out: not the reader's own prayer; not researched |
| Avinu Malkeinu: stand while the ark is open | A | – | none found | – | left out |
| Asher Yatzar, Borei Nefashot, Brachot on sights | A, E | – | – | – | no action |
| Bedtime Vidui (Edot): stand, bow the head, strike the chest | E | – | the siddur's own note; no source checked | – | left out (as in 082) |

## Mechanism changes
- `prayerWords` skips instruction runs as well as headings (082 review), and keeps a large letter
  (parsed as a heading) inside a prayer word (שמ<big>ע</big>), so the Shema verse can be anchored.
- A mark's `sections` is optional: without it the anchor is searched in every section of its services
  (used for Kaddish).

## Verification (task 086)
Every distinct `source` in `actionMarks.json` and `amidahNotes.json` was fetched from Sefaria (v3 API, Hebrew,
2026-09-30) and read against the mark's action. Nothing was removed; anchors are unchanged.

| Source (as cited) | Result |
|---|---|
| SA OC 113:7; MB 113:12–13 (Ashkenaz Avot/Magen Avraham/Hatov Shimcha, Modim Name) | verified |
| SA OC 113:7; BIC Beshalach 6 (Edot bows) | verified |
| SA OC 113:1, 127:1; MB 113:12 (Modim bow) | verified |
| SA OC 113:7; MB 113:12 / BIC Beshalach 21 (Modim, straighten at the Name) | verified |
| SA OC 123:1; MB 123:4–5 (Oseh Shalom steps and bows) | verified |
| SA OC 125:2; MB 125:4 (feet together at Kedushah) | verified |
| Rema OC 125:2; MB 125:8 (Kadosh), Ashkenaz | verified |
| same, Edot Kadosh | corrected: + Beit Yosef OC 125, Kaf HaChayim OC 125:10–12. BY: "ואינו כן שכולם נושאים גופם כלפי מעלה"; KH 125:12: "מגביהין עקבי רגליהם וגופם למעלה" |
| Rema OC 125:2; MB 125:7 (Baruch/Yimloch), Ashkenaz | verified |
| same, Edot Baruch/Yimloch | corrected: + Kaf HaChayim OC 125:11, action softened to "Some rise… (the Kaf HaChayim, following the Arizal, does not)". KH: "נראה דאין לו מקום לדילוג זה של ברוך וימלוך" |
| Kitzur 1:2; MB 1:8 (Modeh Ani) | verified |
| SA OC 4:1–2 (+ BIC Toldot 4) (netilat yadayim) | verified |
| SA OC 8:1–2 (tallit) | verified |
| SA OC 25:8, 27:1, 27:6 / 25:5 (hand tefillin) | verified |
| SA OC 25:5, 25:8 (Rema), 27:9 (head tefillin) | corrected: 27:9 → 27:9–10 ("centred between the eyes" is 27:10: "כדי שתהא כנגד בין העינים") |
| Rema OC 25:5 (Baruch Shem after the head tefillin) | verified |
| BIC Vayera 16 (finger windings) | verified |
| BIC Vayigash 2 (stand for "Hashem Melech") | corrected: Vayigash 2 → Vayigash 1. Vayigash 2 is about Selichot and refers back; 1 rules "וצריך לאומרו מעומד" |
| Rema OC 51:7; MB 51:1 / BIC Vayigash 7 (Baruch She'amar) | verified |
| Rema OC 51:7; MB 51:19 / Kaf HaChayim 51:43 (Vayevarech David) | verified |
| MB 51:19 / BIC Vayigash 13 (tzedakah) | verified |
| SA OC 51:7 (Poteach), Rema OC 51:7 (Yishtabach) | verified |
| Ta'amei HaMinhagim 55:2, citing Kol Bo 7 (Barchu) | verified ("וכשאומר ברכו כורע וזוקף בשם. כל בו אות ז'", kuntres acharon) |
| BIC Shemot 1, 2, 5, 8 (Yotzer tefillin, Kedushat Yotzer, tallit/tzitzit, stand at Tehillot) | verified; Shemot 2 says "צריך לאמרה מיושב", so the Kedushat Yotzer mark no longer says "(a custom)" |
| SA OC 24:2; Arukh HaShulchan OC 60:9 (gather tzitzit) | verified |
| SA OC 61:5; MB 61:17 (cover eyes); SA OC 61:13 (Baruch Shem quietly) | verified |
| SA OC 28:1; MB 61:39 / BIC Vaera 21 (touch tefillin) | verified |
| Kitzur 17:7; MB 24:4; AhS OC 60:9; BIC Vaera 22 (tzitzit look/kiss) | verified |
| SA OC 95:1 (Rema) (Amidah start); SA OC 127:1 (Modim deRabbanan) | verified |
| SA OC 131:1–2 (Rema); MB 131:10 (Nefilat Apayim); MB 131:9 (Va'anachnu) | verified |
| MB 132:9; Ba'er Hetev OC 132:4 (Aleinu) | verified |
| SA OC 56:4, 56:5 (Kaddish) | verified |
| SA OC 206:4, 183:9, 110:4 (food, Birkat HaMazon, Tefilat HaDerech) | verified |
| SA OC 296:6 (Rema); 206:4 (Havdalah cup, spices) | verified |
| SA OC 298:3 (Rema) / BIC Vayetzei (2nd yr) 15 (Havdalah fire) | verified; SA says "נוהגים להסתכל", so both marks now end "(a custom)" |
| SA OC 426:2, Rema there; BIC Vayikra (2nd yr) 23, 25 (Kiddush Levana) | verified (Rema "ורוקד ג' פעמים כנגדה" is read as rising on the toes; the "Shalom aleichem" mark cites only the Rema, for both nusachs) |
| SA OC 676:4; MB 676:8 (Chanukah); SA OC 489:1 (Omer) | verified |

Basic-mode cues and notes (`amidahNotes.json`):
| Note | Result |
|---|---|
| steps: SA 94:1, 95:1; Rema 95:1; MB 95:3 | verified |
| avot (Ashkenaz): SA 113:1, 113:7; MB 113:12 | verified |
| avot (Edot): SA 113:1, 113:7 | corrected: + Kitzur 18:11 for "straighten up before God's Name" ("וקודם שאמר את השם זוקף") |
| modim: SA 113:1, 113:5, 127:1 | corrected: 113:5 (how low to bow) → 113:7, + Kitzur 18:11 |
| kedushah (Ashkenaz): Tur and Beit Yosef OC 125 | corrected: + Rema 125:2, MB 125:7–8 (Baruch/Yimloch is the Shelah's, in MB 125:7) |
| kedushah (Edot): Tur and Beit Yosef OC 125 | corrected: + Kaf HaChayim OC 125:10–12; text now "some also at Baruch and Yimloch" (KH 125:11 above) |
| shemaCoverEyes: SA 61:5 | verified, + MB 61:17; text now says "(the custom)" (SA: "נוהגין ליתן ידיהם על פניהם") |
| baruchShem: SA 61:13 | verified ("צריך לומר בשכמל"ו בחשאי") |
| tachanunLean: SA 131:1 and the Rema | corrected: 131:1 → 131:1–2 (sitting is 131:2: "נפילת אפים מיושב ולא מעומד") |
| osehShalom: SA 123:1–2 | verified |

## Round 2 (task 089)
Checked 2026-09-30 the same way (text dump + `scripts/sefaria-text.mjs`, `scripts/sefaria-search.mjs`). The
Hebrew relied on is quoted (Maginei Eretz SA, Lemberg 1893; MB "On Your Way"; Kaf HaChayim, Jerusalem 1910–33).
Placements are pinned in `siddurActions.test.ts` ("task 089").

| Action | Nusach | Anchor (row) | Source | Type | Status |
|---|---|---|---|---|---|
| Some say sit for Me'ein Shalosh; after grain foods, sit | A, E | ברוך אתה, occurrence 1 (A 1, E 2; before the occasion lines) | SA 183:10; MB 183:35 | H ("some say") | added |
| Mayim acharonim: fingers to the second joint, tips down, no blessing | E | למנצח בנגינת מזמור שיר (row 3, right after the note "יטול מים אחרונים, ויאמר") | SA 181:1, 4, 5, 7 | H | added |
| Mayim acharonim | A | – | – | – | left out: the text opens with conditional psalms (Al Naharot / Shir HaMaalot) and the zimun; where to wash among them was not found in a source, so no anchor |
| Hagbaha: look at the writing (close enough to read), bow, say "Vezot haTorah" | A, E | וזאת התורה אשר שם משה (A 35, after the reading; E 9, before it) | SA 134:2 (with Rema: Ashkenaz after the reading); MB 134:11 | H | added |
| The oleh: stand, see the verse, hold the scroll during the blessings | A, E | ברכו את יהוה המברך in torahReading (A 17, E 12) | SA 139:4, 139:11, 141:1 | H | added |
| The oleh turns his face aside (to the left) during the first blessing | A | ברוך אתה … אשר בחר בנו in torahReading (21) | Rema 139:4 | Rema (Ashkenaz) | added |
| The oleh rolls the scroll closed, then says the after-blessing | A, E | ברוך אתה … אשר נתן לנו in torahReading (A 23, E 18) | SA 139:4 | H | added |
| Bow at "Gadlu" / "Romemu … vehishtachavu" | A, E | – | none found (SA 134:2 Rema and MB 134:13 mention Gadlu, but no bow) | – | left out |
| Standing while the scroll is taken out / during the reading | A, E | – | not checked (Yoreh De'ah 282; Rema 146:4 "some are strict") | – | left out: practice varies |
| Birkat HaGomel (standing etc.) | A | – | not researched | – | left out: not in the task |
| Birkat Kohanim: face the kohanim, not behind them, don't look at them, answer Amen per verse; without kohanim answer "Ken yehi ratzon" | A | אלהינו ואלהי אבותינו ברכנו בברכה המשלשת (amidahBirkatKohanim 3, Musaf 54) | SA 127:2; 128:13 (Rema); 128:18, 23, 24 | H | added (Ashkenaz Mincha prints it as a note: no mark) |
| Same (kohanim part) | E | ברכת כהנים (the title row: Shacharit and Mincha amidah 51, Musaf 22; the rest is printed as notes) | SA 128:18, 23, 24 | H | added |
| Without kohanim: answer "Ken yehi ratzon" | E | אלהינו ואלהי אבותינו ברכנו בברכה המשלשת (amidah 60, Musaf 31) | SA 127:2 | H | added (the siddur's notes also say it) |
| Lulav at the first Hodu: together with the etrog, 3× out and back, E S W N up down; the congregation at each Hodu | A | הודו ליהוה כי טוב כי לעולם חסדו, occurrence 1 (hallel 8) | SA 651:8 with Rema, 651:9–11; MB 651:47 | H; order a custom | added (the congregation's Hodu responses are notes: no mark) |
| Same, Jerusalem/Arizal order S N E up down W | E | same (hallel 15) | SA 651:8, 9, 11; Kaf HaChayim 651:103 | C | added |
| Lulav at the doubled final Hodu | A, E | same within אלי אתה ואודך (A 20, two marks; E 23, the repeat is an instruction) | SA 651:8 | H | added |
| Lulav at "Ana Hashem hoshi'a na", twice | A, E | אנא יהוה הושיעה נא (A 16 and 17; E 21, twice) | SA 651:8 | H | added |
| Lulav blessing, "Ana … hatzlicha na", details of the waves (MB 651:37) | A, E | – | – | – | left out: no blessing in these Hallel texts; kept short |

Hebrew relied on:
- SA 183:10: "יש אומרי' שגם ברכ' מעין שלש צריך לאמרה מיושב". MB 183:35: "ולפ"ז בחמשת מיני דגן עכ"פ לכ"ע צריך
  להיות דוקא ברכה אחרונה שלהם בישיבה".
- SA 181:1 "מים אחרונים חובה"; 181:4 "אין צריך ליטול אלא עד פרק שני של אצבעות"; 181:5 "צריך שישפיל ראשי אצבעותיו
  למטה"; 181:7 "אין מברכין שום ברכה על מים האחרונים"; 181:10 "יש שאין נוהגין ליטול מים אחרונים" (not an Edot practice
  concern here, so not in the text).
- SA 134:2: "מראה פני כתיבת ס"ת לעם … שמצוה על כל אנשים ונשים לראות הכתב ולכרוע ולומר וזאת התורה … הגה ונהגו לעשות כן
  אחר שקראו בתורה". MB 134:11: "וטוב שיראה האותיות עד שיהיה יכול לקרותם".
- SA 139:4: "ופותח הספר קודם שיברך ורואה הפסוק שצריך להתחיל בו ואח"כ יברך ולאחר שקרא גולל ומברך: הגה ובשעה שמברך
  ברכה ראשונה יהפוך פניו אל הצד שלא יהא נראה כמברך מן התורה … ונראה לי שיהפוך פניו לצד שמאלו". 139:11: "הקורא בתורה
  צריך לאחוז בספר תורה בשעת ברכה". 141:1: "צריך לקרות מעומד".
- SA 127:2: "אם אין שם כהנים אומר ש"ץ אלהינו ואלהי אבותינו ברכנו … ואין הצבור עונין אחריו אמן אלא כן יהי רצון".
  128:13 (Rema): "עד שיסיימו פסוק ראשון ואז עונים הצבור אמן וכן אחר פסוק ב' וכן אחר פסוק ג'". 128:18: "ואין הצבור עונים
  אמן עד שתכלה ברכה מפי הכהנים". 128:23: "והעם יכוונו לברכה ויהיו פניהם כנגד פני הכהנים ולא יסתכלו בהם" (and "יהיו
  עיניהם כלפי מטה כמו שעומד בתפלה"). 128:24: "עם שאחורי הכהנים אינם בכלל ברכה".
  Note: "eyes down" in 128:23 is said of the kohanim ("לא יביטו … אלא יהיו עיניהם כלפי מטה"); for the people it says
  "ולא יסתכלו בהם", so the marks say only "do not look at them" (no "eyes down" for the congregation).
- SA 651:8: "ינענע בשעה שמברך וכן ינענע בהודו לה' פעם אחת [ומנענים בכל הודו שיאמרו] … ובהודו לה' שבסוף שכופלים אותו
  שליח צבור והצבור מנענעין שני פעמים וכן באנא ה' הושיעה נא מנענעין שני פעמים לפי שכופלים אותו". 651:9: "וינענע שם
  שלשה פעמים בהולכה ושלשה פעמים בהובאה … וכן לכל צד מארבע צדדין ומעלה ומטה". 651:10: "יקיף דרך ימין בנענעו מזרח דרום
  מערב צפון". 651:11: "צריך לחבר האתרוג ללולב בשעת נענועו". MB 651:47: "כן הוא המנהג הפשוט במדינותינו … ואח"כ למעלה
  ואח"כ למטה". Kaf HaChayim 651:103: "ובעיר קדשנו ירושת"ו נהגו להקיף דרום צפון מזרח מעלה מטה מערב כמ"ש הרב הקדוש האר"י ז"ל".
