# Orchestrator handoff (written 2026-09-27, updated 2026-09-28)

For the next orchestrator (Claude). Read this after `docs/PRODUCT.md` (the product brief, source of truth) and `AGENTS.md` (workflow). Delete or update this file once you have acted on it.

## Where things stand
- Branch: **`claude/sleepy-maxwell-yxx1lo`** (the cloud session's branch; development continues here). `claude/eager-volta-9vva92` (the local Sefaria work) was fast-forwarded into it on 2026-09-28, so the two are the same up to `8b99592`. **Not merged to `main`**, which is still the initial agent-structure commit. The user tests from this branch with Expo Go (`npm install && npx expo start`).
- Stack: Expo SDK 57, expo-router, TypeScript strict, zustand + AsyncStorage, i18next, @hebcal/core, react-native-svg, expo-file-system. `scripts/check.sh` passes (757 tests).
- Mode: `.work/mode` = `claude-all` (dev = Claude `dev` agent, reviewer = headless Claude via `scripts/review.sh NNN`). Codex is not installed in the cloud container.

### Tasks (`scripts/task.sh list`) — updated 2026-09-28
- **All 34 planned tasks (001–034) are done and merged.** `scripts/check.sh` passes (757 tests).
- **Nothing is in progress (2026-09-28): tasks 035–049 are all done and merged except 044 (widget, parked by the user).** Original note: new tasks **035–049** (046 family guide, 047 home checklist, 048 family-purity spec, 049 family-purity helper behind a 'married' setting, off by default) (status: todo) were written 2026-09-28: holidays guide/card/reminders, Omer, calendar (045), personal dates, partner nudges, journal, weekly recap, search, widget research. Suggested order: 035 → 036/037 (parallel, different files except i18n), then 038, 042, 039, 041, 043, 040, 044. Also: Midrash Rabbah, Tanchuma and Orot were removed from the book list (2026-09-28); tab order is Home, Siddur, Guide, Kavanah, Learn.
- **Next steps (suggested; confirm with the user):**
  1. Run the **Double-check batch** below: independent reviews plus Sefaria/Wikisource verification, e.g. with a local agent that can reach them.
  2. Test on a device with a **development build** (`npx expo run:ios` / `run:android` or EAS). Notifications, the compass heading, haptics and fonts don't work fully in Expo Go.
  3. **Supabase setup** (user): create a project, enable anonymous sign-in, run `supabase/migrations/0001_joint_streak.sql` and `0002_leave_couple.sql`, and put the URL and anon key in a local `.env` (see `.env.example`).
  4. Ideas not yet written as tasks: more Kavanah paths; a mitzvot browse screen; Tanakh / Mishnah / Pirkei Avot reading; partner nudges; a Nusach Sefard option; a dark-mode splash screen.
- **Merging method:** each dev works in `isolation: "worktree"`; on finish the orchestrator commits in the worktree and cherry-picks (or `git merge --squash` if the dev merged the branch in). i18n JSON conflicts are resolved by a union of keys. If the conflicts are in code, ask the dev (via SendMessage) to `git merge claude/sleepy-maxwell-yxx1lo` in its worktree and resolve them.
- **Not yet written as tasks:** more Kavanah paths; mitzvot browse screen (the list exists only as the daily pick); Tanakh / Mishnah / Pirkei Avot reading; partner nudges; Nusach Sefard option.

## Blockers / what the user must know
1. **Review policy (user decision, 2026-09-28): develop here, batch the double-checks.** The auto-mode classifier blocks `scripts/review.sh` (headless `claude -p`) in the cloud session, and editing `review.sh` is blocked too. Do not route around that. Instead the orchestrator reviews each diff inline against the task's criteria (plus `scripts/check.sh`), merges, and adds the task to **"Double-check batch"** below. The user runs the batch later (independent `scripts/review.sh` runs and Sefaria checks, e.g. with a local agent).
2. **Reviewer verdict glitch** (for when the batch runs `review.sh`): it runs `claude -p` with `--permission-mode plan`. The reviewer sometimes prints `**VERDICT: APPROVE**` in bold, so the `^VERDICT:` grep fails and the script appends "REVISE (no verdict)". Re-run, or ask the user about requiring a plain-text last line.
3. **Sefaria:** the cloud container still gets proxy 403s (checked 2026-09-28), but the user's local machine reaches it fine. Anything that needs the live API goes into the double-check batch.
4. **User decisions (2026-09-28), now recorded in `docs/PRODUCT.md`:**
   - **Missing English is fine.** Show Hebrew only wherever there's no free English, for both the siddur and the books. Don't raise it again.
   - **Kabbalistic vocalisations of the Name** become a text-style menu option. Off (the default) normalises to the standard spelling; on shows the source forms as they are.
   - **No transliteration** anywhere in the app.
   - **Tanya is dropped** from the book list.
   - **Mishnah Berurah source:** Sefaria "On Your Way" (PD) covers simanim 187–697; Hebrew Wikisource (CC-BY-SA 4.0, all 697 simanim) covers 1–186. Details are in `docs/PRODUCT.md`. Wikisource needs its own fetch, via the MediaWiki API `action=parse` on page `משנה ברורה על אורח חיים <siman in Hebrew letters>`; se'if katan markers look like `(א)`.
   - **Required anyway:** Metsudah (Ashkenaz) is CC-BY, so add an attribution/credits line in the app (e.g. in Settings → About).

## Sefaria research: DONE (commit `4f05064`, 2026-09-28)
The full report is in **`.work/research/sefaria.md`**. Raw samples are in `.work/research/sefaria-sample-{ashkenaz,edot}.json`.
- **Bundled content verified.** All 91 `source` fields were checked, and 5 facts were fixed in `kashrutFacts.json` / `shabbatFacts.json` (see report §A). Nothing further to do.
- **019 corrections (§A5) are applied** in commit `19f791a`: ref 60:5 → 60:4, the extended 63:4 paraphrase, a new SA OC 61:5 block, ידו → ידיו, and Sanhedrin 106b wording.
- **Next task to write:** "siddur text structure (Sefaria refs per nusach)". Report §C has refs you can paste for every section the brief needs, for both nusachim, plus where the calendar inserts sit.
  - Ashkenaz uses fine nodes: each blessing is its own node, and the inserts are segments inside those nodes.
  - Edot HaMizrach uses coarse nodes: the whole Amidah is one node of 108 segments. Find its inserts by their `<small>` headings, not by fixed indices.
  - Traps: `Siddur Ashkenaz, Berachot, Asher Yatzar Etchem Badin` is the **cemetery** blessing. Node names are inconsistent (`Amida` vs `Amidah`).
  - Always request versions explicitly; the defaults are sometimes unlicensed:
    - Ashkenaz: `version=hebrew|The Metsudah siddur, 1981` and `version=english|Translation based on the Metsudah linear siddur, by Avrohom Davis, 1981`
    - Edot: `version=hebrew| Shaliehsaboo Edition` (note the leading space) and `version=english|Sefaria Community Translation`
- **Markup cleanup** (report "Markup notes", relevant to the 016 follow-up):
  - Metsudah English footnotes contain nested `<i>`, so use a parser, not a regex.
  - Edot English has literal `&amp;`.
  - Both use `<small>` for instructions; some whole segments are halachic notes.
  - Segments are paragraphs, not phrase lines.
  - Hebrew and English segment counts don't always line up.

## Gotchas learned (keep doing these)
- **Worktree agents start from stale `main` (d66862c).** Tell each worktree dev agent to FIRST run `git reset --hard claude/sleepy-maxwell-yxx1lo`, confirm `package.json` exists, and only THEN run `npm ci`. Otherwise `npm ci` walks up into the main checkout and wipes its `node_modules`.
- The user asked for parallel agents. Run independent tasks at the same time, each in its own worktree (`isolation: "worktree"`), and avoid parallel tasks that edit the same files (`app/(tabs)/index.tsx`, `src/i18n/*.json`, `app/settings.tsx`). Merge by committing in the worktree, then `git cherry-pick` onto the branch. Resolve `package.json`/lockfile conflicts by taking ours, re-adding the deps, then `npm install`. Remove worktrees and branches after merging.
- `.claude/` is excluded in tsconfig, eslint and jest so that worktrees don't break `check.sh`.
- `npx expo install` fails (Expo API blocked). Install the SDK-57-matching version with `npm install pkg@~57.x`, or try `EXPO_OFFLINE=1 npx expo install`.
- `@hebcal/core` is ESM-only. The jest `transformIgnorePatterns` and `moduleNameMapper` in `package.json` handle it.
- Tests that aren't routes go in `src/__tests__/`, because anything under `app/` becomes a route.

## Known follow-ups noted by devs (not bugs yet)
- 082–083 (action markers, 2026-09-30):
  - 139 sourced marks are in `src/content/siddur/actionMarks.json`. Sources are listed as `- NOTE: verify` in the task files, with the research in `.work/research/siddur-actions.md`.
  - Not researched yet: Me'ein Shalosh, mayim acharonim, the Torah reading, Birkat Kohanim, lulav (Sukkot).
  - The inline triangle's touch target is small (no hitSlop on nested Text).
- 077–081 (siddur port, 2026-09-30):
  - The new Basic-mode cue sources in `amidahNotes.json` (SA OC 61:5, 61:13, 131:1 + Rema) were cited from memory; verify them.
  - Edot Arvit shows the source's "בלחש:" label next to the Baruch Shem cue.
  - The `en` layout doesn't split Ya'aleh V'Yavo into occasion lines.
  - Ashkenaz Me'ein Shalosh occasion lines aren't split.
  - Not device-tested: the Aa sheet inset, Basic mode, occasion highlighting.
  - Network scripts, run by hand: `scripts/check-siddur-refs.mjs`, `scripts/scan-siddur-small.mjs --compare`.
  - The superseded branch `siddur-minimal-english-instructions` (632c4be) is kept for reference; its task numbers 055–060 clash with main's.
- The streak store passes an empty `restDays` set, so Shabbat currently counts as a missed day. Task 010 must pass the real rest days.
- `getHebrewDate` uses the civil day and doesn't roll over at sunset.
- `src/lib/shabbat.ts` `anchor()` is only valid for UTC−11..+11, so New Zealand and Tonga could be off by a day.
- Saved settings load after launch, so the default theme and language can flash first. Consider keeping the splash screen up until `useSettings.persist.hasHydrated()`.
- `src/__tests__/settings-screen.test.tsx` flakes. It failed again once in a full run on 2026-09-28 and passed on re-run and in isolation, so it's probably a timeout under load. Consider raising its timeout.
- 016:
  - the 25 MB cache cap isn't a user setting yet
  - there's no shared `isRestNow()` helper, so callers pass their own
  - Sefaria footnotes and HTML entities aren't cleaned
- 017: the `state.done` map in `progress.ts` grows forever and needs pruning.
- 019: `SiddurSectionId` is a minimal union in `src/lib/kavanah.ts`. Move or widen it when the siddur structure lands.
- 015:
  - Shushan Purim in walled cities is not handled
  - Yom HaAtzmaut and Yom Yerushalayim tachanun/hallel are not handled
  - it exports `dayIn` from `calendar.ts`

## Double-check results (local agent with Sefaria access, 2026-09-28): START HERE
Full reports are in `.work/double-check/NNN.md`. **Fix the REVISE items first**, as new tasks.
- **023 REVISE (blocking; the siddur is broken without this):**
  - `Ingathering of Exiles` → `Gathering the Exiles` (404 in all 3 Amidot).
  - 6 parent-node refs return 400 from the v3 API; list their leaf refs instead.
  - Ashkenaz Mincha and Maariv segment rules reuse Shacharit's numbers, so core text is hidden on ordinary days (the opening Avot blessing at Mincha; the end of Modim and "האל הקדוש" at Maariv).
  - Edot rules have false positives (`ברכנו` hits Birkat Kohanim; `עננו` hits Avinu Malkeinu).
- **022/025/032 root cause: `stripHtml` in `src/services/sefaria.ts` drops `<small>`/`<big>`/footnote markup before storing.**
  - The Edot insert rules miss their headings, so Ya'aleh V'Yavo shows every day.
  - Instructions aren't styled, footnotes appear inline, and Rema glosses can't be told apart.
  - Store the raw HTML and parse at display time.
- **032 REVISE:**
  - Most book version titles are wrong, so Rabbah, Tanchuma and Orot show no text; `032.md` has a table of the real titles.
  - Orot node names are wrong.
  - Shekalim isn't in the Bavli (404).
  - The Rema is also marked by `<small>(…)</small>`, not only הגה.
- **025 REVISE:** depends on 023. Pin `DAAT_HE = 'Daat Siddur Ashkenaz'`.
- **021 APPROVE** after fixing the YD 39 se'if (39:10 / Rema 39:13).
- **019, 028, 033 APPROVE.** 033 needs one tweak: cite Arakhin 15b–16a.
- **026 APPROVE**, but there's a **licence decision for the user:** `@hebcal/core` and `@hebcal/hdate` are GPL-2.0 (`@hebcal/noaa` LGPL-2.1). A closed-source App Store app can't normally bundle GPL code; either open-source the app under the GPL or replace hebcal.
- **018:** logo redrawn to the user's reference; waiting on the user's approval. App name stays "Daily Keruv" in English in both languages.
- Not yet double-checked (no Sefaria dependency; need `scripts/review.sh` or a device): 010, 011, 012, 014, 015, 017, 020, 024, 027, 029, 030, 031, 034.

## Double-check batch (run when convenient; the user decides when)
Each item was merged after inline review only. For each one, run `scripts/review.sh NNN` against the commit's diff (e.g. `git show <sha>`), or have a local agent review it.
- 015 siddur calendar flags (`54e002c`): check the tachanun-free days and the Sephardi/Ashkenazi Hallel and Tal differences against a luach.
- 017 XP/levels/badges (`fbf9637`).
- 019 Kavanah foundations (`19f791a`): re-check the new OC 61:5 paraphrase wording against Sefaria.
- 011 Notification planner (pure) with Shabbat/Yom Tov silence (`f1af31b`)
- 010 Apply the Shabbat/Yom Tov rule on app open + day rollover (`55ebafd`): try on a device across a real Shabbat (RestScreen, counter +1 after havdalah)
- 014 Jerusalem compass screen (`f9f7e99`): try on a device: true heading, haptic, calibration hint
- 020 Kavanah section UI + lesson player (`9a9911d`): try the lesson flow on a device, incl. Hebrew RTL
- 022 Siddur text markup parser + display transforms (pure lib) (`77bc0ca`): spot-check parse output on a few more live Sefaria segments of both nusachim
- 023 Siddur structure data for both nusachim + service resolver (pure) (`c7e5b1b`): NEEDS SEFARIA: verify every guessed ref and Edot heading match string listed as NOTE in .work/tasks/023-siddur-structure.md (fetch each ref, confirm node names/segment numbers)
- 021 Shabbat and Kashrut section screens (`d0e914b`): NEEDS SEFARIA: verify the guide sources listed as NOTE in .work/tasks/021-shabbat-kashrut-sections.md (incl. the unsourced Sephardi bracha-before-lighting item)
- 024 Fix flaky settings-screen test (`bc727bd`)
- 018 Cartoon Third Temple logo + app icon (`6077921`): Logo **redrawn 2026-09-28** to the user's reference: a columned Temple porch, side wings, steps and courtyard walls, on white. The art lives in `src/components/logoArt.json`, shared by `Logo.tsx` and `scripts/make-icons.mjs`; rerun `node scripts/make-icons.mjs --preview` after editing. USER: approve the new look (`.work/preview/logo.png`). App name: the user chose to keep **"Daily Keruv" in English in both languages** (2026-09-28; `he.json` `app.name` changed)
- 012 Schedule notifications on device + notification settings UI (`b7f8f5d`): needs a development build to test real notifications on a device
- 026 Text-style settings, fonts on demand, and About/credits (`4ef89b9`): check Metsudah CC-BY version on Sefaria for the credit line
- 030 Joint streak sync engine + Supabase schema (no UI) (`7aedf68`): USER: create a Supabase project, enable anonymous sign-in, run supabase/migrations/0001_joint_streak.sql, put URL + anon key in a local .env; review RLS policies
- 025 Siddur download + pinning service (`b7d6862`): NEEDS SEFARIA: replace the empty Daat he version title for the 4 Ashkenaz sections; do one real end-to-end download of each nusach
- 034 Home XP/level + badges screen + daily actions XP (`83e77f9`)
- 033 Parsha of the week: recap + explanation (`971a862`): verify the NOTE items in .work/tasks/033-parsha-recap.md (refs, attributed ideas); native Hebrew read-through of recaps
- Kashrut guide expansion (2026-09-28, 7 new topics: blood/liver/eggs, milk-bread-wine, ingredients, appliances, mix-ups, kashrut in Israel, challah): NEEDS SEFARIA + native Hebrew read: verify the cited refs (YD 66:3, 73:1, 112, 115:1-2, 123, 322-324, 92-98) and the challah quantities/eggs/chalav Yisrael wording; check the Hebrew.
- 027 Siddur: service list + reader (`82cc500`): try on a device with a real download of both nusachim; check layouts, RTL, inserts on a Rosh Chodesh
- 032 Bite-sized book reader (Learn tab) (`fcf93cd`): NEEDS SEFARIA/WIKISOURCE: verify the version titles, Orot refs, Tanchuma node names and MB Wikisource page titles listed as NOTE in .work/tasks/032-book-reader.md; check the Tanakh versions used by parsha Read it (Miqra al pi ha-Masorah CC-BY-SA, JPS 1917 PD)
- 029 First-run onboarding (`249d156`): try the first-run flow on a device (both languages); check the gate redirect to Home
- 028 Siddur: inline kavanah notes + compass at the Amidah (`ef8a4e2`): NEEDS SEFARIA: verify kavanah-note sources listed as NOTE in .work/tasks/028-siddur-kavanah-compass.md
- 031 Partner pairing UI + sync triggers (`4c54e86`): USER: also run supabase/migrations/0002_leave_couple.sql; test pairing end-to-end on two phones (needs a development build + .env)
- 038 Omer counting (2026-09-28, inline review only): NEEDS native/print check: nikud of the blessing, HaRachaman and count words; בָּעֹמֶר vs לָעֹמֶר by tradition; missed-night guidance (SA OC 489:8, "practice differs"); semi-mourning periods for both traditions. Try the nightly reminder on a device.
- 035 Holidays guide (2026-09-28, inline review only): NEEDS SEFARIA + Hebrew read: verify the seif-level sources and the other items listed as NOTE in .work/tasks/035-holidays-guide.md; proofread the agent-drafted Hebrew; read the Tisha B'Av, Rosh Chodesh and Chol HaMoed entries (not reviewed inline).
- 036 Home holiday card + prep checklist (`2b2230b`): try on a device near a holiday; check the "Worth getting soon" wording.
- 037 Holiday/fast/Chanukah reminders + erev Yom Tov warning (2026-09-28): device test needed. Defaults chosen by the dev (fast-day, Chanukah, prep times) and Yom Kippur start using candle lighting need a look. The scheduler plans only 7 days ahead (`PLAN_DAYS`), so a long-lead prep reminder (e.g. 28 days) is scheduled only when the app is opened in the week before it fires; fine for daily users, consider a longer horizon for `holidayPrep` if needed.
- 046 Family guide (2026-09-28, inline review only): NEEDS a rabbi/Sefaria read before release: all sources in familyGuide.json were written from memory (ten `verify:` notes in .work/tasks/046-family-life-guide.md); the family-purity, marriage and interfaith/conversion topics especially; the Sephardi blessing-of-children item is deliberately generic; proofread the Hebrew. Family facts are not in the Home daily-fact rotation (user hasn't decided).
- 045 Jewish calendar (2026-09-28, inline review only): check on a device: month grid in Hebrew/RTL, fast start/end times against a luach, Israel vs diaspora Yom Tov days, sunset rollover of the "today" marker. Follow-ups: the Home header Hebrew date still doesn't roll over at sunset; the `personal` event hook waits for task 039.
- 041 Journal (2026-09-28, inline review only): device check of the prompt after "I read it" and after a Kavanah lesson, Hebrew input; follow-up: journal rows show "Mitzvah"/"Kavanah lesson" not the title.
- 048 Family purity spec (`.work/research/family-purity.md`): all citations from memory, marked "verify" (esp. YD 196:11 day count, Shabbat/Yom Tov immersion). Rabbi/yoetzet review is a release gate for 049.
- 044 Widget: user chose **not now** (2026-09-28). Research in `.work/research/widgets.md` (recommends `expo-widgets`, iOS first, needs a dev build + Apple App Group); the pure `src/lib/widgetSnapshot.ts` is merged and unused.
- Flaky tests: `check.sh` intermittently fails under load in `siddur-screens` / `siddur-kavanah` (and earlier `settings-screen`); each passes alone 20/20. Likely timeouts; consider raising the jest timeout or limiting workers.
- 040 Partner nudges (2026-09-28): USER: run supabase/migrations/0003_nudges.sql (after 0001/0002) and test on two phones; review the RLS policies (select own couple; insert only as self into own couple with day within ±1 of the server date; append-only; one nudge per sender per day). The Shabbat window can't be enforced server-side (location stays on device), the clients gate it. Check the Hebrew of the three presets and the StreakCard layout on a device.
- 043 Search (2026-09-28): also added app/mitzvah/[id].tsx (mitzvah detail screen) and an optional `?id=` on app/parsha.tsx for results. Check Hebrew queries with nikud on a device.
- 042 Weekly recap (2026-09-28): the pre-Shabbat reminder default is now 3h before candle lighting and links to /recap; existing users keep their stored offset (no migration). Tap-to-open needs a device check; read the recap wording (en/he).
- 039 Personal dates (2026-09-28): Adar/Cheshvan/Kislev rules follow Calendrical Calculations via hebcal with the Rema (YD 402:12) Adar II override, stated in src/lib/personalDates.ts; verify the Adar II ruling vs Sephardi practice, the 29-Cheshvan wording, info-card citations, candle timing. Hebrew strings need a native read. Notification text says "someone dear" by default (setting on the dates screen). Home date line has no render test.
- 049 Family purity helper (2026-09-28): **User decision (2026-09-28): skip the rabbi/yoetzet review gate.** Citations in the spec (`.work/research/family-purity.md`) remain unverified and the app's own "ask your rabbi" lines stay. Off by default behind Settings → "We are married"; data in SecureStore only; new deps `expo-secure-store`, `expo-local-authentication`, `expo-screen-capture` (+ app.json plugins; run `npm install`). Check on a device: SecureStore not restored from backup, Face ID lock, screen-capture/app-switcher hiding, lock-screen notification text. Gaps: the Hebrew-to-civil converter has no UI yet; the Settings delete row only shows while the switch is on. Verify notes are in `.work/tasks/049-family-purity-helper.md`.
- 047 Home checklist (2026-09-28): mezuzah check frequency is left to a rabbi (no number stated); confirm the cloves-for-havdalah and tzedakah-before-candle-lighting customs; Hebrew "why" lines need a native read.

## State after the 2026-09-28 build-out (035–049)
- Done: Holidays guide, Home holiday card + prep checklist, holiday/fast/Chanukah reminders, Omer, Jewish calendar, personal dates, partner nudges, journal, weekly recap, search, Family guide, Home checklist, family purity spec + helper (off by default). Parked: widget (044).
- Ideas not yet tasks: Family facts in the Home daily-fact rotation (user hasn't decided); a Hebrew-to-civil converter screen for the family purity helper; journal rows showing the mitzvah/lesson title; a longer scheduler horizon for long-lead prep reminders; (done: 054 fixed the load-flaky tests).
- Next for the user: `npm install` (new deps), a development build for device tests, and a local `.env` with the Supabase URL and anon key. (`npm install` and Supabase migration 0003 were done on 2026-09-28: migrations joint_streak, leave_couple and nudges are applied to project zieogkmbsbueyjlccfwp; the nudges RLS policies were checked in the database.)
- 050 Family facts in the Home rotation (2026-09-28): Shabbat, Kashrut and Family now take turns (each section advances once per turn). Six new facts (`pursue-peace`, `shabbat-two-loaves`, `shabbat-kiddush-wine`, `chanukah-household`, `sukkah-dwelling`, `names-avraham-sarah`) need Hebrew and citation spot-checks; the `blessing-sephardi` source cites only shared verses (the "wording differs by community" claim is unsourced).
- 051 Purity date converter, 052 journal titles, 053 long-lead reminder horizon (31 days, capped fairly): done, device-check the converter's after-dark wording and the notification counts.
- 054 Flaky tests: cause was CPU oversubscription (jest ran ~15 workers on 16 cores while other jobs loaded the machine), not test bugs. Fixed in the jest config: `testTimeout` 30000 and `maxWorkers` 50%. `check.sh` then passed 5 of 5 under load.
- Parsha card summaries (2026-09-28): the Home parsha card now shows the recap (ordinary weeks) or a summary of the holiday's Torah reading. Holiday summaries are bundled in `src/content/holidayReadings.json` (9 passages, en + he, keyed by the first ref; falls back to the holiday blurb). NEEDS a check: the summaries were written from the text, not fetched (Rosh Hashana 11a and Shulchan Aruch OC 490/663 cited for the reason and the Shabbat Chol HaMoed reading); native Hebrew read.

## Siddur improvements (2026-09-29, tasks 055–064): done and merged to `main`
Dev: Claude `dev` agents (055–058, 062, 064) and Codex via `scripts/dev.sh` (059, 060, 061, 063). Every task was reviewed by Claude through `scripts/review.sh` (claude-all) and approved before it was merged. `review.sh` works from the local machine.
- **Validation:** `SIDDUR_LIVE=1 npx jest src/__tests__/siddurLive.test.ts` fetches every siddur ref from Sefaria and checks 9 things: fetch, versions, licences, order, rule headings, Edot rule matches, the 19 Amidah endings, markup, and English alignment. The report is in `.work/research/siddur-validation.md`, and the final run passes 6/6. Re-run it after any siddur content change.
- **Double-check batch (new):**
  - 057: bowing note sources and Hebrew wording (NOTE lines in the task file).
  - 058: the Edot refuah insert wording, checked against a printed Edot siddur.
  - 064: whether to skip Viyehi Noam on Motza'ei Shabbat of Chol HaMoed.
  - Device check: the refuah names screen with Hebrew input, the English-instructions layout, and the bowing notes in RTL.
- **Open:**
  - Veyiten Lekha: added (Ashkenaz Maariv, every Motza'ei Shabbat) from Siddur Veshinantam, Hebrew only, licence unknown. This was the user's decision (2026-09-29); it is credited in About and is a documented licence exception in the live suite.
  - Edot Psalm 85 (the day after Yom Kippur) is hidden and needs an 11 Tishrei flag to show.
  - Check 5 warns on the Edot Mincha Vidui heading. This is harmless.

## Tanakh study, highlights and notes (2026-09-29, tasks 065–069): done and merged to `main`
All devs were Claude `dev` agents; the user stopped Codex mid-way. 067's Codex draft was finished by a Claude dev. Every task was reviewed by Claude (`scripts/review.sh`) and approved.
- **065 Tanakh study:** Learn → Tanakh → Torah / Nevi'im / Ketuvim → book → chapter. Chapter counts are verified by `node scripts/verify-tanakh.mjs`. **066:** Tanakh is also a daily bite-sized book (929 chapters); finished chapters mark the study view.
- **067/068 Highlights and notes:** long-press a word, tap the end word, choose gold/blue/green and add a note. Works in every Learn book and in Tanakh. There's a "My notes" list in Learn. Data is on-device (`daily-keruv/highlights`).
- **069 Sharing:** a per-note "Share with partner" switch. Migration `0004_shared_notes.sql` was **applied on 2026-09-29** at the user's request: RLS on, 4 policies, anon revoked, touch trigger (verified).
- **Follow-ups:**
  - Opening a note goes to its chunk or chapter but doesn't scroll to the verse.
  - The partner is labelled "your partner" because no name is stored.
- **Device checks:**
  - Long-press selection feel on iOS/Android, especially Psalms 119 performance.
  - Highlight colours in dark mode.
  - Sharing end to end on two phones.

## Names, friends, quick text settings (2026-09-29, tasks 070–076): done and merged to `main`
Devs: Claude `dev` agents; Sonnet from 072 on, at the user's request. Every task was reviewed by Claude and approved. 073 needed 4 review rounds; the user approved going past 3.
- 070: opening a note scrolls to its verse and glows the highlight.
- 071: display names (Settings → Your name).
- 072: friends by invite code.
- 073: share a note with partner / all friends / chosen friends.
- 074: friend nudges.
- 075: friends' streak and level (Settings switch, on by default).
- 076: per-reader text layout (siddur / Tanakh / books), an "Aa" quick menu in every reader, and the settings cog on every header.
- **Supabase:** migrations 0005–0009 are **applied** (2026-09-29, user-authorised per migration after approval). Each was verified: RLS on, policies present, anon revoked.
  - 0007 first failed on the live DB: a function parameter named `note` resolved to the `shared_notes.note` column. It was fixed by renaming the parameter and reapplied. The rolled-back attempt left nothing behind.
  - Lesson: service tests mock Supabase, so SQL errors only show when a migration is applied. Consider a local `supabase db reset` dry run before applying.
- **Follow-ups:**
  - Received friend nudges show only on the Friends screen (not Home), and Refresh doesn't re-pull them.
  - The `family-purity` inner stack's header cog is unchecked.
- **Device checks:** two phones plus a third friend account. Test pairing, then friends, sharing notes to each audience, nudges, progress, unfriending and unpairing.
