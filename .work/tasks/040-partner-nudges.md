# Partner nudges (in-app, shown when the app is opened)
Status: done
Blocked by: 030, 031

## Goal
Make the joint streak feel shared: each person can see that their partner has done today's mitzvah or reading, and send a small encouraging nudge. Sync only what is needed (`docs/PRODUCT.md`); no push service and no Shabbat activity.

## Acceptance criteria
- On Home (inside the existing streak card, no new card) show "Your partner has done today's mitzvah" style status, and a one-tap gentle nudge (a few warm preset messages in en/he; no free text, no guilt/shame).
- Sync via the existing Supabase engine (`src/services/partnerSync.ts`): add a minimal `nudges` table + RLS in a new migration (`supabase/migrations/0003_nudges.sql`), limited to the couple, rate-limited (at most one nudge per day per sender).
- Received nudges appear the next time the app is opened (no push notifications). Never delivered or created during a Shabbat/Yom Tov window: nudges sent then are impossible (the app is at rest), and pending nudges show after havdalah like other Shabbat data.
- A nudge can be turned off in Settings → Partner.
- No new personal data leaves the device other than the nudge id/kind and timestamps.
- Tests: the pure part of the engine (rate limit, dedupe, rest-window gating); render test for the status and the nudge button.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0003_nudges.sql, src/lib/streakSync.ts or src/lib/nudges.ts, src/services/partnerSync.ts, src/state/partner.ts, src/components/StreakCard.tsx, app/partner.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Push notifications, free-text messages, shared weekly goals (could follow).

- NOTE: verify: supabase/migrations/0003_nudges.sql RLS needs user review (select own couple via my_couple_id(); insert only as sender=auth.uid() into own couple with day within +-1 of current_date; no update/delete; unique(sender,day) is the rate limit). Apply the migration to the project, then test two devices. The Shabbat quiet window cannot be enforced server-side (location stays on-device); clients gate it.

- NOTE: verify: nudge UI in StreakCard and the Settings -> Partner toggle need on-device check (Hebrew/RTL wording of the three presets).
