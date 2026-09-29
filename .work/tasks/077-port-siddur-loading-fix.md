# Port: blank sections / Half Kaddish loading fix
Status: done

## Goal
Port the reviewed fix from branch `siddur-minimal-english-instructions` (commit 632c4be, its task file `.work/tasks/057-half-kaddish-loading.md`
on that branch: `git show 632c4be:.work/tasks/057-half-kaddish-loading.md`) onto this branch (from main).
User: "the half kaddish section is not loading". Root cause: Sefaria answers 200 with no text for a version it
cannot serve; the app cached the empty text for good.

## Acceptance criteria
- Bring over: `fetchText` throws on `error`/no text (src/services/sefaria.ts), `TextStore.remove`,
  `downloadSiddur` drops refs stored without Hebrew, `repairSiddur` + `SIDDUR_CONTENT_VERSION` (src/state/siddur.ts),
  `loadSection` shows no-Hebrew sections as pending (useSectionTexts), `scripts/check-siddur-refs.mjs`, and their tests.
- Adapt to main's current code (main added sections such as Veyiten Lekha and more services since; the ref
  check script must cover them). If main's `SIDDUR_CONTENT_VERSION`-like mechanism already exists, reuse it.
- Run `scripts/check-siddur-refs.mjs` (network) for both nusachs and record the result here.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/services/{sefaria,textStore,siddurDownload}.ts, src/state/siddur.ts, src/components/siddur/useSectionTexts.ts,
  scripts/check-siddur-refs.mjs, tests

- NOTE: check-siddur-refs.mjs (2026-09-29, both nusachs, incl. per-leaf refVersions): 245/245 refs OK
