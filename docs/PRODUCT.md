# Daily Keruv — Product Brief

Source of truth for what we are building. Any agent (Claude, Codex, on any machine)
must read this before planning or implementing. Update it when the user changes direction;
do not silently drift from it.

## Who and why
A daily companion app for the user and their girlfriend as they grow closer to Judaism
("keruv" = drawing near). Tone: warm, encouraging, never preachy or guilt-inducing.
Beginner-friendly, but respectful and accurate.

## Core features (user's original request)
1. **Mitzvot** — a browsable list of mitzvot, plus a new "mitzvah of the day" every day.
2. **Kashrut reminders** — reminders of kosher rules.
3. **Prayer reminders** — nudges to daven (Shacharit, Mincha, Maariv, brachot, etc.).
4. **Zmanim by location** — prayer times computed from the user's location and timezone
   (sunrise, sunset, latest Shema, candle lighting, havdalah, etc.).
5. **Parsha of the week** — recap + explanation of the weekly Torah portion.
6. **Game-like and satisfying** — streaks, points/XP, levels, badges, progress rings,
   completion animations, gentle haptics/sounds. Rewarding, not addictive or shaming.
7. **Look & feel** — colours of Israel (blue and white, flag blue ~#0038B8) with a
   first-class **dark mode**. See "Theme & branding" under Decisions.
8. **Bite-sized text study** — read short chunks of the actual books (Torah, Tanach,
   Pirkei Avot, Mishnah, siddur, etc.) a little at a time, tracking progress.
9. **Dedicated sections** — a **Shabbat** section (rules/halachot) and a **Kashrut**
   section, in one **Guide** tab with a switch between them. **Daily interesting facts** from
   both surface on the home screen, one a day, taking turns.
10. **Bilingual** — full **Hebrew and English** UI and content, including RTL layout for Hebrew.
11. **Tradition setting** — choose **Ashkenazi** or **Sephardi** customs; content, nusach,
    and rulings adapt where the traditions differ (e.g. kitniyot on Pesach, waiting
    times between meat and dairy, nusach of prayers).
12. **Full daily siddur** — see "Siddur" under Decisions.
13. **Jerusalem compass** — see "Compass" under Decisions.
14. **Kavanah lessons — a BIG section.** Structured lessons on intention/focus in prayer
    and mitzvot: learning paths with units, short lessons, reflections, and practice
    exercises. Treat this as a flagship area, not an afterthought.

## Guiding principles
- **Accuracy over invention.** Halachic, textual and calendar content must come from
  reputable sources (e.g. Sefaria for texts, Hebcal / KosherZmanim-style calculations for
  zmanim and parsha). Never have the model fabricate halacha or quotes. Where practice
  varies, say so and suggest asking a rabbi.
- **Privacy.** Location and personal progress stay on-device unless the user opts in.
  No secrets or API keys committed to the repo.
- **Two people.** Built for a couple; keep room for shared/partner features
  (see open questions).
- **Small daily habit.** Home screen should be doable in a couple of minutes a day.

## Home screen (sketch)
- Greeting + Hebrew date, today's zmanim (next prayer highlighted)
- Mitzvah of the day
- One daily fact card (Shabbat, Kashrut and Family facts take turns, day by day)
- Today's bite-sized reading + kavanah lesson
- One progress card: streak, XP and level together
- Parsha of the week card

Keep it simple (decided 2026-09-28): fewer cards on Home and five tabs (Home, Siddur, Learn,
Kavanah, Guide).

## Decisions (confirmed by user, 2026-09-27)
- **Platform:** a mobile app (iOS + Android, since the two partners may use different phones).
  Recommended stack: Expo / React Native + TypeScript. Change this only if the user asks.
- **Joint streak:** the couple share one streak. This needs light sync between two devices:
  a pairing/invite flow and a small backend (e.g. Supabase/Firebase). Sync only what the
  joint streak and partner features need; everything else stays on-device.
- **Connectivity & storage:** works offline but stays small. Hybrid approach:
  - Bundle a small core: mitzvot list, daily facts, kavanah lessons, UI strings (he/en).
  - Calculate zmanim, the Hebrew calendar, parsha, Shabbat and Yom Tov times **locally**
    (no network needed).
  - Fetch book texts on demand (e.g. Sefaria API) and cache them with a size cap
    (evict the oldest first). Prefetch the next few chunks so daily reading works offline.
  - No large bundled text corpora.
- **Notifications:** a fully customisable schedule (which reminders, times, days,
  quiet hours). Prayer reminders can be tied to zmanim (e.g. "30 min before sunset
  for Mincha"). **No notifications on Shabbat or Yom Tov**; work out the window locally
  from candle lighting to havdalah for the user's location.
  **Havdalah reminder (added 2026-10-07):** when Shabbat or Yom Tov ends, a reminder of the order:
  Maariv first (with Atah Chonantanu), then Havdalah, worded for the day (after Yom Tov: wine only;
  after Yom Kippur: a flame lit before it, no spices; when Tisha B'Av begins: the flame only, and the
  cup after the fast). Sources: SA OC 294:1, 296:1, 491:1, 556:1, 624:3-4. After Shabbat and after
  Yom Tov the siddur's Maariv ends with "Havdalah at home, after Maariv" (not when Yom Tov or Tisha
  B'Av begins; after Yom Tov without spices or flame, after Yom Kippur without spices), and the
  reminder opens it.
- **Books for bite-sized reading (first set):**
  - Talmud (Bavli; Daf Yomi-style option)
  - **Midrash (Rabbah, Tanchuma) and Orot (Rav Kook) removed (decided 2026-09-28):** they didn't work.
  - Shulchan Aruch: follows the tradition setting (Sephardi → Mechaber;
    Ashkenazi → include the Rema's glosses, optionally Mishnah Berurah)
  - **Tanya is dropped (decided 2026-09-28).** Its only digitised text on Sefaria, in both
    Hebrew and English, is CC-BY-NC.
  - **Mishnah Berurah source (decided 2026-09-28):** Hebrew only.
    - Simanim 187–697: Sefaria "On Your Way" version (Public Domain).
    - Simanim 1–186: Hebrew Wikisource, page "משנה ברורה על אורח חיים <siman>" (CC-BY-SA 4.0,
      so credit it). Wikisource has all 697 simanim, so it can also serve every siman if
      one consistent source is simpler.
  - Check that each book is available in Hebrew and English from the chosen source before
    building it.
  - **Missing English is fine (decided 2026-09-28):** if a book or passage has no freely
    licensed English, show the Hebrew only there. There's no need to raise it again.

- **Theme & branding:** a holy Jerusalem look. Lots of white and warm Jerusalem-stone
  cream, the Judean mountains, and sunshine (golden light, soft sun rays). Use Israel blue
  as the accent colour.
  - Light mode is a sunny day over the Jerusalem hills.
  - Dark mode is Jerusalem at night: deep blue sky, stone lit up warm, stars.
  - **Logo:** a cartoon, friendly **Third Temple**: rounded, warm and welcoming
    (not photorealistic).
- **App name:** Daily Keruv, shown in English in both the English and Hebrew UI (decided 2026-09-28; no Hebrew name).
- **Grace day:** the joint streak allows one grace day **per week**, so one missed day a week
  does not break it.
- **Shabbat & Yom Tov counter and rule** (Yom Tov is treated the same as Shabbat):
  - A "Shabbatot kept" counter goes up by one for each Shabbat or Yom Tov the app was
    **not opened**. It is labelled to include Yom Tov.
  - **Opening the app on Shabbat or Yom Tov loses the streak.** The window runs from candle
    lighting to havdalah for the user's location (Israel vs. diaspora Yom Tov days),
    worked out locally.
  - The grace day does **not** cover this.
  - Record Shabbat opens locally and sync them after havdalah. No network use on Shabbat.
  - The app should say this clearly during onboarding, and before Shabbat in the
    pre-Shabbat reminder, so nobody loses a streak by surprise.
- **Shabbat preparation checklist (added 2026-09-28):** a tick-off list in the Guide → Shabbat
  tab of what to prepare before Shabbat: food and drink, home, lights and appliances (candles,
  fridge light, timers), personal items, and putting the phone away. Bundled bilingual content in
  `src/content/shabbatChecklist.json`. Ticks stay on-device and start fresh for each Shabbat.
  It does not award XP, so it stays a calm aid rather than a game.
- **Kashrut questions (added 2026-09-28):** a "Common questions" Q&A card at the top of the
  Guide → Kashrut tab, right under the daily fact and above the topic list. Each question opens to a
  short answer (tradition-aware where customs differ) and links to the related topic. Bundled
  bilingual content in `src/content/kashrutQuestions.json`.
- **Siddur (added 2026-09-27):** a full daily (weekday) siddur, in Hebrew with English
  alongside, following the tradition setting (Ashkenazi → Nusach Ashkenaz;
  Sephardi → Edot HaMizrach). Nusach Sefard (Chassidic) could be added as an option later.
  - Includes Shacharit, Mincha, Maariv, Kriat Shema al HaMita, Birkat HaMazon, Me'ein Shalosh,
    Asher Yatzar and common brachot (food, Tefilat HaDerech, etc.).
  - It is **calendar-aware** (worked out locally with hebcal): shows or hides Ya'aleh
    V'Yavo, Al HaNissim, Hallel, Tachanun, Mashiv HaRuach/Morid HaTal and V'Ten Tal
    U'Matar, the fast-day and Aseret Yemei Teshuvah inserts, and the Israel vs. diaspora
    differences. It also jumps to the current prayer from the zmanim.
  - Shabbat and Yom Tov services are not needed in the app, since it must not be opened
    then. It can remind users to use a printed siddur.
  - **Works fully offline:** the text for the chosen nusach is downloaded once and kept
    permanently (it does not count towards the book-cache limit). Switching tradition
    downloads the other nusach. Nothing is bundled in the install.
  - Each prayer section links to its related Kavanah lessons, and shows short kavanah
    notes inline, which can be collapsed.
  - Readable reading mode: adjustable font size and Hebrew with nikud.
    **No transliteration (decided 2026-09-28).**
  - **Text styles (added 2026-09-27):** the user can choose between several Hebrew
    typefaces. All must render nikud correctly and be openly licensed (OFL/GPL+font
    exception). Candidates:
    - a classic siddur serif (Taamey Frank CLM or Frank Ruhl Libre)
    - David Libre
    - Noto Serif Hebrew
    - a clean sans (Noto Sans Hebrew)

    Also provide:
    - English font choice (serif or sans)
    - font size and line spacing
    - layout: Hebrew only, English only, side by side, or line by line (interlinear)
    - nikud on or off

    Liturgy structure is styled consistently: section headings, instructions (small and
    muted: "stand", "bow here", "on Rosh Chodesh add…"), the congregation's responses
    (highlighted), and inserts that apply today (gently marked).

    Bundle one default Hebrew font. Other fonts download on demand and are pinned once
    chosen, to keep the install small.
  - **"Koren-style" layout (added 2026-09-27):** a reading mode inspired by the Koren
    Siddur's clean design.
    - Prayers are broken into short lines, one phrase or idea per line (poetic line
      breaks), with generous white space and centred poetic passages.
    - Bilingual view on a tablet: Hebrew and English face each other in aligned blocks.
      On a phone they alternate block by block.
    - Distinct styles for instructions (small, muted), headings, and the congregation's
      responses.
    - Pronunciation aids where the source text marks them: sheva na and kamatz katan are
      shown distinctly.
    - **Licensing limit:** the Koren typeface and the Koren/Sacks translation and text are
      copyrighted, so do NOT copy or imitate them closely. Use an open font with a similar
      feel (e.g. Taamey Frank CLM or Frank Ruhl Libre) and a freely licensed text.
    - Phrase line breaks come from the source's own segmentation where it exists.
      Otherwise use a small hand-authored line-break layer for the core prayers (Shema,
      Amidah, Birkat HaMazon), falling back to breaking at punctuation.
  - Check that the siddur text and English translation are available and freely licensed
    (e.g. Sefaria) before building.
  - **Missing English is fine (decided 2026-09-28):** where no freely licensed English exists
    (e.g. parts of Edot HaMizrach, or Hallel and Al HaMichyah in Ashkenaz), show the Hebrew
    only for those sections. See `.work/research/sefaria.md` for the gaps.
  - **Siddur improvements (requested 2026-09-29, tasks 055–061):**
    - Shacharit follows the source siddur's order, starting with Modeh Ani, and includes the Tallit and Tefillin prayers.
    - Sourced bowing and stepping instructions in every Amidah.
    - A private, on-device list of names for the sick that fills the prayer in Refa'einu.
    - A text layout that shows the prayers in Hebrew with the instructions in English.
    - Every weekday section the source has (Kaddishes, Song of the Day, Rosh Chodesh Musaf, etc.), plus Borei Nefashot, Havdalah, Kiddush Levana and Chanukah lights.
    - A live validation suite that checks the siddur text against Sefaria.
  - **Veyiten Lekha (decided 2026-09-29):** use Sefaria's only version (Siddur Veshinantam, Hebrew, licence
    unknown) despite the free-licence rule. It is credited in About; replace it if a freely licensed text appears.
  - **Kabbalistic Name vocalisations (decided 2026-09-28):** the Edot HaMizrach source spells
    God's Name with a different Kabbalistic vocalisation in each blessing (e.g. יֹהֵוָהֵ,
    יַהַוַהַ). Add a text-style menu option, "Kabbalistic vocalisation of the Name".
    - **Off (default):** normalise every form to the standard spelling.
    - **On:** show the source's vocalisations exactly as they are.
    - The option only has an effect where the source text has these forms.
- **Holidays guide (added 2026-09-28):** a third switch option, "Holidays", in the Guide tab. Practical
  info for every holiday and fast day: what to **buy or prepare** beforehand (e.g. a lulav and etrog
  for Sukkot), what we **do**, and what we **avoid** (e.g. leather shoes on Yom Kippur, with the other
  afflictions). Tradition-aware, sourced, "ask a rabbi" where practice varies. Bundled bilingual content in
  `src/content/holidays.json`; dates come from hebcal. Also planned: a Home card only in the weeks before a
  holiday, with a tick-off prep list (no XP), and holiday/fast-day reminders (never on Shabbat or Yom Tov).
- **Family life (added 2026-09-28):** a fourth Guide switch option, "Family", on building a Jewish home:
  shalom bayit, mezuzah, hospitality, Shabbat and holidays with children, blessing children, marriage in
  outline, raising children Jewishly, and the laws of family purity as a respectful overview only. Bundled
  bilingual content in `src/content/familyGuide.json`. It does not assume the couple's status or plans. A
  home-setup checklist (mezuzot, Shabbat items, kitchen; on-device, no XP) follows.
  **Family purity helper (decided 2026-09-28):** the user wants a private helper for taharat hamishpacha,
  **off by default and turned on by a Settings switch once the couple is married**. While off, nothing of it
  appears in the app; the overview in the Family guide stays. It only computes calendar dates from
  what the user enters (customs configurable), never gives a psak, stays on-device (optional lock, never
  synced or shared, neutral notification text), and has no XP. Spec done (task 048, `.work/research/family-purity.md`); build is task 049. Decided: no reminders counted from a date, no daily ticks, no notes field, no partner sharing in v1; the user decided (2026-09-28) to skip a separate rabbi/yoetzet review gate, so the wording ships as written and the sources stay marked unverified.
- **Planned additions (proposed 2026-09-28, tasks 035–049 in `.work/tasks/`):** holidays (035–037), counting
  the Omer (038), personal dates such as yahrzeits and Hebrew birthdays, on-device only (039), in-app partner
  nudges (040), an optional private mitzvah journal (041), a Friday weekly recap merged with the pre-Shabbat
  reminder (042), search (043), a Jewish calendar of fasts, holidays and important dates (045), and a home-screen widget, research first (044). Home stays simple: new cards
  appear only when relevant.
- **Tanakh study and notes (added 2026-09-29, tasks 065–069):** a Tanakh section in the Learn tab to study
  the Torah, Nevi'im and Ketuvim chapter by chapter (Miqra according to the Masorah, CC-BY-SA; JPS 1917, PD),
  plus Tanakh as a daily bite-sized book. In every Learn book the user can highlight words or phrases
  (long-press to start, tap to end; gold, blue or green) and attach a note; a "My notes" list in Learn.
  Notes stay on the device; each note can optionally be shared with the partner (synced via Supabase).
- **Torah feed (added 2026-11-01, tasks 102–104):** a reels-style section in the Learn tab for learning the Five
  Books of Moses: **one verse per full-screen card**, swiped vertically. Two orders with a switch: continue from
  where you left off (Genesis 1:1 to the end of Deuteronomy) or this week's parsha (range from hebcal's leyning).
  Text: the same verified Sefaria versions as Tanakh study (Miqra according to the Masorah; JPS 1917). Swiping past
  a chapter's last verse marks the chapter read (XP and streak, like Tanakh study). On each card, **commentaries on
  tap**: Rashi plus other classic commentators (Ramban, Sforno, Ibn Ezra), freely licensed versions only, credited
  in About. **AI insights (task 104, decided 2026-11-01):** an "Insights" button on each card opens a page for its
  chapter, clearly labelled as AI-written. Generated ahead of time (one per chapter, 187) and bundled, so there is
  no API key, server or network call. Paraphrase only, no quotes, no halachic rulings. English for now.
