/** Behavior of the two PreToolUse guards shipped with agent-workflows. Exit 2 blocks, 0 allows or rewrites. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const plugin = fileURLToPath(new URL('../plugins/agent-workflows/', import.meta.url));
const jjRepo = mkdtempSync(join(tmpdir(), 'jj-'));
mkdirSync(join(jjRepo, '.jj'));
mkdirSync(join(jjRepo, 'src'));
const gitRepo = mkdtempSync(join(tmpdir(), 'git-'));

function run(program, script, command, cwd) {
  const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command } });
  return spawnSync(program, [join(plugin, script)], { input, cwd, encoding: 'utf-8' }).status;
}
const jj = (command, cwd = jjRepo) => run('node', 'skills/jj-workflow/scripts/jj-guard.mjs', command, cwd);
const bash = (command) => run('sh', 'hooks/bash-guard.sh', command, gitRepo);

test('jj-guard blocks git writes, alone or inside a longer command', () => {
  const blocked = [
    'git add .',
    'git add . && git commit -m x && git push',
    'git status; git stash',
    'FOO=1 git rebase main',
    'git -c a.b=c commit -m x',
    '(git add a)',
    'git switch -c topic',
  ];
  for (const c of blocked) assert.equal(jj(c), 2, c);
});

test('jj-guard allows reads, text that mentions git, and the bypass', () => {
  const allowed = [
    'git status && git log',
    'git push',
    'jj commit -m "replace git add and git commit"',
    'jj commit -m "first line\ngit add is gone"',
    'grep -rn "git add" .',
    "cat > x <<'EOF'\ngit add .\nEOF",
    'JJ_GUARD=off git rebase main',
    'git submodule add url path',
  ];
  for (const c of allowed) assert.equal(jj(c), 0, c);
});

test('jj-guard finds the repository the command runs in', () => {
  assert.equal(jj('git add .', join(jjRepo, 'src')), 2);
  assert.equal(jj('git add .', gitRepo), 0);
  assert.equal(jj(`git -C ${jjRepo} add .`, gitRepo), 2);
  assert.equal(jj(`cd ${jjRepo} && git add .`, gitRepo), 2);
  assert.equal(jj(`git -C ${gitRepo} add .`, jjRepo), 0);
});

test('bash-guard blocks commands that fail silently', () => {
  const blocked = [
    'linear-cli issues list --filter state.type=backlog',
    'gh pr view 1 --json title,reviews',
    'rg foo -g *.md',
    'grep -rn --include=*.ts foo . && rg foo -g *.md',
    'rg foo --glob "*.ts" --glob *.md',
    'cd /tmp && FOO=1 rg foo --glob *.md | head',
    'if true; then gh -R o/r pr view 1 --json=reviews; fi',
    'R="$(gh pr view 1 --json reviews)"',
    'echo "$(echo ")"; gh pr view 1 --json reviews)"',
    "bash -c 'gh pr view 1 --json reviews'",
    "cat <<'EOF'\ntext\nEOF\ngh pr view 1 --json reviews",
    'gh pr view 1 \\\n  --json reviews',
    'rtk linear-cli issues list --filter="state.type=backlog"',
    'jq . <<< "$x"\ngh pr view 5 --json reviews',
    '(( a = 1 << 2 ))\ngh pr view 5 --json reviews',
    'gh pr list | xargs -I{} gh pr view {} --json reviews',
    'gh pr list | xargs -I {} gh pr view {} --json reviews',
    'echo 5 | xargs -n 1 gh pr view --json reviews',
    'gh pr -R o/r view 1 --json reviews',
    'rg x \\\n-g *.md',
    'gh pr view 1 2>&1 --json reviews',
    'timeout 30 gh pr view 5 --json reviews',
    'sudo -u me gh pr view 5 --json reviews',
    '{ gh pr view 5 --json reviews; }',
    'git commit -m "$(cat <<\'EOF\'\nfix: don\'t\nEOF\n)" && git push\ngh pr view 5 --json reviews',
    "R=$(\n# don't\nls)\ngh pr view 5 --json reviews",
    'R="`gh pr view 5 --json reviews`"',
    'R=`gh pr view 5 --json reviews`',
  ];
  for (const c of blocked) assert.equal(bash(c), 2, c);
});

test('bash-guard blocks an exit status that belongs to tail or head', () => {
  const blocked = [
    'npm test | tail -5; echo "exit=$?"',
    'npm test 2>&1 | tail -5\necho $?',
    'npm test |& tail -5; rc=$?; echo $rc',
    'npm test | head -5; exit $?',
    'npm test |\n  tail -5; [ $? -eq 0 ] && git push',
    'npm test | tail -5; if [ $? -ne 0 ]; then echo failed; fi',
    'npm test | grep -v warn | tail -5 > log # keep it short\necho $?',
    '(cd app && npm test | tail -5); echo $?',
    '(cd app && npm test) | tail -5; echo $?',
    'diff <(sort a) <(sort b) | head; echo $?',
    'for d in a b; do npm test | tail -1; echo "$d $?"; done',
    "bash -c 'npm test | tail -5; echo $?'",
    'echo "$(npm test | tail -5; echo $?)"',
  ];
  for (const c of blocked) assert.equal(bash(c), 2, c);
});

test('bash-guard allows an exit status that belongs to the right command', () => {
  const allowed = [
    'set -o pipefail; npm test | tail -5; echo $?',
    'set -euo pipefail\nnpm test | tail -5\necho $?',
    'setopt PIPE_FAIL; npm test | tail -5; echo $?',
    'npm test | tail -5; echo "${PIPESTATUS[0]}"',
    'npm test | tail -5; echo "tail=$? test=${pipestatus[1]}"',
    'npm test > log 2>&1; rc=$?; tail -5 log; echo $rc',
    'npm test > log; tail -5 log; echo $?',
    'npm test | grep -q passed; echo $?',
    'npm test | tail -5; npm run lint; echo $?',
    'false || tail -5 log; echo $?',
    'npm test | tail -5; echo \'$?\' "\\$?" \\$?',
    'npm test | tail -5; echo done',
    'git commit -m "npm test | tail -5; echo $? prints 0"',
    "cat > x.sh <<'EOF'\nnpm test | tail -5; echo $?\nEOF",
    'BASH_GUARD=off npm test | tail -5; echo $?',
  ];
  for (const c of allowed) assert.equal(bash(c), 0, c);
});

test('bash-guard allows globs that the shell will not expand', () => {
  const allowed = [
    'rg foo --glob "*.md"',
    'rg foo --glob="*.md"',
    'rg foo -g "!*.md" -g \'*.ts\'',
    'rg foo --glob \\*.md',
    'rg foo --glob "$PATTERN"',
    'gcc -g *.c -o app',
    'noglob rg foo -g *.md',
    'noglob rg foo --glob *.md',
  ];
  for (const c of allowed) assert.equal(bash(c), 0, c);
});

/** The tool input that bash-guard puts in place of the original, or null if it leaves the command alone. */
function rewrite(command, rest = {}) {
  const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command, ...rest } });
  const { status, stdout } = spawnSync('sh', [join(plugin, 'hooks/bash-guard.sh')], { input, encoding: 'utf-8' });
  assert.equal(status, 0, command);
  return stdout ? JSON.parse(stdout).hookSpecificOutput : null;
}

