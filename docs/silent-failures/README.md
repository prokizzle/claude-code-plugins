# Silent failures

Commands that give a wrong answer, exit normally and print no error. A coding agent that runs one has no reason to doubt the result.

Each entry has a script that runs the command and a correct form, and checks that the first is wrong without any sign of it. CI runs them all every week on Linux and macOS, so an entry that stops being true turns red.

```bash
bash docs/silent-failures/prove.sh                                    # all
bash docs/silent-failures/prove.sh docs/silent-failures/cases/jq*.sh  # one
```

## Exit status

| Command | What goes wrong | Instead | Proof |
|---|---|---|---|
| `npm test \| tail -5; echo $?` | Prints the status of `tail`: 0 also when the tests fail | `set -o pipefail` first, or save the output to a file | [script](cases/pipe-status-is-tails.sh) |
| `npm test \| tail -5 && git push` | Pushes when the tests fail | `set -o pipefail` first | [script](cases/pipe-hides-failed-test.sh) |
| `curl -s -o data.json $URL` | Saves the 404 page as data and exits 0 | `curl -sf` | [script](cases/curl-saves-error-page.sh) |
| `sed -i 's/old/new/' file` | Exits 0 when nothing matched | Check with `grep -q` first, or read the diff | [script](cases/sed-i-matches-nothing.sh) |

## Checks that check nothing

| Command | What goes wrong | Instead | Proof |
|---|---|---|---|
| `tsc --noEmit` | Checks no files when `tsconfig.json` has only `references` | `tsc -b` | [script](cases/tsc-checks-nothing.sh) |
| `node --test --test-name-pattern=name` | Passes when no test has that name | Look for the test's name in the output | [script](cases/node-test-pattern-matches-nothing.sh) |
| `prettier --check file` | Says that all files are formatted when `.prettierignore` excludes the file | `--ignore-path /dev/null` for a file you name | [script](cases/prettier-passes-ignored-file.sh) |

## Part of the answer

| Command | What goes wrong | Instead | Proof |
|---|---|---|---|
| `gh pr list` | Stops at 30 | `--limit` with a number above the real count | [script](cases/gh-list-stops-at-30.sh) |
| `gh api repos/O/R/labels` | Returns the first page, 30 items | `--paginate` | [script](cases/gh-api-first-page-only.sh) |
| `gh api --paginate ... --jq length` | Runs the filter on each page, so it prints a list of counts | `--jq '.[].id' \| wc -l` | [script](cases/gh-paginate-jq-runs-per-page.sh) |
| `git diff` | Leaves out new files that are not staged | `git add -N .` first, or `git status` too | [script](cases/git-diff-omits-new-files.sh) |
| `git log -- file` | Stops where the file was renamed | `--follow` | [script](cases/git-log-stops-at-rename.sh) |
| `git show --name-only <merge>` | Lists no files for a merge without conflicts | `-m --first-parent` | [script](cases/git-show-merge-is-empty.sh) |
| `rg text` | Skips files in `.gitignore`. It exits 1, the same as for no match | `--no-ignore` | [script](cases/rg-skips-ignored-files.sh) |
| `while read -r x; do ...; done < file` | Drops the last line if it has no line break | `while read -r x \|\| [ -n "$x" ]` | [script](cases/while-read-drops-last-line.sh) |

## A different meaning

| Command | What goes wrong | Instead | Proof |
|---|---|---|---|
| `for f in $FILES` in zsh | Runs once, with the whole list as one value | `${=FILES}`, or an array | [script](cases/zsh-for-does-not-split.sh) |
| `sed 's/a\|b/X/'` on macOS | Looks for the text `a\|b` and changes nothing | `sed -E 's/a\|b/X/'` | [script](cases/bsd-sed-alternation.sh) |
| `id=$(jq -r .id)` | Gives the text `null` when the key is missing, so `[ -n "$id" ]` is true | `jq -er` | [script](cases/jq-r-prints-null.sh) |
| `cp -R src dst` | Copies to `dst/src` when `dst` exists | `cp -R src/. dst` | [script](cases/cp-r-nests-when-target-exists.sh) |
| `sqlite3 wrong-name.db .tables` | Opens an empty database instead of reporting that the file is missing | Check that the file exists | [script](cases/sqlite-creates-missing-db.sh) |

## What this does and does not show

A proof shows that the command *can* mislead, in a small setup built for it. It does not show how often that happens.

I picked entries whose command form appears in the logs of my own agent sessions, matched by pattern. For two I also found a wrong answer in those logs: `| tail; echo $?` and `for f in $FILES` in zsh. The others are hard to confirm that way, because their output looks right.

Most of these are documented behavior of the tool, and none is a bug report.

They are not all rules for a hook. Most of these commands are right most of the time, so blocking them would cost more than it saves. [`docs/failures`](../failures/README.md) has the mistakes that did lead to a guardrail here.

## Adding one

Add `cases/<name>.sh` with `bad()` and `good()`, and a row above. The top of [`prove.sh`](prove.sh) lists the settings. If the correct form is meant to fail, as with `curl -sf`, set `GOOD_RC`: otherwise a broken correct form would count as proof.
