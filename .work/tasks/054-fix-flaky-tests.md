# Fix load-flaky tests
Status: todo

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