- **Names and friends (added 2026-09-29, tasks 070–075):** each person sets a display name (stored in
  Supabase) so the partner and friends see it. Besides the partner you can add **friends** by invite code.
  Friends can see notes you share with them (partner, all friends, or chosen friends), exchange the same gentle
  nudges, and see each other's streak and level (a setting, on by default, turns this off). Keep it gentle:
  no leaderboards. Opening a note scrolls to its verse.
- **Compass (added 2026-09-27):** a compass that points towards Jerusalem, for facing the
  right way when davening.
  - The target is the Temple Mount (Kodesh HaKodashim, about 31.7781 N, 35.2354 E).
    Calculate the bearing from the user's location as a pure, tested function.
  - Use the device's true heading, not magnetic north (expo-location heading or sensors).
    Show a calibration hint when accuracy is low.
  - Default to the great-circle (shortest-path) direction. In some places it differs a lot
    from the rhumb-line or "mizrach" direction; many communities in the Americas face
    east, for example. Offer the alternative as a setting, explain it briefly and suggest
    asking a rabbi.
  - Satisfying feedback: gentle haptic and a golden glow when you are facing Jerusalem
    (within about ±5°). Works fully offline.
  - Can be reached from the Home screen and from the Amidah in the siddur.
- **Sync backend:** Supabase (only for pairing and the joint streak and partner features).
- **Shared Shabbat rule:** if **either** partner opens the app on Shabbat or Yom Tov,
  the joint streak breaks.

## Open questions
- None right now. Add new ones here as they come up.

## Technical conventions
- Expo (managed) + expo-router + TypeScript (strict). ESLint (eslint-config-expo), Jest (jest-expo).
- Pure domain logic (zmanim, calendar, streak, content selection) lives in `src/lib/` as
  plain TypeScript with unit tests, with no React imports. UI goes in `app/` (routes) and
  `src/components/`.
- Calendar, zmanim and parsha: `@hebcal/core`, calculated on-device.
- i18n: i18next + react-i18next, en/he string files, RTL for Hebrew.
- Bundled content: small bilingual JSON in `src/content/`.
- Add Expo-managed deps with `npx expo install <pkg>` (prefix `EXPO_OFFLINE=1` if the Expo API is unreachable). Route-free tests go in `src/__tests__/` (files under `app/` become routes).

## Status
- 2026-09-28: every feature in this brief has a first implementation (tasks 001–034 in
  `.work/tasks/`). Items still to verify (sources, Sefaria refs, device testing, Supabase
  setup) are listed in `.work/HANDOFF.md` → "Double-check batch".
- Work is planned by the orchestrator into `.work/tasks/*.md` (see `AGENTS.md`).
- Current state and next steps: `.work/HANDOFF.md`.
