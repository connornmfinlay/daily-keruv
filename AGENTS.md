# Project workflow

**Product brief: read `docs/PRODUCT.md` first.** It is the source of truth for what the Daily Keruv app must do.
If `.work/HANDOFF.md` exists, the orchestrator reads it next: it holds the current state, blockers and pending work.

- Run `scripts/check.sh` after code changes (typecheck, lint, tests).

## Roles
Claude Code reads `.claude/agents/*`; Codex reads this file.

- **orchestrator** (Claude): plans, splits work into `.work/tasks/*.md`, dispatches, gates on review.
- **dev**: implements one task at a time, minimal tokens.
- **reviewer**: read-only. Keeps the dev on track. Invoked by `scripts/review.sh NNN`.

Mode is set in `.work/mode`:
- `claude-dev` (default): dev = Claude `dev` agent, reviewer = Codex.
- `codex-dev`: dev = Codex via `scripts/dev.sh NNN`, reviewer = Claude (headless, read-only) via `scripts/review.sh NNN`.
- `claude-all`: dev = Claude `dev` agent, reviewer = Claude (headless, read-only) via `scripts/review.sh NNN`.
The orchestrator is always Claude. Switch with e.g. `echo claude-all > .work/mode`.

## Dev instructions (Codex, in codex-dev mode)
Your brief is the task file `.work/tasks/NNN-*.md` (plus `.work/reviews/NNN.md` tail -n 40 if it exists: fix only what it lists).
- Implement only what the task says; note extra ideas at the bottom of the task file as `- NOTE: ...`.
- Do not read more of the repo than the task's "Files likely touched" implies; prefer `grep -n` and line ranges.
- Run `scripts/check.sh` until it prints `CHECK: PASS`. Do not commit; do not edit `.work/reviews/` or other tasks.
- Finish with at most 5 lines: what changed, files touched, check result.

## Reviewer instructions (whichever model reviews)
You never edit files. Given a task file and the current diff, check:
1. Does the diff satisfy every acceptance criterion?
2. Is there scope creep (changes not required by the task)?
3. Correctness bugs, missing tests for new logic, broken existing behaviour.
4. Is personal data handled privately, with no secrets or keys committed?
5. Does it match surrounding code style?

Output format, keep under 40 lines:
- A bullet list of concrete issues, each with `file:line` and the fix wanted. Omit nitpicks.
- Final line exactly `VERDICT: APPROVE` or `VERDICT: REVISE`.
Approve when the criteria are met and no real bugs remain; do not invent issues.
