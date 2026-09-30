# Action markers: every other place in all the services
Status: done
Blocked by: 082

## Goal
Continue task 082 ("there are also places this is required during all of the services"). Audit every
section of every service in both nusachs (Shacharit incl. morning blessings and Pesukei deZimra, Mincha,
Maariv, Kriat Shema al HaMita, Birkat HaMazon, Me'ein Shalosh, Asher Yatzar, Tefilat HaDerech, and any
other service in `src/content/siddur/*.ts`) and add triangle marks wherever a physical action is customary.

## Acceptance criteria
- First write `.work/research/siddur-actions.md`: a table of every candidate action per service and nusach,
  with the anchor word, the action, the source and whether it is halacha or custom. Candidates include (check
  each; include only sourced ones): tzitzit blessing and wrapping; tefillin; Baruch She'amar (stand, hold the
  front tzitzit, kiss them at the end); Vayevarech David / Az Yashir (stand where customary); "Poteach et
  yadecha" in Ashrei (concentrate; touch tefillin where customary); tzedakah at "V'Atah moshel bakol"; Barchu
  (bow at "Barchu", straighten at the Name; congregation's response); Kaddish (bows at "Yitgadal", "Yehei
  shmei rabba", "Brich hu", "Amen", three steps back at Oseh Shalom); Shema (cover eyes, Baruch Shem quietly,
  touch tefillin at "ukshartam" / "vehayu letotafot", gather and kiss tzitzit at "vehavieinu"/"ure'item
  otam"/"emet"); Tachanun (lean on the arm, where the tefillin are not); Aleinu (bow at "va'anachnu
  korim"); Hallel, Ashrei and Birkat HaMazon customs if any; Kriat Shema al HaMita.
- Add the sourced ones to `actionMarks.json` using 082's mechanism, per nusach where practice differs, and
  check each anchor matches the real stored text (fixture + tests). Leave out anything you cannot source
  and list it in the research file as "left out: why".
- Record every source in the task file as `- NOTE: verify …`. `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- .work/research/siddur-actions.md, src/content/siddur/actionMarks.json, tests

## Carried over from the 082 review
- `src/lib/siddurActions.ts:78`: `prayerWords` must skip instruction runs as well as headings
  (`run.style === 'heading' || run.style === 'instruction'`), so a Hebrew instruction that quotes an anchor gets
  no triangle. Add a unit case with a mixed instruction+prayer segment.
- 082 left out: Edot Shacharit Modim deRabbanan (parsed as a collapsible note), and the Edot "straighten just
  before the Name" wording has no source of its own yet: find one or reword.

- NOTE: verify morning: netilat yadayim SA OC 4:1-2 (wash three times, then bless); Edot raising the hands BIH Toldot 4; tallit SA OC 8:1-2 (stand; proper to cover the head); tefillin SA OC 25:5 (Mechaber one blessing; Rema second blessing and Baruch Shem), 25:8 (bless before tightening; Rema for the head), 27:1, 27:6 (left arm; left-handed rules), 27:9 (head placement); Edot finger windings BIH Vayera 16. Read on Sefaria 2026-09-30.

- NOTE: verify Pesukei deZimra: Baruch She'amar stand + hold/kiss the front tzitzit Rema OC 51:7, MB 51:1 (Edot BIH Vayigash 7); Vayevarech David stand until 'Atah hu' and tzedakah at 'V'atah moshel bakol' MB 51:19 (Edot Kaf HaChayim 51:43, 48:10; BIH Vayigash 13); Edot 'Hashem melech' standing BIH Vayigash 2; Poteach concentrate SA OC 51:7; Yishtabach standing Rema OC 51:7 (Ashkenaz only).

- NOTE: verify Barchu: the leader bows at Barchu and straightens at the Name, Ta'amei HaMinhagim 55:2 citing Kol Bo 7 (Ashkenaz only; no Sephardi source found, so Edot has no Barchu mark).

- NOTE: verify Shema: cover eyes SA OC 61:5 + MB 61:17 (right hand); Baruch Shem quietly SA OC 61:13; touch tefillin SA OC 28:1 (Edot both paragraphs BIH Vaera 21; Yotzer Or BIH Shemot 1); tzitzit held in the left hand by the heart SA OC 24:2, MB 24:4 (look at them, kiss at la'ad), Arukh HaShulchan OC 60:9 (gather at vahavi'enu, look at ure'item oto); Edot BIH Shemot 5 (shoulders, gather), Vaera 22 (ure'item oto, ve'acharei eineichem), Shemot 8 (la'ad, stand at Tehillot); Edot Kedushat Yotzer sitting BIH Shemot 2.

- NOTE: verify Amidah start: feet together SA OC 95:1; three steps forward are the Rema's 'some say' (worded 'many first take three steps'). Musaf of Rosh Chodesh reuses the 082 sources. Edot Modim deRabbanan (title row 'מודים דרבנן'): SA OC 127:1. Edot Avot/Magen Avraham/Hatov Shimcha bows reworded per BIH Beshalach 6 (body at Baruch, head at Atah, straighten at the Name body then head): replaces 082's unsourced 'straighten just before the Name'.

- NOTE: verify Tachanun (Ashkenaz): SA OC 131:1-2 with Rema (lean on the arm without tefillin; only where there is a Torah scroll, else no face-covering), MB 131:10 (sitting), MB 131:9 (stand at 'mah na'aseh', Shelah). Aleinu: MB 132:9 (Ashkenaz 'va'anachnu kor'im'); Ba'er Hetev OC 132:4 citing the Arizal (Edot 'va'anachnu mishtachavim', bow deeply).

- NOTE: verify Kaddish: SA OC 56:4 (the leader bows at Yitgadal, Yehei shmei rabba, Yitbarach, Brich hu, and Amen; the Amen bow is left out because which Amen is unclear) and 56:5 (three steps back before Oseh Shalom).

- NOTE: verify other services: Birkat HaMazon sitting SA OC 183:9; right hand for food/drink/spices SA OC 206:4; Havdalah SA OC 296:6 (Rema: stand, cup in the right hand, spices switched), 298:3 (fingernails; Rema: right hand, fingers bent), Edot BIH Vayetzei 2nd year 15; Birkat HaLevana SA OC 426:2 (Mechaber: eyes up, feet together, stand; Rema: rise three times, Shalom aleichem), Edot BIH Vayikra 2nd year 23 and 25; Chanukah SA OC 676:4, MB 676:8; Omer standing SA OC 489:1; Tefilat HaDerech SA OC 110:4.

- NOTE: Left out, see .work/research/siddur-actions.md: Kaddish Amen bow and left/right bows; standing for Kaddish; congregation bow at 'Baruch Hashem hamevorach'; Edot Barchu; touching tefillin at Poteach; Az Yashir standing; kissing at each 'tzitzit'; Ashkenaz finger windings; Tzur Yisrael standing; chest striking (Vidui, Selach Lanu, Edot bedtime); Me'ein Shalosh sitting; mayim acharonim; Edot Havdalah sit/stand; lulav waving in Hallel; Torah reading actions; Avinu Malkeinu; Birkat Kohanim (congregation).

- NOTE: Mechanism: prayerWords now skips instruction runs (082 review) and keeps a large letter inside a word (שמ<big>ע</big> is parsed as a heading run); a mark's sections is optional (Kaddish marks search every section of their services). New helper scripts: scripts/dump-siddur-text.mjs, scripts/sefaria-text.mjs, scripts/sefaria-search.mjs (by hand, network). The real-text fixture grew to ~190 KB (every segment that holds an anchor or a look-alike).

- NOTE: Idea: Hallel lulav waving on Sukkot (SA OC 651:9 with Rema; Arizal order for Edot) and the congregation's part in Birkat Kohanim could be their own task.
