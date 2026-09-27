# Siddur text markup parser + display transforms (pure lib)
Status: done
Blocked by: 016

## Goal
Turn raw Sefaria siddur segments (HTML-ish strings) into a clean, styled token model for the reader, and apply the display options from docs/PRODUCT.md → Siddur (text styles, Kabbalistic Name option, nikud on/off, phrase lines for the Koren-style layout). Read `.work/research/sefaria.md` → "Markup notes" first; it is the spec for the markup.

## Acceptance criteria
- `src/lib/siddurText.ts` (no React):
  - `parseSegment(html: string, lang: 'he'|'en') → Segment` where `Segment = { kind: 'heading'|'instruction'|'note'|'text'; runs: Run[]; footnotes: string[] }` and `Run = { text: string; style: 'normal'|'bold'|'instruction'|'heading' }`.
    - A small tolerant tag tokenizer (not regex stripping): handles nesting (`<small><small>`, nested `<i>` inside `<i class="footnote">`), `<b>`, `<big><b>` (heading), `<small>` (he instruction), `<i>` (en instruction), `<br>` (becomes `\n`), unknown tags dropped but their text kept.
    - Footnotes `<sup class="footnote-marker">N</sup><i class="footnote">…</i>` → removed from runs, text pushed to `footnotes`.
    - HTML entities unescaped (`&amp;`, `&quot;`, `&#39;`, `&nbsp;`, numeric), U+200F removed, runs of spaces collapsed.
    - A segment whose visible text is entirely instruction markup → `kind: 'note'`; a segment that is entirely a heading → `'heading'`.
  - `normalizeDivineName(text, mode: 'standard'|'source')`: in `standard` mode replace the Kabbalistic vocalisations (e.g. `יֹהֵוָהֵ`, `יַהַוַהַ`, `יֵהֵוֵהֵ`, `יוהוווהו` and any 4-letter י-ה-ו-ה sequence carrying non-standard points) with `יְהֹוָה`; plain `יְהֹוָה`/`יְהוָה` untouched; `source` returns input unchanged.
  - `stripCantillation(text)` (U+0591–U+05AF), `stripNikud(text)` (vowel points and cantillation U+0591–U+05C7 except letters and maqaf U+05BE / sof pasuq U+05C3 kept), `toPhraseLines(text, { maxChars = 42 })` splitting Hebrew/English into short lines at `:` `.` `;` `,` then by length at word boundaries (never mid-word).
- Tests using the real samples: copy `.work/research/sefaria-sample-ashkenaz.json` and `...-edot.json` into `src/lib/__tests__/fixtures/` and assert: instruction runs detected (`בעשי"ת:`), whole-segment notes classified as `note`, Edot `<big><b>` heading, nested footnote `<i>` removed cleanly with footnote text captured, `&amp;` unescaped, Name normalisation on Edot text (no `יֹהֵוָהֵ` left in standard mode), nikud/cantillation stripping, phrase lines ≤ maxChars and no split words.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/siddurText.ts, src/lib/__tests__/siddurText.test.ts, src/lib/__tests__/fixtures/*.json

## Out of scope
- Fetching, siddur structure, UI. Updating `src/services/sefaria.ts` (a later task can switch it to this parser).

- NOTE: Edot sample has no <big><b> heading; heading test uses a synthetic Edot-style segment. Segment kind 'instruction' is in the type per spec but never produced (whole-instruction segments are 'note'). <b> inside <small> stays bold so the chazan's Kedushah classifies as 'text'. First full check run had a flaky timeout in settings-screen.test.tsx; passes on rerun.
