# Motza'ei Shabbat: skip Viyehi Noam when Yom Tov falls in the coming week
Status: done

## Goal
Follow-up from 060's review. Ashkenazim skip Viyehi Noam (and V'Atah Kadosh) on a Saturday night when a Yom Tov falls on a weekday of the coming week (Rema OC 295:1). The app shows it on every Motza'ei Shabbat.

## Acceptance criteria
- New flag `yomTovThisWeek: boolean` in `src/lib/siddurFlags.ts`: true on Motza'ei Shabbat when a Yom Tov day (Israel vs diaspora per location) falls between Sunday and Friday of the coming week, computed with hebcal; matching `Condition` key in `src/lib/siddur.ts`.
- Ashkenaz `viyehiNoam` condition becomes `{ motzaeiShabbat: true, yomTovThisWeek: false }`. Check the Edot Arvit Saturday-night passages (segments 53–61) against the same rule from the source's own instructions; apply it only if the Edot text says so, and note the finding.
- Tests: a Motza'ei Shabbat before a mid-week Erev Pesach/first day and before Shavuot (skip), an ordinary week (show), Israel vs diaspora where they differ.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/siddurFlags.ts, src/lib/siddur.ts, src/content/siddur/ashkenaz.ts, possibly edot.ts, tests

## Out of scope
- Veyiten Lekha (no freely licensed source on Sefaria).

- NOTE: Edot finding: Weekday Arvit Amidah segments 53-61 (Sefaria ' Shaliehsaboo Edition') only say 'במוצאי שבת אומרים'; no Yom Tov-in-the-week instruction, so the Edot condition is unchanged. Chol HaMoed weeks are not treated as Yom Tov weeks (only Yom Tov days count, per task); some Ashkenazim also skip Viyehi Noam on Motza'ei Shabbat Chol HaMoed - may be worth a follow-up.
