#!/usr/bin/env bash
# Short view of current uncommitted changes.
git add -N . >/dev/null 2>&1 || true
git diff --stat | tail -n 30
