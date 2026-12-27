/** Behavior of the two PreToolUse guards shipped with agent-workflows. Exit 2 blocks, 0 allows. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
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
    'grep -rn --include=*.md foo .',
    'rg foo -g *.md',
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
