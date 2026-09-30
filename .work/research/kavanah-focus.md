# Kavanah path "Focus and presence" (task 096): sources checked

Every `source` block in `src/content/kavanah/focus.json` was fetched from Sefaria (API v3, default Hebrew
version) on 2026-09-30 with `scripts/sefaria-text.mjs` / `sefaria-grep.mjs`, and the Hebrew quote was then
checked automatically: after removing nikud, punctuation and maqaf, each part of the quote (split at "...")
appears in the source text. English quotes are our own faithful translations, checked against the Sefaria
English versions. We did not copy the Davidson, Touger, JPS or Breslov Research translations, because their
licences are restrictive.

| Ref | Status | Hebrew quoted |
|---|---|---|
| Mishnah Berakhot 5:1 | verified | חסידים הראשונים היו שוהים שעה אחת ומתפללים, כדי שיכונו את לבם למקום |
| Mishneh Torah, Prayer and the Priestly Blessing 4:16 | verified | לפיכך צריך לישב מעט קדם התפלה כדי לכון את לבו |
| Mishneh Torah, Prayer and the Priestly Blessing 4:16 | verified | כיצד היא הכונה. שיפנה את לבו מכל המחשבות ויראה עצמו כאלו הוא עומד לפני השכינה |
| Mishneh Torah, Prayer and the Priestly Blessing 4:16 | verified | ואחר כך יתפלל בנחת ובתחנונים ולא יעשה תפלתו כמי שהיה נושא משאוי ומשליכו והולך לו |
| Mishneh Torah, Prayer and the Priestly Blessing 4:15 | verified | מצא דעתו משבשת ולבו טרוד אסור לו להתפלל עד שתתישב דעתו |
| Berakhot 6b | verified | כל הקובע מקום לתפלתו — אלהי אברהם בעזרו (R. Helbo in the name of Rav Huna) |
| Shulchan Arukh, Orach Chayim 90:19 | verified | יקבע מקום לתפלתו שלא ישנהו אם לא לצורך |
| Berakhot 34b | verified | אל יתפלל אדם אלא בבית שיש שם חלונות... וכוין פתיחן ליה בעליתה נגד ירושלם (source has "(לקבל) [נגד]"; we use the corrected reading נגד) |
| Berakhot 31a | verified | אין עומדין להתפלל לא מתוך עצבות... אלא מתוך שמחה של מצוה |
| Berakhot 28b | verified | וכשאתם מתפללים — דעו לפני מי אתם עומדים (R. Eliezer when ill, to his students) |
| Psalms 16:8 | verified | שויתי ה' לנגדי תמיד כי מימיני בל אמוט (the Name written ה') |
| Shulchan Arukh, Orach Chayim 1:1 (Rema) | verified | שויתי ה' לנגדי תמיד הוא כלל גדול בתורה ובמעלות הצדיקים אשר הולכים לפני האלהים |
| Psalms 51:17 | verified | אדני שפתי תפתח ופי יגיד תהלתך |
| Shulchan Arukh, Orach Chayim 98:1 | verified | ואם תבא לו מחשבה אחרת בתוך התפלה ישתוק עד שיתבטל המחשבה (source abbreviates "המחשב'") |
| Mishnah Sotah 7:1 | verified | אלו נאמרין בכל לשון... קריאת שמע, ותפלה, וברכת המזון |
| Berakhot 13a | verified | ״שמע״ — בכל לשון שאתה שומע |
| Shulchan Arukh, Orach Chayim 101:4 | verified | יכול להתפלל בכל לשון שירצה... ויש אומרים דאף יחיד כששואל צרכיו יכול לשאול בכל לשון שירצה חוץ מלשון ארמי (the lesson says the views differ and suggests asking a rabbi) |
| Mishnah Berakhot 4:4 | verified | רבי אליעזר אומר, העושה תפלתו קבע, אין תפלתו תחנונים |
| Pirkei Avot 2:13 | verified | וכשאתה מתפלל, אל תעש תפלתך קבע, אלא רחמים ותחנונים לפני המקום ברוך הוא |
| Likutei Moharan, Part II 25:1 | verified | ההתבודדות הוא מעלה עליונה וגדולה מן הכל... ותפלה ושיחה זו יהיה בלשון שמדברים בו (labelled as a Chassidic/Breslov custom) |
| Psalms 145:18 | verified | קרוב ה' לכל קראיו לכל אשר יקראהו באמת |
| Proverbs 24:16 | verified | כי שבע יפול צדיק וקם |
| Berakhot 32b | verified | אם ראה אדם שהתפלל ולא נענה — יחזור ויתפלל. שנאמר: ״קוה אל ה׳ חזק ויאמץ לבך וקוה אל ה׳״ (R. Hama b. R. Hanina) |
| Berakhot 21a | verified | ורבי יוחנן אמר: ולואי שיתפלל אדם כל היום כולו (said about someone unsure whether they prayed; the lesson says so) |

Context claims also checked in the same texts: the Rema's gloss on OC 1:1 compares how a person behaves alone
at home with how they behave before a great king. Psalms 51:17 is said just before the Amidah.
