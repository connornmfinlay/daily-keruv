#!/usr/bin/env bash
# Codex developer. Usage: dev.sh NNN. Only used when .work/mode is "codex-dev".
# Implements the task in the workspace (no commit), prints a short tail of its final message.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
n="$1"; task=$(ls .work/tasks/"$n"-*.md | head -1)
mkdir -p .work/dev; out=".work/dev/$n.md"
fb=""; [ -f ".work/reviews/$n.md" ] && fb=" A review exists at .work/reviews/$n.md: fix only what its last 40 lines list."
prompt="You are the dev described in AGENTS.md (Dev instructions). Task file: $task.$fb Implement it, run scripts/check.sh until CHECK: PASS, do not commit."
# stdin closed or codex waits on it; network on so npm install works inside the workspace sandbox
timeout "${DEV_TIMEOUT:-900}" codex exec --sandbox workspace-write -c sandbox_workspace_write.network_access=true --skip-git-repo-check "$prompt" </dev/null -o "$out" >"$out.log" 2>&1 || true
tail -n 15 "$out" 2>/dev/null || echo "codex dev produced no output; see $out.log"
