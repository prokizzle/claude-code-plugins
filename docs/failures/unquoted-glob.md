# A glob that shrank to one file

## Failure

An agent searched with `rg <text> -g *.md`. The shell expanded `*.md` before `rg` started. One file in the current folder matched, so `rg` searched only that file name. The result looked complete and was not.

## Reproduction

In zsh, with `README.md` and `docs/a.md` that both contain `needle`:

```console
$ rg -l needle -g *.md .
./README.md
$ rg -l needle -g '*.md' .
./docs/a.md
./README.md
```

Both exit 0. When no file in the current folder matches, zsh stops with `no matches found: *.md`. That failure is loud, unless a later command in the same line hides it.

## Guardrail

[`bash-guard`](../../plugins/agent-workflows/hooks/bash-guard.mjs) blocks an unquoted `*`, `?` or `[` in the value of `--include`, `--exclude` and `--glob`, and after `-g` for search tools such as `rg` and `fd`. It does not check `-g*.md` without a space, which zsh rejects loudly, or other options and plain arguments, where expansion is often wanted.

## Regression test

"bash-guard blocks commands that fail silently" and "bash-guard allows globs that the shell will not expand" in [`scripts/hooks.test.mjs`](../../scripts/hooks.test.mjs).
