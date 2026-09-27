# Kavanah curriculum: model + first learning path content
Status: todo

## Goal
The flagship Kavanah section (docs/PRODUCT.md feature 14): a structured, bilingual curriculum. This task delivers the data model and the first full learning path.

## Acceptance criteria
- `src/lib/kavanah.ts` (no React): types `Path { id; titleEn; titleHe; descriptionEn; descriptionHe; units: Unit[] }`, `Unit { id; titleEn; titleHe; lessons: Lesson[] }`, `Lesson { id; titleEn; titleHe; minutes; blocks: Block[]; relatedPrayer?: SiddurSectionId; xp }`, `Block = { type:'text'; en; he } | { type:'source'; ref /* Sefaria-style ref */; en; he } | { type:'reflect'; promptEn; promptHe } | { type:'practice'; en; he /* try-this-today exercise */ } | { type:'quiz'; questionEn; questionHe; options: {en;he}[]; answer: number; explainEn; explainHe }`. Helpers: `nextLesson(path, completedIds)`, `pathProgress(path, completedIds)`.
- `src/content/kavanah/foundations.json`: Path "Foundations of Kavanah" with ≥4 units × ≥3 lessons: (1) What is kavanah? (mitzvot need intention — Berakhot 13a; kavanah of the heart; Rambam Hilchot Tefillah 4:15–16), (2) Kavanah in the Shema (first verse; Shulchan Aruch OC 60:5, 63:4; covering the eyes), (3) Kavanah in the Amidah (Chana — Berakhot 31a; the first bracha — OC 101:1; standing before the King — OC 98:1; preparation — Mishnah Berakhot 5:1), (4) Kavanah in brachot and everyday mitzvot (saying a bracha slowly, meaning of "Baruch Atah", Birkat HaMazon). Each lesson: short text, at least one real source block with an accurate ref, a reflection and a practice. Tone warm, beginner-friendly, both partners. Accurate, no invented quotes: paraphrase clearly marked as paraphrase where unsure of exact wording.
- Tests: schema validation (all ids unique, en+he present everywhere, quiz answers in range), helpers.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/kavanah.ts, src/lib/__tests__/kavanah.test.ts, src/content/kavanah/foundations.json

## Out of scope
- UI (task 020), further paths (later tasks).
