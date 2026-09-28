# Family purity (taharat hamishpacha) helper: research and spec for task 049

Written 2026-09-28. Research and spec only: no production code, no dependencies.

**Source-checking note.** No web access was assumed and none was used. Every halachic source below is cited
**from memory and is marked "verify"** (chapter and seif numbers especially). Someone with the Shulchan Aruch
open (Sefaria) must check each citation before any of it appears in the UI. The technical figures (hebcal
times, existing code) were checked against the repo and the installed `@hebcal/core`.

## 1. Product stance in one paragraph

The helper is a **private, on-device diary of dates the user enters, with calendar arithmetic and a
Hebrew/civil date converter**. It records what a person's rabbi or yoetzet told them. It never decides
whether anyone is tamei or tahor, never calculates onot or vestot as a ruling, never interprets a stain, a
colour or a medical situation, and never says what is permitted or forbidden. Every screen carries an "ask
your rabbi" line. Off by default; while off it is completely absent (section 6). No XP, streak, badge, sound
or animation is attached to it, ever.

## 2. What can and cannot be automated

### 2.1 Safe to automate (calendar facts, from the user's own inputs)

| Feature | How | Rabbi flag |
| --- | --- | --- |
| Civil date to Hebrew date and back | `HDate` from `@hebcal/core`, already used in `src/lib/calendar.ts` (`getHebrewDate`) | none |
| Nightfall (tzeit) and sunset for the saved location and date | `getZmanim(date, loc)` in `src/lib/calendar.ts`, keys `sunset` and `tzeit` (hebcal 8.5 degrees) | Which nightfall to use is a custom (setting, 3.2). Twilight is never resolved by the app (2.3) |
| Which Hebrew day a moment the user entered belongs to (before or after the configured nightfall) | Compare the entered instant with the boundary | In the twilight window the app shows a neutral "ask your rabbi which day to count" and lets the user choose |
| "Day N since the date you entered" | Civil-date arithmetic on `YYYY-MM-DD` strings (never millisecond maths across DST) | none |
| Date that follows from the user's own numbers: entered start date + their chosen minimum days = "the earliest day your setting allows"; entered hefsek date + their chosen number of clean days = "mikveh night" | Pure function over customs (3.1) | Shown as "based on the numbers you entered", with "confirm with your rabbi" |
| Whether a date falls in a Shabbat/Yom Tov window, or on Yom Kippur / Tisha B'Av, at the user's location | `getRestWindows` / `isInRestWindow` in `src/lib/shabbat.ts` and the existing holiday code | Info only, "ask your rabbi" (5) |
| Sunset on the hefsek day (a fact, shown as "sunset today: HH:MM") | `getZmanim().sunset` | Whether the app's sunset is the right cut-off is a custom; see 3.2 |
| Neutral reminders at times the user picks | Existing planner (`planNotifications`), which already drops anything inside a rest window and quiet hours | see 6.5 |
| User-entered override of any computed date | Stored as `source: 'manual'` and shown in preference to the computed one | The rabbi's instruction always wins over the app |

### 2.2 Must NOT be automated (flag: rabbi / yoetzet)

- Whether a woman is niddah, tamei or tahor, or whether "it counts". No such state, word or colour anywhere.
- Onot, vestot and any prediction (veset hachodesh, veset haflagah, ona beinonit / yom hachodesh / day 30
  and 31 / day 33, haflagah, veset kavua and the rest). These are rulings with dependencies on medical facts,
  history and disputes. Sources for background only: Shulchan Aruch Yoreh Deah 184 to 190 and the Rema
  there (verify chapter numbers). **Decision for v1: not even a "remind me N days after date X" feature**,
  because in practice it becomes an ona calculator. See open question Q1.
- Interpreting anything seen or felt: stains (kesamim), colours, "is this blood", spotting, bleeding outside
  the expected time, ketamim, discharge. No fields to record them and no text that hints at them.
- Medical situations: pregnancy, nursing, childbirth (first-time counts), miscarriage or bleeding after it,
  contraception (hormonal or IUD), fertility treatment, any gynaecological condition, menopause. Also first
  night after the wedding (dam betulim) and anything to do with a kallah before marriage. The helper does not
  cover these and the intro says so plainly and points to a rabbi or yoetzet halacha.
