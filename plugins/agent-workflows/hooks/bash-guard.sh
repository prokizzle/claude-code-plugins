#!/bin/sh
# PreToolUse:Bash guard, first stage: a cheap filter in front of bash-guard.mjs, which has the rules.
#
# This runs on every Bash call, and a shell starts several times faster than Node. So the shell only
# asks whether a rule could apply. It reads raw JSON, where quotes are escaped, so it must never decide
# that a command is bad: that needs the decoded command.
#
# Fails OPEN: without Node, or on any internal error, the command runs.

INPUT=$(cat 2>/dev/null) || exit 0
case "$INPUT" in
  *state.type=*|*"pr "*view*|*--include*|*--exclude*|*--glob*|*"-g "*|*tail*'$?'*|*head*'$?'*) ;;
  *) exit 0 ;;
esac
command -v node >/dev/null 2>&1 || exit 0
printf '%s' "$INPUT" | node "$(dirname "$0")/bash-guard.mjs"
