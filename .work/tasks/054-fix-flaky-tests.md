# Fix load-flaky tests
Status: done

## Goal
`scripts/check.sh` fails intermittently under load: `siddur-screens`, `siddur-kavanah` and earlier `settings-screen` time out but pass alone (20/20). Find the cause and make the full run reliable.

## Acceptance criteria
- Identify why they time out (jest default 5s timeout under parallel workers, heavy first render, real timers, unmocked async work) by running `npx jest` several times, and with `--runInBand` for comparison.
- Fix the cause: prefer fixing slow setup or unmocked work in the tests; otherwise raise the jest timeout (`testTimeout` in the jest config in `package.json` or a `jest.setup.ts` `jest.setTimeout`) and/or cap `maxWorkers` in `scripts/check.sh`. Do not skip or delete tests and do not weaken assertions.
- `scripts/check.sh` passes 5 times in a row (report the run times).
- Note what you changed in the task file.

## Files likely touched
- package.json (jest config), jest.setup.ts, scripts/check.sh, src/__tests__/siddur-*.test.tsx, src/__tests__/settings-screen.test.tsx

## Out of scope
- Any app code.

## Done
- Cause: CPU oversubscription. Jest ran ~15 workers on 16 cores while other jobs pushed load to 20-35, so the first (cold render) test in a file passed 5s. Alone: 0.9s (siddur-kavanah), 0.9s (siddur-screens); runInBand: all 1206 pass (58s).
- Fix: package.json jest config `testTimeout: 30000`, `maxWorkers: "50%"`. No tests or assertions changed.
- Before: full jest failed 1 of 3 runs (siddur-kavanah timed out, 36s). After: scripts/check.sh passed 5/5 under load 20-35 (40-85s total incl. typecheck/lint; jest 12-35s).
