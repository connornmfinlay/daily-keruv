# Torah feed: AI insights page
Status: done (2026-11-01)

## Goal
An optional "Insights" page behind a button on each verse card: more context, clearly labelled as AI-written.

## Decision (user, 2026-11-01)
Generate the insights ahead of time instead of calling a model live, so no API key, server or network is needed.

## Done
- One insight per chapter, all 187 chapters of the Torah (`src/content/torahInsights/<book>.json`): "What happens"
  and "Worth noticing", written by Claude in the orchestrator session. Paraphrase only, no quotation marks (a test
  enforces it), no halachic rulings; commentators are mentioned only for well-known views, without quoting.
- `src/lib/torahInsights.ts` loads a book's file only when first used.
- Feed: an "Insights" button on every verse card opens a sheet for its chapter, labelled "Written by AI (Claude) as
  a study aid ... may contain mistakes ... ask a rabbi about practice".
- English only for now; the Hebrew UI says so. Tests: every chapter covered, no quotes, sheet opens and closes.
- NOTE: a native reader should review the insights for accuracy and tone (add to the double-check batch).
- NOTE: Hebrew versions of the insights are a follow-up.
