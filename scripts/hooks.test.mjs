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
  ];
  for (const c of blocked) assert.equal(bash(c), 2, c);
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
