# Siddur download + pinning service
Status: done
Blocked by: 016, 022, 023

## Goal
Download the whole weekday siddur for the user's nusach once and keep it permanently offline (docs/PRODUCT.md → Siddur, "Works fully offline"). Switching tradition downloads the other nusach.

## Acceptance criteria
- `src/services/siddurDownload.ts`:
  - `downloadSiddur(nusach, { store, onProgress, signal? }) → Promise<{ ok: number; failed: string[] }>`: fetches every ref from `allRefs(nusach)` (src/lib/siddur.ts) with that nusach's he/en versions, then `store.pin('siddur-' + nusach, refs)`. Resumable: refs already on disk are skipped. Concurrency ≤ 3. Never runs during a rest window (uses the store's `isRestNow` guard).
  - `siddurStatus(nusach, store) → 'none' | 'partial' | 'complete'` and bytes used.
  - `switchNusach(from, to, store)`: downloads `to` first, then unpins `from` only after `to` is complete.
- Make the text store key cache entries by ref **and** version pair so that the two nusachim and any future versions never collide (adapt `src/services/textStore.ts` + its tests minimally).
- `src/state/siddur.ts`: small persisted store `{ status, progress, lastError }` + `useSiddurDownload()` hook that starts the download when the user first opens the siddur (not on app launch) and when tradition changes.
- A shared `isRestNow()` helper in `src/state/` (uses saved location/settings + `isInRestWindow`) so services stop passing their own.
- Tests with fetch + file system mocked: full download pins all refs, resume skips cached refs, partial failure reports failed refs and status 'partial', switch keeps the old nusach until the new one completes, rest-window guard blocks fetching.
- `scripts/check.sh` passes.

## Files likely touched
- src/services/{siddurDownload.ts,textStore.ts}, src/services/__tests__/*, src/state/{siddur.ts,rest.ts}, src/state/__tests__/*

## Out of scope
- Reader UI, fonts.

- NOTE (orchestrator): per 023's notes, some Ashkenaz sections (Hallel, Al Hamichyah, Barachot Rishonot, Tefillat HaDerech) have Hebrew only in the Daat version, not Metsudah. Support an optional per-section `versions` override in `SiddurSection` (src/lib/siddur.ts) and use it when fetching; set it for those sections (he version title per `.work/research/sefaria.md` §B/§C; if unsure, add `- NOTE: verify`).

- NOTE: verify: Ashkenaz Daat overrides use he '' (Sefaria default Hebrew) since the exact Daat versionTitle is not in research; pin the real title in src/content/siddur/ashkenaz.ts DAAT_HE.

- NOTE: fixed per orchestrator review: evict() now compares only unpinned bytes against maxBytes.

- NOTE: useSiddurDownload reacts to a tradition change only while mounted (siddur screen); otherwise the switch happens next time the siddur opens. Added src/state/textStore.ts (shared getTextStore singleton).
