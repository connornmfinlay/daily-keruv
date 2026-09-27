#!/usr/bin/env bash
# Reviewer gate. Usage: review.sh NNN. Writes .work/reviews/NNN.md, prints its tail.
# Reviewer is Codex when .work/mode is "claude-dev" (default), Claude when it is "codex-dev" or "claude-all".
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
n="$1"; task=$(ls .work/tasks/"$n"-*.md | head -1)
mode=$(cat .work/mode 2>/dev/null || echo claude-dev)
mkdir -p .work/reviews; out=".work/reviews/$n.md"
git add -N . >/dev/null 2>&1 || true
# The reviewer's sandbox cannot run check.sh, so run the checks here and hand it the result.
chk=".work/reviews/$n.check.txt"
scripts/check.sh > "$chk" 2>&1 || true
prompt="You are the reviewer described in AGENTS.md. Task file: $task. Review the uncommitted changes (run git diff yourself). The checks (typecheck, lint, tests) were already run: read $chk for the result and do not run scripts/check.sh yourself. Never edit files. Follow the output format in AGENTS.md exactly."
if [ "$mode" = "codex-dev" ] || [ "$mode" = "claude-all" ]; then
  timeout "${REVIEW_TIMEOUT:-300}" claude -p "$prompt" --permission-mode plan \
    --allowedTools "Read" "Grep" "Glob" "Bash(git diff:*)" "Bash(git status:*)" "Bash(git log:*)" \
    </dev/null >"$out" 2>"$out.log" || true
else
  # stdin must be closed or codex waits on it forever
  timeout "${REVIEW_TIMEOUT:-240}" codex exec --sandbox read-only --skip-git-repo-check "$prompt" </dev/null -o "$out" >"$out.log" 2>&1 || true
fi
grep -q '^VERDICT: ' "$out" || echo 'VERDICT: REVISE (reviewer produced no verdict)' >> "$out"
tail -n 40 "$out"
