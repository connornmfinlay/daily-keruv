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
