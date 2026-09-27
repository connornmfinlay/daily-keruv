# Fix flaky settings-screen test
Status: done

## Goal
`src/__tests__/settings-screen.test.tsx` intermittently times out at 5 s in full `scripts/check.sh` runs (first test, cold cache, under parallel load); it passes alone. Make it reliable without hiding real failures.

## Acceptance criteria
- Find the slow part (e.g. first-render cost of the whole settings screen, AsyncStorage hydration waits, `findBy*` defaults) and fix the cause where possible (e.g. await hydration explicitly, use fake timers, narrower queries).
- If the cause is only cold-start cost, set a per-file timeout (e.g. `jest.setTimeout(15000)` at the top of that test file) with a one-line comment why. Do not change the global timeout.
- Run the full `scripts/check.sh` 3 times in a row: all PASS.

## Files likely touched
- src/__tests__/settings-screen.test.tsx (possibly jest.setup.ts)

## Out of scope
- Changing the settings screen itself.
