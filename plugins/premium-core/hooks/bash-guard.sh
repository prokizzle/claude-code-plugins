#!/bin/sh
# PreToolUse:Bash guard — blocks tool calls that fail SILENTLY.
#
# Design rule, from evidence: block what fails silently, ignore what fails loudly.
# A loud failure (command not found, non-zero exit) teaches the model to self-correct in one turn;
# a hook there only adds latency and trains bypass. Every check below produces a WRONG ANSWER with
# exit code 0 — no error, no warning, just a result that is quietly incorrect.
#
# POSIX sh on purpose: ~8ms vs ~34ms for a node spawn, and this runs on every Bash call alongside
# whatever else is already registered on PreToolUse.
#
# Escape hatch: BASH_GUARD=off in the command, or export BASH_GUARD=off.
# Fails OPEN — any internal error exits 0 rather than blocking work.

set -u

INPUT=$(cat 2>/dev/null) || exit 0
CMD=$(printf '%s' "$INPUT" | sed -n 's/.*"command"[[:space:]]*:[[:space:]]*"\(.*\)".*/\1/p' 2>/dev/null) || exit 0
[ -n "$CMD" ] || exit 0

# Explicit bypass
case "$CMD" in *BASH_GUARD=off*) exit 0 ;; esac
[ "${BASH_GUARD:-}" = "off" ] && exit 0

# --- Cheap pre-filter: exit before any real work unless a candidate token is present -------------
case "$CMD" in
  *state.type=*|*"gh pr view"*|*--include*|*--exclude*|*--glob*|*" -g "*|*"git "*) ;;
  *) exit 0 ;;
esac

block() {
  printf '%s\n' "$1" >&2
  printf 'Override for this one call by prefixing BASH_GUARD=off\n' >&2
  exit 2
}

# --- 1. linear-cli --filter state.type= always returns [] ---------------------------------------
# An issue's state object is {"name": ...} only — there is no `type` key, so the filter matches
# nothing and exits 0. Measured on a live team: --state backlog -> 15 issues,
# --filter state.type=backlog -> 0.
case "$CMD" in
  *linear-cli*state.type=*|*state.type=*linear-cli*)
    block "BLOCKED: 'linear-cli --filter state.type=' always returns [] — the issue state object has
no 'type' key, so this matches nothing and exits 0 with no error.

  Use a real state NAME instead:   --state Backlog | --state Todo | --state \"In Progress\" | --state Done
  Names vary per team; resolve first: linear-cli statuses list --team <KEY> --output json --no-pager"
    ;;
esac

# --- 2. gh pr view --json reviews returns the wrong shape ---------------------------------------
# gh pr view sources from GraphQL: author.login has the [bot] suffix STRIPPED, and .id is a
# PRR_… node id that 404s against the REST dismissals path. A bot-review sweep built on it
# silently matches nothing and reports success.
case "$CMD" in
  *"gh pr view"*--json*reviews*)
    block "BLOCKED: 'gh pr view --json reviews' gives GraphQL shapes that silently break bot-review logic.
  - author.login has the [bot] suffix STRIPPED, so a test(\"\\\\[bot\\\\]\$\") filter matches nothing
  - .id is a GraphQL node id (PRR_…) which 404s against the REST dismissals endpoint

  Use REST, which returns .user.login WITH the suffix and a numeric .id:
    gh api \"repos/\$OWNER_REPO/pulls/\$PR_NUM/reviews\""
    ;;
esac

# --- 3. Unquoted glob in a search --include/--exclude/--glob/-g ---------------------------------
# zsh expands the pattern against the CWD before the tool sees it. With exactly one match,
# '-g *.md' silently becomes '-g only-file.md' and the search is scoped to one file — a plausible
# but wrong result. With no match, zsh aborts the whole command.
GLOBVAL=$(printf '%s' "$CMD" | sed -n \
  -e 's/.*--include[ =]\([^ ]*\).*/\1/p' \
  -e 's/.*--exclude[ =]\([^ ]*\).*/\1/p' \
  -e 's/.*--glob[ =]\([^ ]*\).*/\1/p' \
  -e 's/.* -g \([^ ]*\).*/\1/p' | head -1)
case "$GLOBVAL" in
  \'*|\"*) ;;                                   # already quoted -> safe
  *[*?[]*)
    block "BLOCKED: unquoted glob in a search filter — zsh expands it before the tool runs.
With one matching file the pattern silently collapses to that filename and scopes the search to it;
with none, zsh aborts the command. Either way the result is wrong, not empty.

  Quote it:   --include='*.md'   --glob='*.ts'   -g '*.py'"
    ;;
esac

# --- 4. git index commands in a jj repo ---------------------------------------------------------
# jj has no staging area. 'git add' does nothing jj will honour and 'git commit' creates a commit
# jj's working copy does not track, so the change appears to vanish. Narrowed to the three that
# actually conflict — CLAUDE.md documents raw git as the escape hatch, so rebase/merge/reset/
# checkout are deliberately NOT blocked.
# Normalise `git -C <path> <sub>` to `git <sub>` first, so the subcommand match below sees the
# same shape either way. Without this, `git -C /repo add` never matches a literal "git add".
NORM=$(printf '%s' "$CMD" | sed 's/git -C [^ ]* /git /g')
case "$NORM" in
  *"git add"*|*"git stash"*|*"git commit"*)
    # Resolve the repo dir the command actually targets: an explicit `git -C <path>`, else a
    # leading `cd <path>`, else the process cwd.
    TARGET=$(printf '%s' "$CMD" | sed -n 's/.*git -C \([^ ]*\).*/\1/p')
    [ -n "$TARGET" ] || TARGET=$(printf '%s' "$CMD" | sed -n 's/^[[:space:]]*cd \([^ &;|]*\).*/\1/p')
    [ -n "$TARGET" ] || TARGET=$(pwd)
    # Submodules keep their own git index and are legitimately git-managed.
    if [ -d "$TARGET/.jj" ] && [ ! -f "$TARGET/.git" ]; then
      block "BLOCKED: git index command in a jj repo ($TARGET/.jj exists).
jj has no staging area — 'git add' is a no-op for jj, and 'git commit' creates a commit jj's working
copy does not track, so the change looks like it vanished.

  jj status              (not git status)
  jj commit -m \"...\"     (not git add && git commit)
  jj new                 (not git stash)

Raw git remains the documented escape hatch for rebase/merge/reset — only the index commands are
blocked here."
    fi
    ;;
esac

exit 0
