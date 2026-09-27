# Orchestrator handoff (written 2026-09-27, updated 2026-09-28)

For the next orchestrator (Claude). Read this after `docs/PRODUCT.md` (the product brief, source of truth) and `AGENTS.md` (workflow). Delete or update this file once you have acted on it.

## Where things stand
- Branch: **`claude/eager-volta-9vva92`** (use this one). It is `claude/sleepy-maxwell-yxx1lo` plus the Sefaria brief and the Sefaria research commit (`4f05064`). **Not merged to `main`**, which is still the initial agent-structure commit. The user tests from this branch with Expo Go (`npm install && npx expo start`).
- Stack: Expo SDK 57, expo-router, TypeScript strict, zustand + AsyncStorage, i18next, @hebcal/core, react-native-svg, expo-file-system. `scripts/check.sh` passes (247 tests).
- Mode: `.work/mode` = `claude-all` (dev = Claude `dev` agent, reviewer = headless Claude via `scripts/review.sh NNN`). Codex is not installed in the cloud container.

### Tasks (`scripts/task.sh list`)
- **Done and merged:** 001 scaffold, 002 theme, 003 i18n, 004 settings, 005 zmanim/calendar, 006 Shabbat/Yom Tov windows, 007 streak engine, 008 content and daily picks, 009 home screen, 013 Jerusalem bearing, 016 offline text store.
- **Finished by dev, NOT yet reviewed:** 015 siddur calendar flags, 017 XP/levels/badges, 019 Kavanah curriculum. Their diffs are saved as `.work/pending/NNN.patch` (all apply cleanly to the current branch). To resume, for each one:
  1. `git apply .work/pending/NNN.patch`
  2. `scripts/review.sh NNN`
  3. On approve: `scripts/task.sh done NNN`, commit, and delete the patch.

  Dev reports said `check.sh` passed for each.
- **Todo, already specified:** 010 Shabbat rule on app open, 011 notification planner, 012 notifications UI and wiring, 014 compass screen, 018 Third Temple logo, 020 Kavanah UI, 021 Shabbat/Kashrut sections. Dependencies are in each file's `Blocked by:` line.
- **Not yet written as tasks** (all in the brief):
  - siddur text structure (Sefaria refs per nusach)
  - siddur reader UI, with text styles, fonts and the Koren-style layout
  - pinning the siddur download
  - compass button in the Amidah
  - bite-sized book reader (Talmud, Midrash, Orot, Shulchan Aruch, Mishnah Berurah; **no Tanya**)
  - parsha recap and explanation
  - Supabase pairing and joint-streak sync (either partner's Shabbat open breaks it)
  - partner features
  - onboarding that explains the Shabbat rule
  - cache-size setting
  - more Kavanah paths

## Blockers / what the user must know
1. **Review script blocked.** In this session the auto-mode safety classifier started denying `scripts/review.sh` (it launches headless `claude -p`), and editing `review.sh` was denied as self-modification. Ask the user to allow it, e.g. a permission rule `Bash(scripts/review.sh:*)`, or to choose another review approach. Do not route around the denial.
2. **Reviewer verdict glitch.** `review.sh` runs `claude -p` with `--permission-mode plan`. The reviewer sometimes talks about ExitPlanMode and prints `**VERDICT: APPROVE**` in bold, so the `^VERDICT:` grep fails and the script appends "REVISE (no verdict)". Re-running usually fixes it. Suggest to the user (don't do it silently) changing the prompt to require a plain-text last line.
3. **Sefaria:** a cloud container got proxy 403 errors from it, but the user's local machine reaches it fine. The Sefaria task (`.work/SEFARIA-TASK.md`) was **done locally on 2026-09-28**; see below. Before a cloud session relies on the live API, check with `curl -sS -o /dev/null -w "%{http_code}" https://www.sefaria.org/api/v3/texts/Berakhot.31a`.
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
- **Pending 019 needs corrections before or while it's reviewed** (report §A5). They're not applied yet, because the patch lives in `.work/pending/019.patch`:
  - `foundations-shema-halacha`: ref OC 60:5 → **60:4**. Also extend the OC 63:4 paraphrase with "must say it again; even those who hold mitzvot need no intention agree".
  - `foundations-shema-eyes`: add a source block for **SA OC 61:5**, and change Hebrew ידו → **ידיו** (hands).
  - `foundations-what-heart`: Sanhedrin 106b reads **"הקדוש ברוך הוא ליבא בעי"**, not "רחמנא ליבא בעי".
  - Apply the patch, make these edits, then run `scripts/review.sh 019`.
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
