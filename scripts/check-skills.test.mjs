import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkSkillDir } from './check-skills.mjs';
import { syncShared } from './sync-shared.mjs';

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'skills-'));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

test('accepts a skill whose references exist', () => {
  const dir = tree({ 'SKILL.md': 'Read `references/a.md`.', 'references/a.md': 'See [b](b.md).', 'references/b.md': 'ok' });
  assert.deepEqual(checkSkillDir(dir), []);
});

test('reports a missing reference written as code or as a link', () => {
  const dir = tree({ 'SKILL.md': 'Read `references/a.md` and [b](references/b.md#part).' });
  const issues = checkSkillDir(dir).join('\n');
  assert.match(issues, /references\/a\.md/);
  assert.match(issues, /references\/b\.md/);
});

test('reports plugin-root paths and paths that leave the folder', () => {
  const dir = tree({ 'SKILL.md': 'Run `${CLAUDE_PLUGIN_ROOT}/scripts/x.sh` and read [x](../other/SKILL.md).' });
  const issues = checkSkillDir(dir).join('\n');
  assert.match(issues, /CLAUDE_PLUGIN_ROOT/);
  assert.match(issues, /leaves the skill folder/);
});

test('reports removed names but allows the npm scope', () => {
  const dir = tree({ 'SKILL.md': 'Use premium-core, then `npx -y @feelingmindful/thinking-graph`.' });
  const issues = checkSkillDir(dir);
  assert.equal(issues.length, 1);
  assert.match(issues[0], /premium-core/);
});

test('reports reference files nothing links to', () => {
  const dir = tree({ 'SKILL.md': 'Nothing here.', 'references/lost.md': 'x' });
  assert.match(checkSkillDir(dir).join('\n'), /lost\.md.*never linked/);
});

test('ignores web links and placeholder paths', () => {
  const dir = tree({ 'SKILL.md': '[d](https://example.com/x.md) and `references/platforms/<platform>.md`' });
  assert.deepEqual(checkSkillDir(dir), []);
});

test('check mode names a stale copy, and syncing fixes it', () => {
  const root = tree({
    'shared/a.md': 'new',
    'shared/manifest.json': JSON.stringify({ 'a.md': ['plugins/p/skills/s'] }),
    'plugins/p/skills/s/references/a.md': 'old',
  });
  assert.match(syncShared({ root, check: true }).join('\n'), /plugins\/p\/skills\/s\/references\/a\.md/);
  syncShared({ root, check: false });
  assert.equal(readFileSync(join(root, 'plugins/p/skills/s/references/a.md'), 'utf-8'), 'new');
  assert.deepEqual(syncShared({ root, check: true }), []);
});
