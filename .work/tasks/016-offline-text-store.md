# Offline text store (Sefaria client + capped cache + pinned sets)
Status: todo
Blocked by: 004

## Goal
Hybrid-offline text access (docs/PRODUCT.md → Connectivity & storage): fetch texts on demand, keep them on device, cap the cache, and keep "pinned" sets (the siddur) permanently.

## Acceptance criteria
- `src/services/sefaria.ts`: `fetchText(ref: string, opts: { versionHe?: string; versionEn?: string }) → { ref; he: string[]; en: string[]; heVersion?; enVersion?; license?: string }` using the Sefaria v3 texts API (`https://www.sefaria.org/api/v3/texts/{ref}?version=hebrew&version=english`); strips HTML tags except `<b>/<i>/<br>`; injectable `fetch` for tests. Never called during a rest window (caller passes a guard, or it accepts `isRestNow()` and refuses).
- `src/services/textStore.ts`: `get(ref)` → memory → disk (expo-file-system) → network; stores JSON per ref with size + lastAccess metadata in an index file; `pin(setId, refs[])`/`unpin(setId)`; LRU eviction of unpinned entries when total > `maxBytes` (default 25 MB, setting); `prefetch(refs[])`; `usage()` → { pinnedBytes, cachedBytes }.
- Unit tests with fetch and file-system mocked: cache hit/miss, eviction order, pinned never evicted, rest-window guard, HTML stripping.
- `scripts/check.sh` passes.

## Files likely touched
- src/services/{sefaria.ts,textStore.ts}, src/services/__tests__/*, package.json (expo-file-system if missing)

## Out of scope
- Any UI; which refs make up the siddur/books (later tasks).

- NOTE: maxBytes is an option + setMaxBytes(); wiring to a user setting in src/state/settings.ts left for a later task. No isRestNow() exists yet (task 006/010); createTextStore requires the caller to pass one. stripHtml keeps Sefaria footnotes (<i class="footnote">) and HTML entities (&nbsp;) as-is; consider dropping footnotes/decoding entities. settings-screen.test.tsx flaked once under full parallel run (passed on rerun).