- Bedikah results, the quality of a hefsek taharah, moch dachuk, or whether a bedikah is "clean". The app
  records only dates the user types. It never records results. (If a "done" tick is wanted, that is Q2.)
- Deciding the correct day when the moment is between shkiah and tzeit (bein hashmashot) or whether a
  hefsek done near sunset is valid.
- Deciding whether immersion may or may not take place on a given night (Shabbat, Yom Tov, Yom Kippur,
  Tisha B'Av, or after a delay). The app only shows the calendar fact (5).
- Saying what is permitted or forbidden between the couple, harchakot, or anything about how to behave.
- Advice, "you are late", "you missed", "it is time to", "you should".

### 2.3 Language rules (enforced by a content test in 049)

Allowed words: "date", "day N since the date you entered", "the date your settings give", "your rabbi's
instruction", "night of...", "information", "ask your rabbi". Forbidden in en/he strings: tamei, tahor,
impure, pure, unclean, clean (except the label "clean days" where it names the user's own configured count,
quoted as "the count your rabbi gave you"), forbidden, permitted, must, should, allowed, late, overdue,
missed, safe, danger, and any second-person imperative about behaviour. 049 adds a test that scans the
helper's string keys for this list (Hebrew equivalents: טמא, טהור, אסור, מותר, חייבת, צריכה, איחור, פספסת).

## 3. Customs, exposed as settings and never hard-coded

All live in one `customs` object, edited on the "My customs" screen, each with a one-line help text and the
line "Set these as your rabbi or yoetzet told you. If unsure, ask." Defaults are the widely taught starting
points, presented as defaults, not as rulings.

### 3.1 Day counts

| Setting | Default | Range | Notes and sources |
| --- | --- | --- | --- |
| `minNiddahDays` (minimum days from day 1 to the earliest day for hefsek) | **5** | 3 to 14, stepper | The common practice is at least five days (Rema, Yoreh Deah 196:11, verify). The Mechaber is often quoted as allowing hefsek from an earlier day (Shulchan Aruch 196:11, verify); some communities follow that, most do not. Expose the number, do not name traditions in the UI beyond a help line. Torah source for the base seven-day period: Leviticus 15:19 (verify) |
| `cleanDays` (days counted from the day after the hefsek before the mikveh night) | **7** | 1 to 14, stepper, help text: "7 is the standard count. Change only if your rabbi told you to." | Shulchan Aruch, Yoreh Deah 196 (verify); base: Leviticus 15:28 |
| `countHefsekDay` | off | on/off | Whether the hefsek day itself counts. The common practice is that it does not (day 1 is the next day). Hidden under "Advanced"; only if a rabbi said so. Sources: Yoreh Deah 196 (verify). Optional; may be dropped if 049 finds it adds risk (Q3) |
| `hefsekMarginMinutes` | 0 | 0 to 30 | Only changes the text "sunset today: HH:MM" to "sunset minus N minutes" for users whose custom is to finish before a margin. Display only |

### 3.2 Which nightfall

`nightBoundary`: one of
- `tzeit` (default; hebcal 8.5 degrees, the same value the rest of the app calls `tzeit`),
- `sunset` (day changes at shkiah; there is then no twilight window),
- `minutesAfterSunset` with a number (for example 40, 50 or 72, per family/community custom).

It decides only: (a) which Hebrew day an entered moment is counted in, (b) the time printed as "from HH:MM"
on the mikveh night. The twilight window is `sunset` to boundary; the app never picks a side there.
Related question of when to immerse relative to sunset/tzeit is a custom too (the boundary above is only what
the app prints; some immerse right after shkiah, others after tzeit). Sources: Shabbat 34b on bein hashmashot
and Yoreh Deah 196 and 197 (verify).

### 3.3 Traditions and family customs

- `tradition` follows the existing app setting (Ashkenazi / Sephardi) **for default values only** (shown, not
  silently applied): the defaults above are the same for both; this hook exists so that a future rabbinic
  review can set different defaults without code changes. The UI never labels a value "the Ashkenazi ruling".
- `customNote` (free text): **not in v1** (privacy and scope; see Q4).
- Chassidic, Yemenite, Moroccan, Hungarian and other family customs: reachable only through the numeric
  settings above and manual date overrides. The intro screen says: "Families and communities differ.
  Enter what your rabbi told you."

## 4. Sources for every rule the UI states

The UI states very few rules (it is a date tool). Each stated line has its source; rabbi review is a gate
before release. All "verify".

| Statement in UI | Source (verify all) |
| --- | --- |
| Family purity is the Torah's laws of marital intimacy relative to the cycle | Leviticus 15:19-28, 18:19, 20:18; Shulchan Aruch, Yoreh Deah 183-200 (as already stated in `familyGuide.json`) |
| Days are counted from the evening, as the Hebrew day starts at nightfall | Genesis 1:5 ("and there was evening and there was morning"); Berachot 2a |
| A minimum number of days, then a hefsek taharah before sunset, then a count of clean days | Yoreh Deah 196 (esp. 196:1, 196:11, verify), Niddah 66a (verify) |
| Immersion is at night, after the count | Yoreh Deah 197 and 198 (verify); 200 for mikveh procedure (verify) |
| Rabbi Meir on the value of the separation | Niddah 31b (already in `familyGuide.json`) |
| Ask a rabbi or yoetzet halacha | Yoreh Deah 242 and general "aseh lecha rav" (Avot 1:16), verify |
| Immersion on Shabbat / Yom Tov night involves a rabbinic discussion | Yoreh Deah 197 and Orach Chaim 339 to 340 style questions; **verify exact citations**. UI only says "this night is Shabbat/Yom Tov; ask your rabbi" and cites nothing more |

The information text under each "Learn more" link is not copied from any book beyond the one-line
statements above; Sefaria links (`https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.196`, verify URL
form) can be offered as "source", opening the browser only on tap and never on Shabbat.

## 5. Shabbat and Yom Tov rule

- **No notification** for the helper inside a rest window: already true of `planNotifications` (drops
  anything inside a window and quiet hours). 049 must add a test with a helper reminder dated inside a window.
- The app itself must not be opened on Shabbat / Yom Tov (it breaks the joint streak; see PRODUCT.md), and
  the helper is inside the app, so opening it in a window also breaks the streak. The lock screen and
  the helper never invite opening. Any note about a night that falls in a window must therefore appear
  **before** the window: on the entry screen in the days ahead, and optionally in a neutral "day before"
  reminder that lands before candle lighting (user-configured, default off).
- **A mikveh night that falls on Shabbat / Yom Tov** (also flagged: Yom Kippur, Tisha B'Av; detect with the
  existing holiday code) is shown as **information only**, with fixed text:
  - en: "This night falls on Shabbat or Yom Tov. Please ask your rabbi or yoetzet how to proceed."
  - he: "הלילה הזה חל בשבת או ביום טוב. אנא שאלו את הרב או את היועצת."
  It shows the date and the words "Shabbat / Yom Tov / Yom Kippur / Tisha B'Av" and nothing else: no
  alternative date, no "postpone", no "then do X". Sources for context, not shown: verify.
- Hefsek taharah date falling on Shabbat (earliest day per the user's numbers) is treated the same way:
  informational line "The earliest day from your numbers falls on Shabbat. Ask your rabbi", no fallback.

## 6. Privacy design

### 6.1 Gate

`familyPurityEnabled` (setting, default false) gates: route entry points, the Guide → Family entry card,
Settings sub-section, notification scheduling, search index (043), calendar (045), widgets (044), weekly
recap (042), journal (041), partner nudges (040), personal dates (039), and any export. **While false none of
these read or render helper data**, and nothing is scheduled. Routes under `app/family-purity/` render a
redirect to the Guide (never a blank or an error that hints at it) when the setting is false.

### 6.2 Storage (on-device only)

- **Never** in Supabase sync, `partner` state or `streakSync` payloads. Test: the payload builders take
  explicit inputs and the helper store is not importable from `src/services/**` sync code (import-graph
  test plus a payload-shape test).
- Not in `AsyncStorage`. Reason: device backups (iCloud, Google Auto Backup) copy AsyncStorage off the phone,
  which breaks "on-device only". Use `expo-secure-store` with `keychainAccessible:
  WHEN_UNLOCKED_THIS_DEVICE_ONLY` (Keychain excluded from backups and device migration on iOS; Android
  Keystore-backed values are not usable from a backup; **verify both in the SDK 57 docs**). SecureStore is
  meant for small values, so store **one key per entry** (`fp.entry.<uuid>`) plus an index key and one key
  for customs. An entry is under about 300 bytes. Cap: 60 entries (older ones offered for deletion).
  Fallback if SecureStore proves unworkable: an app-private file in the document directory excluded from
  backups; 049 records the decision in a one-line note in the task.
- No cloud, no analytics events, no crash-report breadcrumbs (Sentry not installed anyway; keep it so). Dates
  never go to `console.log`. Error messages contain no dates.
- The `familyPurityEnabled` flag itself sits in ordinary settings (it says only "married"); it is never
  synced.

### 6.3 Optional lock

- Setting `lock` (off by default, offered on first open, and again in the intro): uses
  `expo-local-authentication` (biometric with device passcode fallback), **verify SDK 57 API** (`hasHardwareAsync`,
  `isEnrolledAsync`, `authenticateAsync({ disableDeviceFallback: false })`).
- If the device has no lock at all, the helper says "Your phone has no screen lock, so anyone holding it
  could open this. Set one in your phone settings." and lets the user continue.
- The gate covers all helper screens: a wrapper layout in `app/family-purity/_layout.tsx`. The session
  unlocks for the time the app stays in the foreground and re-locks on background for more than 1 minute
  (constant, not user-tunable in v1).
- Failed authentication: show a neutral "Locked" screen with a retry button and a way back to the Guide.
  Never bypassable by deep link; the layout, not each screen, enforces it.

### 6.4 App switcher and screenshots

- Android: `expo-screen-capture` `usePreventScreenCapture` (sets FLAG_SECURE: blocks screenshots and
  hides the app-switcher preview). iOS: the same call blocks capture/recording in recent versions; **verify
  on device** since iOS cannot fully prevent screenshots.
- Both platforms: a full-screen neutral cover (plain blue with the Daily Keruv logo) rendered while
  `AppState !== 'active'` on all helper screens, so the app-switcher snapshot shows nothing. Test: the
  cover renders when AppState is `inactive`/`background`.
- Also cover the last screen if the app is killed and restored: on restore, the helper always starts at the
  lock/gate screen, never in the middle of an entry.

### 6.5 Notification text and scheduling

- One new `ReminderKind` (proposed `'private'`), never in the default reminders list and hidden from the
  ordinary Settings → Notifications list; the helper's own "Reminders" screen manages them.
- Title: **"Daily Keruv"**. Body: **"You have a private reminder."** (he: "יש לך תזכורת פרטית."). No dates,
  no words from the feature name, no counts. Same text for every helper reminder, so nothing can be
  inferred. `data` payload empty; the notification `identifier`/`tag` is an opaque hash, not a semantic id.
- Android channel `private` with lock-screen visibility `PRIVATE`/`SECRET`; iOS uses a generic
  notification (iOS may still show the body on the lock screen unless the user restricts it; the Reminders
  screen says "To hide previews on the lock screen, use your phone's notification settings" (verify)).
- Tapping the notification opens the lock gate, not any detail screen.
- Reminders offered (all user-configured, all off by default, each one row: kind, time, days-before):
  1. Earliest-day-for-hefsek reminder at a chosen clock time or "N minutes before sunset" (uses the existing
     `zman` time type). 
  2. Mikveh night reminder: "day before" and/or "that afternoon" at a chosen time.
  3. Day-before-Shabbat/Yom Tov heads-up (only fires on a date where the entry's mikveh night is in a rest
     window; delivered before candle lighting).
- All go through `planNotifications`; nothing inside rest windows or quiet hours. Turning the feature off, or
  "Delete all", cancels every `private` notification immediately (test).

### 6.6 Deletion

- "Delete all my family purity data" appears (a) at the bottom of the helper home, (b) in Settings under the
  toggle. One tap, then one confirmation ("Delete everything? This cannot be undone."). It removes all
  entry keys, the index and customs, lock settings, cancels notifications, and returns to the Guide.
- Per-entry delete (swipe or button) too. Turning the toggle **off** hides the feature and cancels
  notifications but **keeps the data** until the user deletes it (see 7).
- No "recently deleted" bin. No data export in v1.

### 6.7 Partner

Each partner decides on their own device: the setting is per device, never mirrored, and the partner cannot
see whether the other has it on. No sharing in v1. If ever added later: per-item opt-in, a single date only,
explicit preview, through the partner engine, off by default. That needs its own task and review (Q5).

## 7. The setting

- **Name / key:** `familyPurityEnabled` in `src/state/settings.ts`, default `false`.
- **Label (en):** "We are married: turn on family purity features". **(he):** "אנחנו נשואים: להפעלת כלי טהרת המשפחה".
- **Help text (en):** "A private helper for recording dates your rabbi or yoetzet gave you. It is not a
  source of halacha. It stays on this phone, and each partner chooses on their own phone."
  **(he):** "כלי פרטי לרישום תאריכים שהרב או היועצת נתנו לכם. הוא אינו מקור להלכה. הוא נשאר בטלפון הזה, וכל אחד מבני הזוג בוחר בטלפון שלו."
- **Confirmation dialog on turning on:**
  - Title en: "Turn on family purity features?" he: "להפעיל את כלי טהרת המשפחה?"
  - Body en: "This adds a private section to the Family guide where you can record dates and convert them between
    the Hebrew and civil calendars. It does not tell you what is permitted or forbidden and it does not give
    halachic rulings. For any question, ask your rabbi or yoetzet halacha. You can turn it off at any time."
    he: "הפעולה מוסיפה פינה פרטית במדריך המשפחה שבה אפשר לרשום תאריכים ולהמיר אותם בין הלוח העברי ללוח הלועזי. הכלי אינו קובע מה מותר או אסור ואינו פוסק הלכה. בכל שאלה, פנו לרב או ליועצת הלכה. אפשר לכבות אותו בכל עת."
  - Buttons en: "Turn on" / "Not now". he: "הפעלה" / "לא עכשיו".
- **Turning on:** sets the flag, shows the "how to use this responsibly" screen (8.1) on the first open, offers
  the lock. No reminders exist until the user creates them.
- **Turning off:** dialog: "This hides the private section and cancels its reminders. Your saved dates stay on
  this phone until you delete them. Delete them now?" with buttons "Just hide", "Delete and hide", "Cancel"
  (he: "רק להסתיר", "למחוק ולהסתיר", "ביטול"). While off there is no trace in the UI apart from the toggle.
- **Per device:** the flag is not part of any synced profile; each partner sets their own.
- Do not offer the toggle inside the Family guide itself: only in Settings, so the guide stays neutral.

## 8. Wording

### 8.1 Short "How to use this responsibly" screen (shown the first time, re-openable from the helper menu)

en:
> **A private helper, not a rabbi**
> This helper keeps a private record of dates you enter and shows them on the Hebrew and civil calendars.
> - It does not decide anything. It never tells you whether something is permitted, and it can't judge
>   situations, discharge, medical circumstances or timing that is unclear.
> - Enter what your rabbi or yoetzet told you. If your rabbi gave you a different date, type it in and the app will show it.
> - Customs differ between families and communities. Set the numbers to match yours in "My customs".
> - Nightfall and sunset are calculated for your saved location. If a moment is close to sunset, ask your rabbi which day counts.
> - It is stored only on this phone. You can lock it, and delete everything in one tap.
> - Notifications have neutral wording and never come on Shabbat or Yom Tov. Please don't open the app on Shabbat or Yom Tov.
> - For any doubt, ask your rabbi or yoetzet halacha. Asking is part of the mitzvah.
> [I understand] [Learn more in the Family guide]

he:
> **כלי פרטי, לא רב**
> הכלי הזה שומר בפרטיות תאריכים שהזנתם ומציג אותם בלוח העברי ובלוח הלועזי.
> - הוא אינו מחליט דבר. הוא לא אומר מה מותר, ואינו יכול לשפוט מצבים, הפרשות, נסיבות רפואיות או זמנים לא ברורים.
> - הזינו את מה שהרב או היועצת אמרו לכם. אם קיבלתם תאריך אחר, הקלידו אותו והאפליקציה תציג אותו.
> - המנהגים שונים בין משפחות וקהילות. התאימו את המספרים ב"המנהגים שלי".
> - זמן צאת הכוכבים והשקיעה מחושבים למיקום השמור. אם רגע קרוב לשקיעה, שאלו את הרב איזה יום נספר.
> - המידע נשמר רק בטלפון הזה. אפשר לנעול אותו ולמחוק הכול בלחיצה אחת.
> - התראות בנוסח ניטרלי, ואינן נשלחות בשבת וביום טוב. נא לא לפתוח את האפליקציה בשבת וביום טוב.
> - בכל ספק, שאלו את הרב או את היועצת. השאלה היא חלק מהמצווה.
> [הבנתי] [עוד במדריך המשפחה]

(Both wordings to be reviewed by a rabbi/yoetzet and a Hebrew speaker before release: a release gate, Q6.)

### 8.2 Disclaimer line (footer on every helper screen)

en: "Dates only. Not a halachic ruling. Ask your rabbi or yoetzet halacha."
he: "תאריכים בלבד. לא פסיקת הלכה. שאלו את הרב או את היועצת."

### 8.3 Screen-level strings (samples; 049 writes the rest in the same tone)

- "Day 3 since the date you entered" / "יום 3 מהתאריך שהזנתם"
- "The earliest day from your numbers (5 days): Fri 9 Oct" / "היום המוקדם ביותר לפי המספרים שלכם (5 ימים): שישי 9 באוקטובר"
- "Based on the hefsek date you entered and a count of 7: the night of Sun 18 Oct, from HH:MM (your setting: nightfall)" (time filled in from `tzeit`; never hard-coded)
- Every computed line ends with a small "Edit" and the source tag "from your numbers" or "you entered this".

## 9. Data model (for `src/state/familyPurity.ts` and `src/lib/familyPurity.ts`)

All dates are civil `YYYY-MM-DD` strings in the location's time zone; the Hebrew date is derived, never
stored. Instants are ISO strings. Pure lib takes `Loc` (from `src/lib/calendar.ts`) and `RestOpts`.

```ts
type NightBoundary =
  | { kind: 'tzeit' }
  | { kind: 'sunset' }
  | { kind: 'minutesAfterSunset'; minutes: number };      // 1..120

type FamilyPurityCustoms = {
  minNiddahDays: number;            // default 5, 3..14
  cleanDays: number;                // default 7, 1..14
  countHefsekDay: boolean;          // default false (may be dropped, Q3)
  hefsekMarginMinutes: number;      // default 0, 0..30, display only
  nightBoundary: NightBoundary;     // default { kind: 'tzeit' }
};

type DateSource = 'entered' | 'computed' | 'manual';

type Entry = {
  id: string;                       // uuid
  createdAt: string;                // ISO instant
  /** The Hebrew day the user counts as day 1, as a civil date of its daytime. */
  dayOne: { date: string; source: 'entered'; note?: never };
  /** Set only when the user entered a moment and asked us to convert it. */
  dayOneMoment?: { instant: string; classified: 'day' | 'night' | 'twilight'; userChoseNextDay?: boolean };
  hefsek?: { date: string; source: 'entered' };
  /** Overrides the computed mikveh night when the rabbi gave a different date. */
  mikveh?: { date: string; source: 'entered' | 'manual' };    // civil date whose EVENING is the mikveh night
  customsSnapshot: FamilyPurityCustoms; // customs at the time, so editing customs later never rewrites history
};

type ReminderRule = {
  id: string;
  kind: 'earliestHefsek' | 'mikvehNight' | 'dayBeforeRest';
  enabled: boolean;                 // default false
  at: { type: 'clock'; hhmm: string } | { type: 'zman'; zman: 'sunset'; offsetMinutes: number };
  daysBefore: number;               // 0 or 1
};

type FamilyPurityData = {
  version: 1;
  introSeen: boolean;
  lock: { enabled: boolean };
  customs: FamilyPurityCustoms;
  entryIds: string[];               // index; the entries live in their own SecureStore keys
  reminders: ReminderRule[];
};
```

No free-text fields, no colours, no results, no medical fields, no notes. Only dates and the customs.

### Pure functions (`src/lib/familyPurity.ts`, no React)

```ts
classifyMoment(instant: Date, loc: Loc, b: NightBoundary): { hebrewDayDate: string; kind: 'day' | 'night' | 'twilight'; sunset: Date|null; boundary: Date|null }
countDay(dayOne: string, today: string): number                 // 1-based
earliestHefsekDate(dayOne: string, c: FamilyPurityCustoms): string
mikvehNightDate(hefsek: string, c: FamilyPurityCustoms): string  // civil date whose evening it is: hefsek + cleanDays (or + cleanDays - 1 when countHefsekDay)
nightInfo(date: string, loc: Loc, b: NightBoundary, rest: RestOpts): { from: Date|null; sunset: Date|null; restKind: 'shabbat'|'yomtov'|'both'|null; special: 'yomKippur'|'tishaBav'|null }
addDays(date: string, n: number): string                          // calendar arithmetic
toHebrew(date: string, lang): string / fromHebrew(...)
plannedReminders(data, entries, from, days, loc, rest): PlannedNotification[]   // thin wrapper, uses planNotifications
```

No function returns a status or a boolean about permissibility. `nightInfo.restKind` is a calendar fact.

## 10. Screens for 049

1. **Settings → toggle** (`app/settings.tsx`): switch, confirmation dialog, "Delete family purity data" row (only when enabled or data exists).
2. **Guide → Family entry card** (only when enabled): "Private dates" (neutral title; he: "תאריכים פרטיים") →
3. **Lock gate** (`app/family-purity/_layout.tsx`): unlock, neutral "Locked" retry state.
4. **Intro: "How to use this responsibly"** (8.1), first time and from the menu.
5. **Helper home**: the current entry as a short list of lines (day count, the earliest day from your numbers, the
   mikveh night and time), a "Rest window info" line when relevant, "Add dates" button, menu (My customs,
   Reminders, History, Privacy, Delete all). Footer disclaimer.
6. **Add / edit entry**: date pickers for day one (optional "it was after dark" flow with a time picker
   and the classification message), hefsek date, optional manual mikveh date. Live preview of computed dates
   with "from your numbers" tags. Show sunset time on the hefsek date.
7. **My customs**: 5 settings from 3.1 and 3.2 with help lines.
8. **Reminders**: three rules from 6.5, all off by default, wording preview, note about lock-screen previews.
9. **History**: past entries with per-entry delete, plain list, no statistics, no charts.
10. **Privacy**: what is stored and where, the lock switch, "Delete all".

Design constraints: warm, quiet, no gamification, no animation, no haptics, no sounds, no XP, streaks or badges.
Follows dark mode and RTL. The app-switcher cover applies to screens 3 to 10.

## 11. Test cases for 049 (dates worked out from the installed hebcal; recheck values in the tests themselves)

Pure arithmetic (`mikvehNightDate`, defaults `cleanDays` 7):
1. Hefsek Thu 2028-02-24 to mikveh night Thu 2028-03-02 (crosses the Gregorian leap day).
2. Hefsek Tue 2028-02-22 to Tue 2028-02-29 (the leap day itself).
3. Hefsek Wed 2029-02-21 to Wed 2029-02-28 (non-leap year); Hefsek Sun 2029-02-25 to Sun 2029-03-04.
4. Hefsek Mon 2026-12-28 to Mon 2027-01-04 (year boundary).
5. Hefsek Wed 2026-10-28 to Wed 2026-11-04 (US DST ends 2026-11-01; must be date arithmetic, not 7x24h).
6. Hebrew leap year (5787 has Adar I and Adar II): hefsek Fri 2027-03-05 (26 Adar I) gives Fri 2027-03-12;
   assert both Hebrew dates via `toHebrew` (the evening is the night of 4 Adar II). Also Friday night: see 9.
7. `cleanDays` = 6 or 8 shifts by one; `countHefsekDay` on shifts by minus one.
8. `earliestHefsekDate`: day one Mon 2026-10-05, min 5 gives Fri 2026-10-09; min 4 gives Thu 2026-10-08; min 3 gives Wed.

Nightfall classification (`classifyMoment`; Jerusalem, 2028-02-29: sunset 17:36:31, tzeit 18:12:49):
9. 12:00 is day; 17:30 is day; 17:37 is twilight; 18:12 is twilight; 18:13 is night (Hebrew day is the next civil date);
   with `sunset` boundary 17:37 is night and there is no twilight; with `minutesAfterSunset` 72: 18:48 twilight, 18:49 night.
10. NYC 2026-10-04 (sunset 18:33:02, tzeit 19:13:29, EDT): 19:14 is night.
11. Nightfall entry pushes day one: entered Mon 2026-10-05 19:30 NYC (night) gives day one Tue 2026-10-06, and with
    min 5 the earliest hefsek day is Sat 2026-10-10 (a Shabbat: `nightInfo` reports `restKind: 'shabbat'`, and
    the UI text is the informational line only).
12. Twilight entries never set `dayOne` without the user's explicit choice (the classified twilight state forces the
    "which day?" choice; test that saving is blocked until chosen).

Shabbat / Yom Tov / special nights:
13. NYC: hefsek Fri 2027-01-08 gives mikveh night Fri 2027-01-15 evening (sunset 16:53:09, tzeit 17:37:29). `nightInfo`
    reports `restKind: 'shabbat'`; no notification planned inside 16:35 to Saturday havdalah (candle lighting 18
    minutes default).
14. Hefsek Fri 2026-09-04 gives night of Fri 2026-09-11 = eve of Rosh Hashana (1 Tishrei 5787 is Sat 2026-09-12):
    `restKind: 'both'`.
15. Hefsek Sun 2026-09-13 gives Sun 2026-09-20 evening = Yom Kippur night (10 Tishrei is Mon 2026-09-21):
    `special: 'yomKippur'`. Tisha B'Av similar (pick a date from hebcal in the test).
16. Israel vs. diaspora is irrelevant to the arithmetic. One test only that a second-day Yom Tov night in the
    diaspora reports `restKind: 'yomtov'` while the Israel loc does not, to confirm the wrapper uses `loc.israel`.
17. Reminder planning: a `mikvehNight` reminder at 18:00 on a Friday inside the candle-lighting window is dropped;
    the `dayBeforeRest` one delivered Friday 14:00 is kept; reminders during quiet hours are dropped.

Gating and privacy:
18. `familyPurityEnabled` false: routes redirect, Guide card absent, Settings shows only the toggle, planner
    returns nothing for `private` kinds even if stale reminders exist, search/calendar/journal code paths do not read the store.
19. Turning off cancels `private` notifications and keeps data; turning off with "Delete and hide" removes all keys.
20. "Delete all": every SecureStore key with the prefix `fp.` gone, notifications cancelled, lock settings reset.
21. Lock: `authenticateAsync` mocked to fail, success and unavailable; the layout blocks children until success; re-lock after 61 s in background.
22. Sync privacy: the Supabase/partner payload builders cannot import or read the store (import-graph
    test) and payloads snapshot-test to contain no helper keys.
23. Notification payload: title and body equal the neutral strings for every reminder kind, `data` is `{}`.
24. Content test: no forbidden word from 2.3 in en/he strings under the helper's key prefix.
25. Render tests: intro screen, home (with and without entry), add-entry twilight flow, customs, RTL for he, dark mode; the AppState cover renders when inactive.

## 12. Dependencies and files for 049 (not added now)

`expo-local-authentication`, `expo-secure-store`, `expo-screen-capture`, each installed via `npx expo install` at the SDK 57 version. Files: as in task 049, plus `src/state/familyPurityStorage.ts`
(SecureStore adapter) and `app/family-purity/_layout.tsx` (lock gate and cover).

## 13. Things I could not check (no web access)

- All Shulchan Aruch / Rema / Talmud chapter and seif numbers above (marked verify), especially the 4-day vs
  5-day source in Yoreh Deah 196:11, the Shabbat/Yom Tov immersion citations, and the hefsek-day count.
- SecureStore backup behaviour and size limits on SDK 57, `expo-screen-capture` iOS behaviour, and Android
  notification lock-screen visibility settings in `expo-notifications` 57.
- The Hebrew wording (needs native and rabbinic review).

## 14. Open questions for the user

- **Q1.** Confirm that v1 has **no** "N days after date X" reminders (they would become an ona calculator). Recommended: keep out.
- **Q2.** Should there be a plain "done" tick for hefsek/bedikot days? Recommended: no (no results, no ticks), only dates.
- **Q3.** Keep the advanced `countHefsekDay` option, or drop it to reduce risk? Recommended: drop unless a rabbi asks for it.
- **Q4.** Any free-text note field? Recommended: no (privacy and scope).
- **Q5.** Sharing a single date with the partner later? Recommended: separate future task, off by default.
- **Q6.** Who will review the Hebrew/English wording, sources and defaults before release (a rabbi/yoetzet the couple trusts)? Recommended: release gate for 049.
