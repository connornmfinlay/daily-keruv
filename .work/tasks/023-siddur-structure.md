# Siddur structure data for both nusachim + service resolver (pure)
Status: todo
Blocked by: 015

## Goal
The ordered, calendar-aware structure of the weekday siddur for Nusach Ashkenaz and Edot HaMizrach, pointing at Sefaria refs. Spec: `.work/research/sefaria.md` §C (refs, insert positions, traps) and §B (versions/licences); product rules in docs/PRODUCT.md → Siddur.

## Acceptance criteria
- `src/lib/siddur.ts` (no React): types
  - `Nusach = 'ashkenaz'|'edot'`, `ServiceId = 'shacharit'|'mincha'|'maariv'|'kriatShemaAlHamita'|'birkatHamazon'|'meeinShalosh'|'asherYatzar'|'brachotFood'|'tefilatHaderech'`.
  - `SiddurSection = { id: SiddurSectionId; titleEn; titleHe; ref: string; hebrewOnly?: boolean; when?: Condition; segmentRules?: SegmentRule[]; kavanahLessonIds?: string[] }`, where `Condition` is a small declarative predicate over `SiddurFlags` (from `src/lib/siddurFlags.ts`) plus weekday (e.g. Torah reading Mon/Thu, Tachanun `flags.tachanun`, Hallel `flags.hallel != null`, Omer `flags.omerDay != null`).
  - `SegmentRule` for inserts: Ashkenaz by segment number (`{ segment: 4, when: {aseretYemeiTeshuva: true} }`); Edot by heading/instruction text match (`{ matchHe: 'בקיץ', when: ... }`) because its numbering differs between services.
  - Export `SiddurSectionId` here (replace the minimal union in `src/lib/kavanah.ts` by re-exporting/widening it; keep kavanah's existing values valid).
- `src/content/siddur/ashkenaz.ts` and `src/content/siddur/edot.ts`: every service listed above, sections in liturgical order, refs exactly as in research §C (watch the traps: Asher Yatzar ref, `Amida` vs `Amidah`, the `Keduasha` spelling), `hebrewOnly` where §B says there is no free English. Versions per nusach as constants: Ashkenaz he `The Metsudah siddur, 1981`, en `Translation based on the Metsudah linear siddur, by Avrohom Davis, 1981`; Edot he ` Shaliehsaboo Edition` (leading space), en `Sefaria Community Translation`. Attribution constant for Metsudah (CC-BY).
- `resolveService(nusach, service, flags, weekday) → { section: SiddurSection; include: boolean; segmentFilter?: (i: number, heText: string) => boolean }[]` applying conditions and insert rules (e.g. Ya'aleh V'Yavo only when `flags.yaalehVeyavo`, summer vs winter Barech Aleinu for Edot, Morid HaTal vs Mashiv HaRuach, Al HaNissim Chanukah vs Purim).
- `allRefs(nusach)` → unique list of refs to download/pin.
- Tests: every service resolves non-empty for both nusachim; Tachanun excluded when `flags.tachanun` is false; Torah reading only Mon/Thu; Hallel only when flagged; Ashkenaz Ya'aleh V'Yavo segment filtered in/out; Edot summer/winter blessing selection via heading match (use fixture text); no duplicate section ids; `allRefs` contains no cemetery Asher Yatzar ref.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/siddur.ts, src/content/siddur/{ashkenaz,edot}.ts, src/lib/kavanah.ts (type only), src/lib/__tests__/siddur.test.ts

## Out of scope
- Network fetching, parsing markup (task 022), UI.
