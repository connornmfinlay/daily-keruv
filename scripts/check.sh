#!/usr/bin/env bash
# Run project checks, print only a bounded tail of output. Usage: check.sh [file]
# Edit the commands below once the stack is chosen; it auto-detects Node for now.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
out=$(mktemp); rc=0
if [ -f package.json ]; then
  s() { node -e "process.exit(require('./package.json').scripts?.['$1']?0:1)"; }
  s typecheck && { npm run -s typecheck >>"$out" 2>&1 || rc=1; }
  s lint      && { npm run -s lint      >>"$out" 2>&1 || rc=1; }
  if s test; then
    if [ -n "${1:-}" ]; then npm test -s -- "$1" >>"$out" 2>&1 || rc=1
    else npm test -s >>"$out" 2>&1 || rc=1; fi
  fi
else
  echo "no checks configured (no package.json)" >>"$out"
fi
tail -n 60 "$out"; rm -f "$out"
[ $rc -eq 0 ] && echo "CHECK: PASS" || echo "CHECK: FAIL"
exit $rc