test('bash-guard escapes a glob after = and lets the command run', () => {
  const rewritten = [
    ['grep -rn --include=*.md foo .', 'grep -rn --include=\\*.md foo .'],
    ['grep -r --include=*.{ts,tsx} foo .', 'grep -r --include=\\*.{ts,tsx} foo .'],
    ['grep -r --include=*.ts --exclude=?[ab]*.ts foo *.md', 'grep -r --include=\\*.ts --exclude=\\?\\[ab]\\*.ts foo *.md'],
    ['rg --glob="$DIR"/*.ts foo', 'rg --glob="$DIR"/\\*.ts foo'],
    ['echo "é $(grep -r --include=*.ts foo .)"', 'echo "é $(grep -r --include=\\*.ts foo .)"'],
    ['X=`grep -r --include=*.ts foo .`', 'X=`grep -r --include=\\*.ts foo .`'],
    ["cat <<'EOF'\n--include=*.md\nEOF\ngrep --include=*.md x .", "cat <<'EOF'\n--include=*.md\nEOF\ngrep --include=\\*.md x ."],
  ];
  for (const [from, to] of rewritten) assert.equal(rewrite(from)?.updatedInput.command, to, from);
});

test('bash-guard keeps the other tool inputs and leaves the permission decision alone', () => {
  const output = rewrite('grep -r --include=*.ts foo .', { description: 'd', timeout: 5000 });
  assert.deepEqual(output, {
    hookEventName: 'PreToolUse',
    updatedInput: { command: 'grep -r --include=\\*.ts foo .', description: 'd', timeout: 5000 },
  });
});

