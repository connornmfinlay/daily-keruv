# Content source verification (task 087)

Checked 2026-09-30 against Sefaria (API v3; Shulchan Aruch = Maginei Eretz, Lemberg 1893; Mishnah Berurah =
"On Your Way"; Talmud = William Davidson) with `scripts/sefaria-batch.mjs` and `scripts/sefaria-grep.mjs`.
Status per item: **verified** (the ref says what the content says), **corrected** (old → new), or **removed**.
Quotes are from the Sefaria text, trimmed.

## 021 Shabbat guide (`src/content/shabbatGuide.json`)
- Shabbat 119a (sages prepared for Shabbat themselves): verified. "Rav Ḥisda cut the beets ... Rabba and Rav Yosef cut wood."
- SA OC 253 (keeping food warm; rules for shehiyah): verified, siman-level (253:1 "דיני כירה ותנור ליתן עליה קדירה בערב שבת").
- Shabbat 113a (Shabbat clothes differ from weekday clothes): verified. "your dress on Shabbat should not be like your dress during the week".
- SA OC 263 (candles before sunset): verified, siman-level.
- SA OC 263:2-3 (whole household; woman lights; a man if no woman): verified. 263:2 "אחד האנשים ואחד הנשים חייבים להיות בבתיהם נר דלוק"; 263:3 "הנשים מוזהרות בו יותר מפני שמצויות בבית".
- Rema OC 263:5 (Ashkenazi order): **corrected** wording. The Rema says "משימין היד לפני הנר אחר ההדלקה ומברכין ואח"כ מסלקין היד" (hands in front of the flame, not the eyes). Old: "then cover your eyes ... uncover your eyes" → new: "then hold your hands in front of the flames (many cover their eyes) ... then take your hands away". Hebrew in step.
- Sephardi bless-then-light (had no source): **corrected** (source added): "Shulchan Aruch, Orach Chaim 263:5 (the Rema records both views)": the Rema opens "יש מי שאומר שמברכין קודם ההדלקה ויש מי שאומר שמברך אחר ההדלקה". Yalkut Yosef is not on Sefaria, so it is not cited; the item already says customs vary and to ask.
- SA OC 271:13 (cup holds a revi'it): **corrected** ref. 271:13 is about drinking "מלא לוגמיו ... והוא רובו של רביעית"; the cup-size rule is 271:10 ("טעון כל מה שטעון כוס של בהמ"ז") and 271:11 ("להשלימו לרביעית"). Old "271:13" → new "271:10-11, 13". The 86–150 ml range is not in the SA (it is the later R. Chaim Na'eh / Chazon Ish range); the item already says to ask which measure to use.
- SA OC 272:9 (Friday-night Kiddush over bread without wine): verified. Rosh/Rema: "בלילה לא יקדש על השכר אלא על הפת".
- Exodus 16:22 / Shabbat 117b (lechem mishneh): verified. 117b: "They collected double the bread" (Rav Kahana took two loaves).
- SA OC 308, 308:3 (muktzeh; tools for forbidden work moved for their use or their place, not "from sun to shade"): verified. 308:3 "בין לצורך גופו ... בין לצורך מקומו ... אבל מחמה לצל ... אסור".
- SA OC 279 (lit candlestick not moved): verified. 279:1 "נר שהדליקו בו באותו שבת אע"פ שכבה אסור לטלטלו".
- SA OC 293:2 (three small stars): verified. "עד שיראו שלשה כוכבים קטנים ... רצופים". (Rabbeinu Tam's 72 minutes is not in 293:2; the item only says "many wait longer".)
- SA OC 296-298 (havdalah: wine, spices, flame): verified, siman-level.
- SA OC 298:3 (look at the fingernails): verified. "נוהגים להסתכל בכפות הידים ובצפרנים".
- SA OC 299:10 (say "hamavdil" before melacha): verified. "אומר המבדיל בין [הקודש ובין החול] בלא ברכה ועושה מלאכה".
- SA OC 328:2 (saving life overrides Shabbat): verified. "מצוה לחלל עליו את השבת ... והשואל הרי זה שופך דמים".

Also verified by fetch: Mishnah Shabbat 7:2 ("forty-less-one"), Shabbat 49b ("They correspond to the labors in the
Tabernacle"), Bava Kamma 2a (primary categories and subcategories), Shabbat 123b (muktzeh mishna "taught in the days
of Nehemiah"), Pesachim 106a ("Remember it over wine"; the daytime "great kiddush"), Yoma 85b ("Desecrate one Shabbat
on his behalf so he will observe many Shabbatot").

## 021 + expansion: Kashrut guide (`src/content/kashrutGuide.json`) and questions (`kashrutQuestions.json`)
- Leviticus 11:3-7 / Deut 14:6-8 (camel 11:4, pig 11:7), Lev 11:9-12 (fins and scales), 11:13-19 (listed birds),
  11:41-44, 7:23, 7:26-27, 17:10-14, Gen 32:33, Deut 12:21, Exod 13:7, 23:19, 34:26, Deut 14:21, Num 15:18-21,
  18:21-24, 31:23, Lev 19:23-25, 25:1-7, 27:30: verified (fetched, JPS 2006 English).
- SA YD 83 (fish signs): verified. 83:1 "כל שיש לו סנפיר וקשקשת טהור". (Swordfish/sturgeon "debated" is not in the SA; it is worded as a general note.)
- SA YD 82 + Chullin 63b (birds by tradition): verified. 82:2 "ועוף טהור נאכל במסורת"; Chullin 63b "A kosher bird may be eaten on the strength of a tradition".
- Bechorot 5b-7b (products of non-kosher animals; honey): verified. 5b "that which emerges from the non-kosher animal is non-kosher"; 7b "For what reason did the Sages say that the honey of bees is permitted?".
- SA YD 69, 73 / 73:1 (salting; liver broiled): verified. 73:1 "הכבד יש בו ריבוי דם ... אין לו תקנה לבשלו ע"י מליחה אלא ... וצולהו".
- Rema YD 39 (Ashkenazi lung adhesions): **corrected** ref and wording. "Rema, Yoreh De'ah 39" → "Rema, Yoreh De'ah 39:13" ("יש מתירין למשמש בסרכות ולמעך בהם ... כל מקום שיתמעך תולין להקל"). "certain small lung adhesions" → "certain lung adhesions that come away when gently rubbed" (Hebrew in step): the Rema's leniency is about rubbing, not size.
- SA YD 39 (Sephardi, lungs free of adhesions): **corrected** ref "39" → "39:10" ("אין הפרש בין שתהא הסירכא דקה כחוט השערה בין שתהא עבה").
- Exod/Deut three verses + Chullin 115b (cooking, eating, benefit): verified. "The Torah states three times ... One verse serves to teach the prohibition ...".
- SA YD 87:3 (poultry counts as meat, rabbinically; fish no issue) + 116:2 (fish with meat): verified. 87:3 "ובשר חיה ועוף ... אינו אסור אלא מדרבנן אבל דגים וחגבים אין בהם איסור"; 116:2 "שלא לאכול בשר ודג ביחד".
- SA / Rema YD 89:1 (six hours; Ashkenazi customs): verified. SA "עד שישהה שש שעות"; Rema "והמנהג הפשוט במדינות אלו להמתין אחר אכילת הבשר שעה אחת". The three-hour custom is not in the Rema; the text only lists it as one family custom among several and says to ask.
- SA YD 89:2 (after dairy: pareve, rinse, wash): verified. "וצריך לקנח פיו ולהדיחו". **Corrected** the hard-cheese attribution: waiting after hard cheese is the Rema ("שכל שהגבינה קשה אין אוכלין אחריה אפילו בשר עוף"), so the guide item's source → "Shulchan Aruch, Yoreh De'ah 89:2 (hard cheese: Rema)" and the Sephardi question's source → "Shulchan Aruch, Yoreh De'ah 89:1-2 (hard cheese: Rema 89:2)". The Ashkenazi question (Rema 89:1-2): verified.
- SA YD 88:2 (a reminder between meat and dairy eaters): verified. "אם עשו שום היכר כגון שכל אחד אוכל על מפה שלו".
- SA YD 120 (tevilat kelim for metal and glass): verified. 120:1 "כלי סעודה של מתכו' או של זכוכית ... צריך להטבילם".
- SA / Rema OC 451:26 (glass): verified. SA "כלי זכוכית ... אין צריכים שום הכשר שאינם בולעים"; Rema "כלי זכוכית אפי' הגעלה לא מהני להו וכן המנהג באשכנז".
- SA / Rema YD 113:7 (bishul Yisrael): verified. SA "אלא ההנחה דוקא"; Rema "דהדלקת האש או חיתוי בגחלים מהני ... וכן נוהגין".
- SA YD 84 + Aruch HaShulchan YD 84:36 (only visible insects): verified. AHS "דלא אסרה תורה במה שאין העין שולטת בו ... אמנם כמה שהעין יכול לראות ... הוה שרץ גמור".
- Exodus 12:15, 13:7; Pesachim 35a (five grains): verified. Pesachim 2a + SA OC 431-434: verified (2a "On the evening of the fourteenth ... one searches for leavened bread"; 431:1; 434:2 "כל חמירא").
- SA / Rema OC 453:1 (kitniyot): verified. SA permits rice and legumes; Rema "והמנהג באשכנז להחמיר ... וכן מותר להשהות מיני קטניות בבית" and oils made from them may be lit (so "may still be owned and used for non-food purposes" is supported).
- SA OC 462:1 (egg matzah permitted, not for the mitzvah): verified ("מותר לאכול בפסח מצה שנילושה במי פירות ... אבל אין יוצא בה ידי חובתו"). **Corrected** the unsourced "Many Sephardim still avoid it" → "Customs differ between communities, so ask your rabbi" (Hebrew in step).
- Rema OC 462:4 (Ashkenazim only for the sick or elderly): verified. "אין נוהגין ללוש במי פירות ... אם לא בשעת הדחק לצורכי חולה או זקן".
- SA YD 123 (wine; mevushal): verified. 123:1 "סתם יינם ... אסור"; 123:3 "יין מבושל שלנו שנגע בו העובד כוכבים מותר".
- SA YD 66:3 (blood spot in an egg): verified, and **corrected** the guide item's wording, which gave only the Ashkenazi practice as "the usual practice". SA: "נמצא עליה קורט דם זורק את הדם ואוכל את השאר והוא שנמצא בחלבון"; Rema: "ומזה נתפשט המנהג במדינות אלו לאסור כל ביצה שיש בה דם". New: "The Shulchan Aruch allows removing a spot found in the white, while the Ashkenazi custom (the Rema) is to discard any egg with blood in it." The eggs question (just "ask your rabbi"): verified.
- SA YD 115:1 (chalav Yisrael) and 115:2 (cheese, rennet): verified. 115:1 "חלב שחלבו עובד כוכבים ואין ישראל רואהו אסור שמא עירב בו חלב טמא"; 115:2 "מפני שמעמידים אותם בעור קיבת שחיטתם". Relying on government regulation is a later view (not in the SA); both texts present it only as one custom and say to ask.
- SA YD 112 (pat Yisrael): verified. 112:1 "אסרו חכמים לאכול פת של עממים עובדי כוכבים".
- SA YD 92-98 (mix-ups; 1 in 60, heat, a pot used in the last day): verified. 98:1 "משערינן בס'"; 94:1 "אם הכף בן יומו"; 122:2 on a pot not used within 24 hours.
- Shemitah 5789: verified by count (5782 was a Shemitah year; 5782 + 7 = 5789, which begins autumn 2028).
- Numbers 15:18-21; SA YD 322 (challah): verified (322:1 "מצוה עשה להפריש תרומה מהעיסה"). The "especially associated with women" line is backed by Mishnah Shabbat 2:6, not cited because that mishna's context is a harsh one; wording left as is.
- SA YD 324 (quantities): verified at siman level (324:1 gives the measure as 43⅕ eggs of flour). The 1.2 kg / 2.25 kg figures and "a blessing only above a larger amount" are later conversions, not in the SA; the text already says it "varies ... by custom" and to ask.
- Challah burned: **corrected** ref "Shulchan Aruch, Yoreh De'ah 322" → "Rema, Yoreh De'ah 322:5" ("שאין מפרישין רק חלה אחת בלא שיעור ושורפין אותה"). Wrapping and discarding is a later practice, kept as stated.

## 019 Kavanah foundations: the SA OC 61:5 block (`src/content/kavanah/foundations.json`)
- SA OC 61:5: verified, and **corrected** the Hebrew from a "paraphrase" to the exact text. Sefaria: "נוהגין ליתן ידיהם על פניהם בקריאת פסוק ראשון כדי שלא יסתכל בדבר אחר שמונעו מלכוון". Old he: "בעיבוד חופשי: נוהגים ליתן ... מלכוין." → new he: the quote above, without the paraphrase label. The English ("Paraphrase: ... place one's hands over one's face ...") matches and stays marked as a paraphrase.
- (Checked in passing for the kavanah notes below: SA OC 63:4, 98:1, 101:1, Berakhot 13b, all verified.)

## 026 Metsudah credit line (`src/i18n/{en,he}.json` → `about.credits.metsudah`)
- Licence: verified. Sefaria's versions API (`/api/texts/versions/Siddur_Ashkenaz`) lists both "The Metsudah siddur, 1981" (he) and "Translation based on the Metsudah linear siddur, by Avrohom Davis, 1981" (en) with `license: "CC-BY"`, no version number, versionSource NLI record NNL_ALEPH002211687. So "CC BY" without a number matches Sefaria; no licence link added.
- Wording: **corrected** to match the Sefaria version titles. Old: "Hebrew text and English translation: The Metsudah Siddur, translated by Rabbi Avrohom Davis" → new: "Hebrew text: The Metsudah Siddur (Metsudah Publications, 1981). English: translation based on the Metsudah linear siddur by Rabbi Avrohom Davis (1981). Both via Sefaria." Hebrew in step.

## 028 Siddur kavanah notes (`src/content/siddur/kavanahNotes.json`)
- Berakhot 60b (morning blessings tied to waking; Asher Yatzar): verified. "Upon opening his eyes, one should recite: Blessed…Who gives sight to the blind. Upon sitting up straight ..."; "Blessed…Who formed man in wisdom". (Modeh Ani itself is later than the Talmud; the note does not attribute it to 60b.)
- Berakhot 32a (praise before requests): verified. "Rabbi Simlai taught: One should always set forth praise of the Holy One, Blessed be He, and then pray for his own needs."
- Shema note, Berakhot 13b; SA OC 61:5, 63:4: verified. 13b "Rabbi Yehuda HaNasi passed his hands over his face"; 61:5 (above); 63:4 "עיקר הכוונה הוא בפסוק ראשון". **Corrected** (source added): the note says "with the right hand", which is not in 61:5 ("ידיהם") but is Mishnah Berurah 61:17 ("ידיהם - ר"ל יד ימין"). Source → "Berakhot 13b; Shulchan Aruch OC 61:5, 63:4; Mishnah Berurah 61:17" (he in step).
- Amidah note, SA OC 98:1, 101:1: verified. 98:1 "ויחשוב כאלו שכינה כנגדו ... כאלו היה מדבר לפני מלך"; 101:1 "ואם אינו יכול לכוין בכולם לפחות יכוין באבות".
- Deuteronomy 8:10 (Birkat HaMazon): verified.
- Berakhot 4b (Shema on one's bed): verified. "Even though one recited Shema in the synagogue, it is a mitzva to recite it upon his bed". (Forgiving others before sleep is given as a custom, "Many begin by ...", not attributed to 4b.)
- Barchu and Aleinu notes cite no source; nothing to verify.

## 033 Parsha recaps (`src/content/parsha/*.json`)
- All 54 `refs`: verified. `scripts/check-parsha-refs.mjs` compares each file's `refs[0]` with the `wholeRef` of
  Sefaria's "Parasha" alt structure for the five books: 54 of 54 match exactly (Vezot Haberakhah is titled
  "V'Zot HaBerachah" on Sefaria, same ref "Deuteronomy 33:1-34:12"). This covers the flagged boundaries (Yitro,
  Vayikra/Tzav, Chukat, Pinchas, Ki Tavo).
- Balak question (Rashi: tent doors not facing each other): verified. Rashi on Num 24:5 "מה טבו אהליך. על שראה פתחיהם שאינן מכונין זה מול זה"; Rashi on 24:2 adds "שלא יציץ לתוך אהל חברו".
- Korach question (Pirkei Avot 5:17, Hillel and Shammai vs Korach): verified. "זו מחלקת הלל ושמאי ... זו מחלקת קרח וכל עדתו".
- Kedoshim theme (Rabbi Akiva, "a great principle"): verified. Sifra Kedoshim 4:12 "ואהבת לרעך כמוך – רבי עקיבא אומר זה כלל גדול בתורה".
- Tazria question (tzara'at and harmful speech): verified. Arakhin 15b "one who speaks malicious speech will be afflicted with leprous marks"; 16a lists malicious speech first of seven causes.
- Chukat theme (Miriam's well): verified. Taanit 9a "The well was given to the Jewish people in the merit of Miriam".
- Vaera theme (four cups = four expressions of redemption): verified. Yerushalmi Pesachim 10:1 "מניין לארבעה כוסות ... כנגד ארבע גאולות ... והוצאתי. והצלתי. וגאלתי. ולקחתי".
- Vayakhel theme (39 melachot learned from the Mishkan): verified. Shabbat 49b "They correspond to the labors in the Tabernacle".
- Emor recap ("an eye for an eye" = monetary compensation): verified. Bava Kamma 84a, R. Shimon ben Yochai: "'An eye for an eye' ... is referring to monetary restitution".
- Vayeilech recap (mitzvah for every Jew to write a Torah scroll, from Deut 31:19): verified. Sanhedrin 21b "it is a mitzva to write a scroll of one's own, as it is stated: 'Now, therefore, write for yourselves this song'".
- Tetzaveh recap ("Moses' name does not appear"): verified. `scripts/sefaria-grep.mjs "Exodus 27:20-30:10" he "משה"` finds no match in the Masorah text of the parsha.
- Ki Teitzei recap (74 mitzvot per Sefer HaChinuch): verified. Sefaria's Sefer HaChinukh "Parasha" structure lists 74 mitzvot for Ki Teitzei (Sefaria numbering 532–605).
- Bo recap ("the first mitzvah given to them as a people"): verified. Rashi on Gen 1:1 "מהחדש הזה לכם, שהיא מצוה ראשונה שנצטוו בה ישראל".
- Beha'alotcha ("El na refa na lah", five words): verified. Num 12:13 "אל נא רפא נא לה" (five words).
- Not done here: the native-speaker read-through of the Hebrew recaps (needs a person).

## 035 Holidays guide (`src/content/holidays.json`)
Every SA/Rema se'if cited was fetched. `scripts/sa-rema.mjs` shows Sefaria's `<small>` markup, which is how the
Mechaber's words were told apart from the Rema's. Siman-only refs were checked against the siman heading (e.g. 529
"דיני שמחת יו"ט", 616 "הקטנים מתי יתחילו להתענות", 617 "דין עוברה ומניקה", 618 "דין חולה ביום הכפורים", 626/631
schach, 645/648/649/651 four species, 660/664 hakafot and Hoshana Rabba, 668/669 Shemini Atzeret / Simchat Torah,
530-545 Chol HaMoed, 682-684 Chanukah prayers, 202/225 fruit blessings / Shehecheyanu, 431-452 chametz, 460 matzah,
472-473 Seder, 489 Omer, 495-496 Yom Tov work, 551-559 Tisha B'Av, 565-566 fast-day prayers, 602, 607, 610, 619,
686-690, 423). All match the topic they are cited for.

**Rosh Hashana**
- Rema 583:1 (apples and honey): verified. "ויש נוהגין לאכול תפוח מתוק בדבש ... ואומרים תתחדש עלינו שנה מתוקה".
- Rema 583:2 (nuts; Tashlich): verified. "יש מדקדקים שלא לאכול אגוזים שאגוז בגימטריא חט ... והולכין אל הנהר לומר פסוק ותשליך".
- Tashlich "first afternoon; second day if the first is Shabbat": **corrected** (source added). This is not in the Rema. It is Mishnah Berurah 583:8 ("ויש לילך ביום א' אחר מנחה ... כשחל יום א' בשבת הולכין בשני"). Source → "Rema, Orach Chaim 583:2; Mishnah Berurah 583:8".
- "Avoid ... sour or sharp foods": **corrected**. Only sour foods have a source (MB 583:5 "יש נמנעים לבשל בר"ה מיני חומץ"); nothing supports "sharp". Text → "and some avoid sour foods" (he: "ויש הנמנעים מאוכל חמוץ"). Source → "Rema, Orach Chaim 583:2; Mishnah Berurah 583:5".
- Sephardi simanim (Horayot 12a; Keritot 6a): verified ("gourd, fenugreek, leeks, beets, and dates"). **Corrected** (source added): SA OC 583:1 itself lists them with their yehi ratzon wordings ("רוביא ... כרתי ... סילקא ... תמרי ... קרא"). Source → "Horayot 12a; Keritot 6a; Shulchan Aruch, Orach Chaim 583:1".
- Rema 582:9 (the greeting): verified. "ונוהגין שכל אחד אומר לחבירו לשנה טובה תכתב".
- SA 588 (shofar; not on Shabbat): verified. **Corrected** the ref to the se'if that says it: "588" → "588:1, 588:5" (588:5 "י"ט של ר"ה שחל להיות בשבת אין תוקעין").
- Nehemiah 8:9-10: verified ("Go, eat choice foods and drink sweet drinks and send portions ..."). Mishnah Yoma 8:9, Lev 23:24-25, SA 529, 583, 585-588, 495-496, 602: verified.

**Fasts (Tzom Gedalia, 10 Tevet, Ta'anit Esther, 17 Tammuz)**
- SA 549:1 (the four fasts): verified. "חייבים להתענו' בתשעה באב ובשבעה עשר בתמוז ובג' בתשרי ובעשרה בטבת".
- "Bathing, leather shoes and work are permitted" cited SA 550:1: **corrected** the ref in all 4 places → "550:2" ("צומות הללו חוץ מט' באב מותרים ברחיצה וסיכה ונעיל' הסנדל").
- Rema 550:1 (who need not fast), 4 places: verified in substance ("עוברות ומניקות שמצטערות הרבה אין להתענות ואפי' אינן מצטערות אין מחוייבות להתענות אלא שנהגו להחמיר"). **Corrected**: added "Some pregnant or nursing women who feel well fast by custom" (the Rema's "שנהגו להחמיר"; Hebrew in step). Also corrected the source, since children and the ill come from MB 550:4-5 ("חולה שאין בו סכנה בודאי פטור"; "וכן הקטנים ... אין מחוייבין"). Source → "Rema, Orach Chaim 550:1; Mishnah Berurah 550:4-5". Ta'anit Esther also gets Rema 686:2 ("ותענית זה אינו חובה לכן יש להקל בו לעת הצורך כגון מעוברות או מניקות").
- "Fast from dawn until nightfall" cited "SA 550, 580:2" (10 Tevet, 17 Tammuz): **corrected**. 580:2 lists the dates of past calamities and says nothing about the fast's hours. Source → "Shulchan Aruch, Orach Chaim 549:1, 550:2, 564:1" (564:1 "אוכל ושותה עד שיעלה עמוד השחר"; 550:2 "ואין צריך להפסיק בהם מבעוד יום").
- Rambam Ta'aniyot 1:2-3 (fasts as a path to teshuva): **corrected** the ref. 1:2-3 is about fasting and crying out in a communal crisis. The fixed fasts are 5:1 "כדי לעורר הלבבות לפתח דרכי התשובה". Source → "Rambam, Hilchot Ta'aniyot 5:1".
- SA 564:1 (eat the evening before): verified. SA 565-566 (Aneinu, Selichot, reading): verified.
- 10 Tevet as Yom HaKaddish HaKlali: verified from Hebrew Wikipedia, article "עשרה בטבת": "בשנת ה'תש"ט (1949) החליטה הרבנות הראשית לישראל לקבוע את י' בטבת גם כיום הקדיש הכללי לזכרם של חללי השואה שיום פטירתם לא נודע". It is not on Sefaria. The source string stays "Chief Rabbinate of Israel".
- Ta'anit Esther: SA 686:2 (13 Adar) and 687:1 (Megillah at night and by day): verified. Rema 694:1 (three half-coins before Purim): verified ("זכר למחצית השקל ... יש ליתן שלשה").

**Yom Kippur**
- Mishnah Yoma 8:9 (wrongs between people): verified. Berakhot 8b / Yoma 81b (eating on the 9th): verified (8b "the verse ascribes him credit as if he fasted on both the ninth and the tenth"). SA 604:1: verified ("מצוה לאכול בעיוה"כ").
- SA 610:2 (candle): verified. The 25-hour candle: **corrected** (source added). Source → "610:2; Rema, Orach Chaim 610:4" ("שכל איש גדול או קטן עושין לו נר ... גם נר נשמה לאביו ולאמו").
- Non-leather shoes cited SA 614:1: **corrected** → "614:2". 614:1 is about anointing; 614:2 says "אסור לנעול סנדל או מנעל של עור ... אבל של גמי או של קש או של בגד ... מותר". Yoma 73b-74a: verified.
- Rema 605:1 (kaparot): verified ("וכן נוהגין בכל מדינות אלו ואין לשנות"). The Mechaber writes "יש למנוע המנהג", which "some communities" allows for. Using money instead of a chicken is a later practice.
- Rema 610:4 (white, kittel): verified ("שנהגו ללבוש בגדים לבנים ונקיים ... ללבוש הקיטל").
- Yizkor cited "Rema 621:6", with "said ... in many Sephardi ones": **corrected**. 621:6 has the SA "נהגו לידור צדקה ביום הכפורים בעד המתים" and the Rema "ומזכירין נשמותיהם". No source was found for Yizkor in Sephardi synagogues. New text: "on Yom Kippur we pledge charity in their memory, and Ashkenazi synagogues say Yizkor. Sephardi memorial customs differ, so ask your synagogue." Source → "Shulchan Aruch, Orach Chaim 621:6 (with the Rema)".
- SA 611:1 / Mishnah Yoma 8:1 (five afflictions): verified. SA 613:2-3 (washing to the knuckles): verified. Lev 16:29-31, 23:28, SA 607, 619, 616-618, Yoma 82a-83a, 85b: verified.
- End of Ne'ilah, cited only "Rema 624:5": **corrected**. The shofar is SA 623:6 ("ותוקעין"). "Next year in Jerusalem" is MB 623:13 ("המנהג שאומרים הש"ץ והקהל לשנה הבאה בירושלים"). Rema 624:5 says "ואוכלים ושמחים במוצאי יום כיפורים דהוי קצת יום טוב", not "a simple meal". Text "break the fast with a simple meal" → "we eat and rejoice, since the evening after Yom Kippur is a little like a festival" (Hebrew in step). Source → "Shulchan Aruch, Orach Chaim 623:6; Mishnah Berurah 623:13; Rema, Orach Chaim 624:5". Starting the sukkah is in the same Rema: verified ("והמדקדקים מתחילים מיד במוצאי י"ה בעשיית הסוכה").

**Sukkot**
- Rema 624:5 (build the sukkah right after): verified (above). Lev 23:40, 42-43; SA 626-631, 645-651: verified.
- SA 648 (etrog defects) and Sukkah 41b / SA 649 (own the set on day one; gift and return): verified. 41b: "unless the other gave it to him as a full-fledged gift"; "gave it to Rabbi Akiva as a gift ... returned it to Rabban Gamliel".
- Zohar Emor 103b (ushpizin): verified. Sefaria's Daf map puts "Zohar, Emor 43:270-278" at 103b. The Soncino text there: "Let us invite the guests ... Abraham ... and King David".
- Sukkah 27a; SA 639:2 (meals in the sukkah; a snack outside): verified. 639:2 "מותר לאכול אכילת עראי חוץ לסוכה וכמה אכילת עראי כביצה מפת".
- SA 639:5 (rain): verified. SA 651, 658, 660, 664, 668, 669: verified at siman level.
- "No shaking of the lulav on Shabbat" cited SA 658:1: **corrected** → "658:2" ("ביום שבת אינו ניטל אפי' אם הוא יום ראשון").
- Work on Yom Tov cited "Lev 23:35-36; SA 530-545", which covers Chol HaMoed only: **corrected** (source added) → "Leviticus 23:35-36; Shulchan Aruch, Orach Chaim 495, 530-545".
- Order of shaking "differs between communities", cited SA 651:10: verified for the SA order ("מזרח דרום מערב צפון"). **Corrected** (source added) for the other custom: Kaf HaChayim 651:103 "ובעיר קדשנו ... נהגו להקיף דרום צפון מזרח מעלה מטה מערב כמ"ש ... האר"י". Source → "Shulchan Aruch, Orach Chaim 651:10; Kaf HaChayim, Orach Chaim 651:103".

**Chanukah**
- Chanukiah in a straight row, cited "Shabbat 21b; SA 673": **corrected** → "Shabbat 21b; Shulchan Aruch, Orach Chaim 673:1; Rema, Orach Chaim 671:4" (Rema 671:4 "להעמיד הנרות בשורה בשוה ולא בעגול"; 673:1 "כל השמנים והפתילות כשרים").
- SA 671:2 (one light the first night, adding one each night; 44 candles = 36 + 8 shamash): verified. SA and Rema 671:2 (the SA has one set per household; Ashkenazim have each member light): verified ("ואפי' אם רבים בני הבית לא ידליקו יותר"; Rema "וי"א דכל אחד מבני הבית ידליק ... וכן המנהג פשוט").
- SA 679:1 (Chanukah lights before the Shabbat candles): verified ("בערב שבת מדליקין נר חנוכה תחלה ואח"כ נר שבת").
- "Light after nightfall" cited SA 672:1: **corrected** the wording and source. The SA says "עם סוף שקיעתה"; MB 672:1 says "היינו צאת הכוכבים ... אבל באמת יש הרבה ראשונים ... על תחלת שקיעה". Added "(some communities light at sunset ...)" (Hebrew in step). Source → "... 672:1, 676:1, 676:5; Mishnah Berurah 672:1". 676:1 (three blessings the first night) and 676:5 (add the new light on the left and bless on it): verified.
- SA 671:5 (by the door or window): verified.
- "Do not use the lights" cited SA 673:1: **corrected** → "Rema, Orach Chaim 673:1". It is in the gloss: "לפי שאסור להשתמש בנר חנוכ' בין בשב' בין בחול".
- "No fasting or eulogies" cited SA 670:3: **corrected** → "670:1" ("ואסורים בהספד ותענית"). 670:3 is a narrower rule.
- Women not working while the lights burn, cited "Rema 670:1": **corrected** → "Shulchan Aruch, Orach Chaim 670:1; Mishnah Berurah 670:4". It is the Mechaber's text ("ונוהגות הנשים שלא לעשות מלאכה בעוד שהנרות דולקות"), and the half hour is MB 670:4 ("והוא כחצי שעה").
- Rema 670:2 (dairy, Judith): verified ("י"א שיש לאכול גבינה בחנוכה לפי שהנס נעשה בחלב"). Fried foods for the miracle of the oil are not in the Rema; kept as a general custom.
- SA 682-684 (Al HaNissim, Hallel, Torah reading): verified.

**Tu BiShvat**
- Deut 8:8 (seven species), SA 202, 225: verified. Magen Avraham 131:16 also supports the fruit custom ("ונוהגין האשכנזים להרבות במיני פירות של אילנות").
- "Tachanun is not said" cited "Rema 131:6": **corrected** in both places → "Shulchan Aruch, Orach Chaim 131:6". Tu BiShvat is in the Mechaber's text ("נהגו שלא ליפול על פניהם ... ולא בט"ו בשבט"). "Fasting is not customary": source added. SA 572:3 says communal fasts are not set on Tu BiShvat ("שהוא ראש השנה לאילנו'"). Source → "131:6, 572:3".
- Pri Etz Hadar: verified. It is on Sefaria as "Peri Etz Hadar" ("Seder for Tu BiShvat — written by an unknown author from the school of Rabbi Isaac Luria"), with the four cups of white and red wine.

**Purim**
- Rema 690:17 (noise at Haman's name): verified ("ומזה נשתרבב המנהג שמכים המן כשקורים").
- Esther 9:19-22; SA 695:4 (two portions to one person): verified ("שתי מנות לאיש אחד").
- Matanot la'evyonim cited "694:1-2": **corrected** → "694:1" ("חייב כל אדם ליתן לפחות שתי מתנות לשני עניים"). 694:2 is about the charity collectors.
- Rema 696:8 (costumes): verified ("מה שנהגו ללבוש פרצופים בפורים ... אין איסור בדבר"). The Rema adds "וי"א דאסור", so "ask a rabbi" stays.
- Megillah 4a; SA 687:1, 690 (night and day): verified.
- Festive meal cited SA 695:1: **corrected** → "693:2, 695:1-3". The afternoon timing is Rema 695:2 ("נוהגים לעשות סעודת פורים לאחר מנחה"); Al HaNissim is 695:3 for Birkat HaMazon and 693:2 for the Amidah.
- SA 693:4 (Vayavo Amalek), 696:3 (no fasting or eulogies), 696:1 (work permitted, custom to avoid it): verified.
- Megillah 7b / SA 695:2 (drinking; the Rema's "drink more than usual and sleep"): verified.
- Mishnah Megillah 1:1 / SA 688:1 (walled cities, 15 Adar): verified.

**Pesach**
- Exodus 12:15-19, 13:7-8; Mishnah Pesachim 2:5 (five grains); SA 431-434, 442-448, 451-452: verified.
- SA 453:4 (shmurah), 460: verified. Mishnah Pesachim 10:3 / SA 472-473: verified. SA 475:7 (matzah obligatory only the first night): verified. Lev 23:15-16 / SA 489: verified. SA and Rema 453 (kitniyot): verified (see Kashrut).
- Search customs, cited "Rema 432:2; Magen Avraham on OC 432": **corrected**. Rema 432:2 has hiding pieces of chametz ("ונוהגים להניח פתיתי חמץ"). "About ten" is MB 432:13 ("האר"י ז"ל כתב מנהג זה ושיניח יו"ד פתיתים"). The feather is MB 433:46 ("המנהג ליטול נוצות"). Magen Avraham 432 has none of these. No source was found for the wooden spoon, so it is softened to "(and often a wooden spoon)". Source → "Rema, Orach Chaim 432:2; Mishnah Berurah 432:13, 433:46". Hebrew in step.

**Lag BaOmer**
- Rema 493:2 (no tachanun; haircuts; "ומרבים בו קצת שמחה"): verified. **Corrected** the source: weddings are 493:1, so source → "Shulchan Aruch, Orach Chaim 493:1-2 (with the Rema)". Music is not in the SA; the text already says communities differ and to ask.

**Shavuot**
- Rema 494:3 (dairy, then meat with separate bread): verified ("אוכלים מאכל חלב ואח"כ מאכל בשר וצריכין להביא עמהם ב' לחם").
- Greenery "remembering Mount Sinai blooming": **corrected**. Rema 494:3 gives the reason "זכר לשמחת מתן תורה"; MB 494:10 has "שם עשבים סביב הר סיני". Text → "a custom recalling the joy of receiving the Torah and the greenery around Mount Sinai" (Hebrew in step). Source → "Rema, Orach Chaim 494:3; Mishnah Berurah 494:10".
- Magen Avraham 494 (staying up all night): verified ("איתא בזוהר שחסידים הראשונים היו נעורים כל הלילה ועוסקים בתור' וכבר נהגו רוב הלומדים לעשות כן").
- SA 494:1 (Ten Commandments reading) and Rema 490:9 (Ruth: "ונוהגין לומר רות בשבועות"): verified.
- Rema 621:6 (Yizkor on the last day): verified as a Yizkor source (above). SA YD 89: verified.
- Reasons for the dairy custom, cited "MB on OC 494": **corrected** to the exact se'ifim → "Mishnah Berurah 494:12-13". 494:12: meat needed much preparation under the new laws of shechita. 494:13: "מפני התורה שנמשלה לדבש וחלב". Song of Songs 4:11: verified ("דבש וחלב תחת לשונך").
- Lev 23:15-16, 23:21: verified.

**17 Tammuz / Three Weeks**
- Rema 551:2 (no weddings from 17 Tammuz): verified ("ונוהגין להחמיר שאין נושאים מי"ז בתמוז ואילך עד אחר תשעה באב"). SA 551 (from Rosh Chodesh Av "ממעטין בשמחה"): verified.

**Tisha B'Av**
- SA 554:1 / Ta'anit 30a (afflictions; Torah study limited to sad topics): verified. 554:1 "אבל קורא הוא באיוב ובדברים הרעים שבירמיה"; Ta'anit 30a "one may read from the book of Lamentations; from the book of Job".
- Seudah mafseket cited SA 552:1: verified (no meat, no wine). **Corrected** (source added) for the egg → "552:1, 552:5" ("ויש נוהגים לאכול ביצים קשים").
- Tallit and tefillin cited "Rema 555:1": **corrected** → "Shulchan Aruch, Orach Chaim 555:1". It is the Mechaber's text ("נוהגים שלא להניח תפילין בתשעה באב שחרית ... ובמנח' מניחים"). The item stays tagged Ashkenazi with "Sephardi customs differ; ask a rabbi".
- SA 554:20 (no greeting) and 559:3 (sitting on the ground until Mincha, now until near midday): verified.
- SA 554:5 (pregnant and nursing women fast on Tisha B'Av) and 554:6 (the ill need not): verified.
- Tisha B'Av on Shabbat, cited SA 552: **corrected** → "550:3" ("כל ד' צומות הללו אם חלו להיו' בשבת נדחין לאחר השבת").
- Yerushalmi Berakhot 2:4 (the Messiah born on Tisha B'Av): verified ("דביומא דאיתיליד איחרוב בית מוקדשא").
- SA 552, 553, 559 (fast times; Eicha at night): verified at siman level.

**Rosh Chodesh**
- SA 419:1 (festive meal), 422:2 (half Hallel; Ashkenazim bless, Sephardim do not), 424:1 (Ya'aleh V'Yavo in Birkat HaMazon), 418:1 (no fasting), 131:6 (no tachanun), 423: verified.
- Birkat HaChodesh cited "Rema 417:1": **corrected** → "Mishnah Berurah 417:1" ("מנהג קדמונינו לברך את החודש בשבת שלפני ר"ח"). 417:1 has nothing on it.
- The women's custom not to work, cited "Rema 417:1": **corrected** → "Shulchan Aruch, Orach Chaim 417:1". It is the Mechaber's text: "והנשי' שנוהגות שלא לעשות בו מלאכה הוא מנהג טוב".

**Not done here** (needs a person): the Hebrew proofread of the agent-drafted holiday text, and a read of the
Tisha B'Av, Rosh Chodesh and Chol HaMoed entries for tone.

## Tools added (network, by hand only)
- `scripts/list-sources.mjs <file.json>...` lists every source or ref field.
- `scripts/sefaria-batch.mjs <he|en|both> <maxChars> "<ref>"...` prints several refs.
- `scripts/sefaria-grep.mjs "<ref>" <he|en> "<regex>"` finds the segment that says something.
- `scripts/sa-rema.mjs "OC 131:6"` shows which words are the Rema's.
- `scripts/check-parsha-refs.mjs` compares the parsha refs with Sefaria's Parasha structure.
