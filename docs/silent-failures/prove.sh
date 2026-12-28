#!/bin/bash
# Proves that commands fail silently. Usage: bash prove.sh [cases/<name>.sh ...]
#
# A case defines bad(), the command with the wrong answer, and good(), a form with the right one. Each runs in
# its own empty folder, after setup() if there is one. The case is proven if all of these are true:
#   - bad() prints nothing on stderr and exits with BAD_RC
#   - good() exits with GOOD_RC
#   - the two differ in output, spaces aside, or in exit status
#
# A case can set these, each on a line of its own:
#   BAD_RC, GOOD_RC  expected exit status, default 0
#   RUN_IN           the shell, default bash
#   NEEDS            programs that it uses, separated by spaces
#   ONLY_ON          the `uname` where the command fails this way
#
# Exits 1 if a case is not proven or if nothing was proven. With REQUIRE_TOOLS=1, a missing program also fails.

unset FORCE_COLOR NO_COLOR                                 # Node warns on stderr when both are set
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1   # no hooks or aliases from this machine
export NPM_CONFIG_UPDATE_NOTIFIER=false
SETUP_FAILED=97

setting() { sed -n "s/^$2=//p" "$1" | head -1 | tr -d '"'; }

# Runs one form of a case. Leaves its output in $work/$form.out and .err, and returns its exit status.
run_form() {
  local file=$1 form=$2 work=$3 shell=$4
  mkdir "$work/$form"
  (cd "$work/$form" && "$shell" -c "
    setup() { :; }
    source '$file'
    setup >'$work/setup.log' 2>&1 || exit $SETUP_FAILED
    $form" >"$work/$form.out" 2>"$work/$form.err")
}

# Prints why a case is not proven, or nothing if it is.
objection() {
  local work=$1 bad_rc=$2 good_rc=$3 want_bad=$4 want_good=$5
  if [ "$bad_rc" = $SETUP_FAILED ] || [ "$good_rc" = $SETUP_FAILED ]; then
    echo "setup failed: $(tail -1 "$work/setup.log")"
  elif [ "$bad_rc" != "$want_bad" ]; then
    echo "bad() exited $bad_rc, expected $want_bad: $(head -1 "$work/bad.err")"
  elif [ -s "$work/bad.err" ]; then
    echo "bad() printed an error: $(head -1 "$work/bad.err")"
  elif [ "$good_rc" != "$want_good" ]; then
    echo "good() exited $good_rc, expected $want_good: $(head -1 "$work/good.err")"
  elif [ "$bad_rc" = "$good_rc" ] && diff -qw "$work/bad.out" "$work/good.out" >/dev/null; then
    echo "both forms gave the same answer"
  fi
}

prove() {
  local file name shell only_on tool bad_rc good_rc why work
  file=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
  name=$(basename "$1" .sh)
  only_on=$(setting "$file" ONLY_ON)
  if [ -n "$only_on" ] && [ "$only_on" != "$(uname)" ]; then
    echo "SKIPPED     $name: only on $only_on"
    return
  fi
  shell=$(setting "$file" RUN_IN)
  shell=${shell:-bash}
  for tool in "$shell" $(setting "$file" NEEDS); do
    command -v "$tool" >/dev/null && continue
    [ -n "$REQUIRE_TOOLS" ] && echo "NOT PROVEN  $name: $tool is missing" || echo "SKIPPED     $name: $tool is missing"
    return
  done

  work=$(mktemp -d)
  run_form "$file" bad "$work" "$shell"; bad_rc=$?
  run_form "$file" good "$work" "$shell"; good_rc=$?
  local want_bad want_good
  want_bad=$(setting "$file" BAD_RC)
  want_good=$(setting "$file" GOOD_RC)
  why=$(objection "$work" "$bad_rc" "$good_rc" "${want_bad:-0}" "${want_good:-0}")
  rm -rf "$work"
  [ -n "$why" ] && echo "NOT PROVEN  $name: $why" || echo "PROVEN      $name"
}

[ $# -gt 0 ] || set -- "$(dirname "$0")"/cases/*.sh
results=$(for file in "$@"; do prove "$file" & done; wait)
sort <<<"$results"
count() { grep -c "^$1 " <<<"$results"; }
proven=$(count PROVEN)
not_proven=$(count 'NOT PROVEN')
echo "$proven proven, $not_proven not proven, $(count SKIPPED) skipped"
[ "$proven" -gt 0 ] && [ "$not_proven" = 0 ]
