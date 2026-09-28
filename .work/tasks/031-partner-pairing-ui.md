# Partner pairing UI + sync triggers
Status: done
Blocked by: 030, 029

## Goal
Let the couple link their phones and see the joint streak together.

## Acceptance criteria
- Settings → "Partner" screen: if not paired, "Invite partner" (creates an invite via `create_invite`, shows the 6-character code large + a share button using the system share sheet) and "I have a code" (enter code → `redeem_invite`). If paired: partner linked state, "unlink" (confirm dialog), last synced time.
- Sync triggers: on app open/foreground (after the lifecycle events are applied), after `dayCompleted`, and on a light interval while the app is open — never during a rest window; pending Shabbat opens are pushed after havdalah.
- Home streak card shows "together" state (both avatars/initials, who completed today: you / partner / both).
- Without Supabase env config the Partner screen explains sync isn't configured (for developers) and hides actions.
- en+he strings; tests with the sync service mocked (invite flow, redeem flow, unpaired/no-config states, streak card together state).
- `scripts/check.sh` passes.

## Files likely touched
- app/partner.tsx, app/settings.tsx, src/components/StreakCard.tsx, src/state/useAppLifecycle.ts, src/state/partner.ts, src/i18n/{en,he}.json, tests

## Out of scope
- Push notifications between partners.

- NOTE: Added supabase/migrations/0002_leave_couple.sql (leave_couple RPC dissolves the couple) since unlink needs a server call; USER must run it on the Supabase project.