test('bash-guard rewrites nothing that is quoted, bypassed or inside a script for another shell', () => {
  const unchanged = [
    "grep -r --include='*.ts' foo .",
    'grep -r --include=\\*.ts foo .',
    'noglob grep -r --include=*.ts foo .',
    'BASH_GUARD=off grep -r --include=*.ts foo .',
    "bash -c 'grep -r --include=*.ts foo .'",
    'grep -r --include=$* foo .',
    'git commit -m "use --include=*.ts"',
  ];
  for (const c of unchanged) assert.equal(rewrite(c), null, c);
});

test('a rewritten command searches every matching file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'glob-'));
  mkdirSync(join(dir, 'sub'));
  for (const file of ['a.ts', 'sub/b.ts', 'sub/c.md']) writeFileSync(join(dir, file), 'needle\n');
  const { command } = rewrite('grep -rl --include=*.ts needle . | sort').updatedInput;
  const shells = ['bash', 'zsh'].filter((shell) => spawnSync(shell, ['-c', ':']).status === 0);
  assert.ok(shells.length > 0);
  for (const shell of shells) {
    const { stdout } = spawnSync(shell, ['-c', command], { cwd: dir, encoding: 'utf-8' });
    assert.equal(stdout, './a.ts\n./sub/b.ts\n', shell);
  }
});

test('bash-guard allows text that only mentions a bad command', () => {
  const allowed = [
    'echo "never run gh pr view 1 --json reviews"',
    "git commit -m 'docs: rg --glob *.md is expanded by zsh'",
    'git commit -m "linear-cli --filter state.type=backlog returns nothing"',
    "cat > notes.md <<'EOF'\ngh pr view 1 --json reviews\nrg foo --glob *.md\nEOF",
    'ls # gh pr view 1 --json reviews',
    'gh pr view 1 --json title --jq ".title" && echo "--json reviews"',
    'git commit -m "$(cat <<\'EOF\'\nfix: guard\n\n1) Allow "rg -g *.md" in messages\nEOF\n)"',
    'git commit -m "$(cat <<\'EOF\'\nfix: don\'t block text\nEOF\n)" && gh pr create --title "Guard" --body "It blocked rg -g *.md in text"',
    "git commit -m $'Don\\'t use rg -g *.md'",
  ];
  for (const c of allowed) assert.equal(bash(c), 0, c);
});

test('bash-guard stays fast on long and deeply nested input', () => {
  const start = performance.now();
  assert.equal(bash(`echo ${'$('.repeat(5000)} rg -g '*.md'`), 0);
  assert.equal(bash(`echo "${'rg -g x '.repeat(20000)}"`), 0);
  assert.ok(performance.now() - start < 3000);
});

test('bash-guard has a bypass and fails open', () => {
  assert.equal(bash('BASH_GUARD=off gh pr view 1 --json reviews'), 0);
  const raw = (input) =>
    spawnSync('sh', [join(plugin, 'hooks/bash-guard.sh')], { input, encoding: 'utf-8' }).status;
  assert.equal(raw('gh pr view --json reviews, but not JSON'), 0);
  assert.equal(raw(''), 0);
  assert.equal(bash('echo "unterminated $(gh pr view 1'), 0);
});

test('bash-guard allows the recipes the skills document', () => {
  const allowed = [
    'T=$(gh pr view 1 --json commits --jq ".commits[-1]")\ngh api "repos/o/r/pulls/1/reviews"',
    'gh pr view 1 --json reviewDecision',
    'linear-cli issues get A-1 --output json | jq \'select(.state.type=="started")\'',
    "grep -rn --include='*.md' foo .",
  ];
  for (const c of allowed) assert.equal(bash(c), 0, c);
});
