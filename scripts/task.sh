#!/usr/bin/env bash
# Usage: task.sh new "<title>" | show NNN | note NNN "<text>" | done NNN | next | list
set -euo pipefail
D="$(git rev-parse --show-toplevel)/.work/tasks"; mkdir -p "$D"
find_task() { ls "$D"/"$1"-*.md 2>/dev/null | head -1; }
case "${1:-}" in
  new)
    n=$(printf '%03d' $(( $(ls "$D"/*.md 2>/dev/null | wc -l) + 1 )))
    slug=$(echo "$2" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9-')
    f="$D/$n-$slug.md"
    printf '# %s\nStatus: todo\n\n## Goal\n\n## Acceptance criteria\n- \n\n## Files likely touched\n- \n\n## Out of scope\n- \n' "$2" > "$f"
    echo "$f" ;;
  show) cat "$(find_task "$2")" ;;
  note) printf '\n- NOTE: %s\n' "$3" >> "$(find_task "$2")" ;;
  done) sed -i 's/^Status: .*/Status: done/' "$(find_task "$2")" ;;
  next) grep -l '^Status: todo' "$D"/*.md 2>/dev/null | head -1 || true ;;
  list) grep -H '^Status:' "$D"/*.md 2>/dev/null || true ;;
  *) sed -n '2p' "$0"; exit 1 ;;
esac
