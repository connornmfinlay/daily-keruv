# Verify the remaining siddur and book refs against Sefaria / Wikisource
Status: done

## Goal
Clear the rest of the "NEEDS SEFARIA" items in .work/HANDOFF.md → "Double-check batch" (this machine reaches
Sefaria and Wikisource; tools: scripts/check-siddur-refs.mjs, scripts/sefaria-text.mjs, sefaria-grep.mjs,
dump-siddur-text.mjs):
- 023: every siddur ref and Edot heading match string (src/content/siddur/ashkenaz.ts, edot.ts) resolves and
  returns non-empty text in the requested versions. Run `scripts/check-siddur-refs.mjs` first.
- 025: the empty Daat Hebrew version title for 4 Ashkenaz sections (see the 025 task NOTEs): find the right
  version title or confirm the default is correct and licensed.
- 032 and the Tanakh book: version titles, node names and refs in src/content/books.ts and
  src/content/tanakh.ts (and src/lib book-fetch code) exist and have the licence the About screen claims;
  Mishnah Berurah Wikisource page titles for a sample of simanim (1, 25, 100, 186) resolve via the MediaWiki
  API `action=parse`. Orot/Tanchuma were removed: just confirm nothing still references them.
- 038 Omer: check the sourced parts only: SA OC 489:8 (missed night), the בעומר / לעומר difference by
  tradition (which the app shows for which), against Sefaria's siddur text.

## Acceptance criteria
- Fix wrong refs/version titles/node names in place; don't restructure code.
- Write .work/research/siddur-book-verification.md: per item verified / corrected (old → new) / open.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/content/siddur/{ashkenaz,edot}.ts, src/content/books.ts, src/content/tanakh.ts, src/content/omer.json,
  app/about.tsx or i18n credits only if a licence claim is wrong

## Out of scope
- Action marks (done in 086/089). Nikud proofreading by a native reader.

- NOTE: Shekalim (21 Daf Yomi units) fails to load: not in Bavli on Sefaria; needs a verified daf->Jerusalem Talmud Shekalim mapping + Guggenheimer (CC-BY) credit. See .work/research/siddur-book-verification.md

- NOTE: About credits don't list Daat Siddur Ashkenaz (PD), Singer 1915 (PD) or the Sefaria Community Translation used in Ashkenaz sections; not wrong, just missing

- NOTE: Ashkenaz ASY: regular endings (Holiness of God 2, Justice 2) still show alongside HaMelech HaKadosh/HaMishpat; Omer 'practice differs' line unsourced
