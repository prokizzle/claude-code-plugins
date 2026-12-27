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

[`bash-guard`](../../plugins/agent-workflows/hooks/bash-guard.mjs) blocks an unquoted `*`, `?` or `[` in the word after `--include`, `--exclude` and `--glob`, and after `-g` for search tools such as `rg` and `fd`. It does not check `-g*.md` without a space, which zsh rejects loudly, or other options and plain arguments, where expansion is often wanted.

## What the guard got wrong

Up to version 1.1.1 it also blocked the form with an equals sign, which does not fail silently. With a `.ts` file in the current folder and another in `sub/`:

```console
$ zsh -c 'grep -rl --include=*.ts foo .'
zsh:1: no matches found: --include=*.ts
$ bash -c 'grep -rl --include=*.ts foo .'
./sub/b.ts
./a.ts
```

zsh prints an error, and bash gives the right answer. In a pipeline zsh can still exit 0, but the error is printed, also with `2>/dev/null` after `grep`.

I counted the guard's blocks in about two months of my own sessions: 368 of 394 were this form, and only about 6% were commands that can fail silently. So most blocks broke the rule that the guard is built on. Nothing showed it, because a high count of blocks looked like success.

Since version 1.2.0 the guard repairs this form and lets the command run. It puts a backslash before each glob character, because quotes around the whole value would stop `$DIR` and `{ts,tsx}` from working. I replayed 1,890 past commands that use these options: it changed 443, blocked 5 and left the rest alone. Every change only added backslashes, and each changed command still parsed in bash and zsh.

**Why it does not repair `-g *.md` too:** when several hooks rewrite the same command, Claude Code runs only the rewrite that finishes last. I tested this with two hooks and a delay in one of them, then in the other. So another hook can undo the repair. For `--include=*.ts` that brings back a clear error. For `-g *.md` it would run the wrong search, so that form stays blocked.

The reverse also happens: the repair can replace another hook's rewrite of that command.

## Regression test

In [`scripts/hooks.test.mjs`](../../scripts/hooks.test.mjs): "bash-guard blocks commands that fail silently", "bash-guard allows globs that the shell will not expand", "bash-guard escapes a glob after = and lets the command run" and "a rewritten command searches every matching file".
