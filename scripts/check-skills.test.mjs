import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkRepository, checkSkillDir } from './check-skills.mjs';
import { checkManifest, syncShared } from './sync-shared.mjs';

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

test('reports third-party MCP servers but allows the author\'s own', () => {
  const own = 'Use the thinking-graph MCP server, or `kg_search` from knowledge-graph. Sentry and Vercel have CLIs.';
  assert.deepEqual(checkSkillDir(tree({ 'SKILL.md': own })), []);
  for (const other of ['With Context7, look it up.', 'Use the Sentry MCP server.', 'Call mcp__foo__bar.']) {
    assert.match(checkSkillDir(tree({ 'SKILL.md': other })).join('\n'), /third-party MCP server/, other);
  }
});

test('reports reference files nothing links to', () => {
  const dir = tree({ 'SKILL.md': 'Nothing here.', 'references/lost.md': 'x' });
  assert.match(checkSkillDir(dir).join('\n'), /lost\.md.*never linked/);
});

test('ignores web links and placeholder paths', () => {
  const dir = tree({
    'SKILL.md': '[d](https://example.com/x.md) and `references/platforms/<platform>.md`',
    'references/platforms/web.md': 'x',
  });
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

test('reports missing files with any extension, with ./, and in plugin folders', () => {
  const dir = tree({ 'SKILL.md': 'Use `references/a.yaml`, `./references/b.md` and `hooks/guard.sh`.' });
  const issues = checkSkillDir(dir).join('\n');
  for (const path of ['references/a.yaml', 'references/b.md', 'hooks/guard.sh']) assert.ok(issues.includes(path), path);
});

test('reports broken links in every Markdown link form', () => {
  const dir = tree({
    'SKILL.md': '[a](references/a.md "Title") [b](<references/b.md>) [c][ref] [d](references/noext)\n\n[ref]: references/c.md',
  });
  const issues = checkSkillDir(dir).join('\n');
  for (const path of ['a.md', 'b.md', 'c.md', 'noext']) assert.ok(issues.includes(`references/${path}`), path);
});

test('reports an anchor that matches no heading', () => {
  const dir = tree({
    'SKILL.md': '[ok](references/a.md#step-1-do-it) [bad](references/a.md#nope)',
    'references/a.md': '# Step 1: Do it',
  });
  const issues = checkSkillDir(dir);
  assert.equal(issues.length, 1);
  assert.match(issues[0], /#nope/);
});

test('reports files that only link to each other', () => {
  const dir = tree({ 'SKILL.md': 'x', 'references/a.md': '[b](b.md)', 'references/b.md': '[a](a.md)' });
  assert.equal(checkSkillDir(dir).filter((i) => i.includes('never linked')).length, 2);
});

test('reports a templated path that matches no file', () => {
  const dir = tree({ 'SKILL.md': 'Read `references/platforms/<platform>.md`.' });
  assert.match(checkSkillDir(dir).join('\n'), /matches no file/);
});

test('checks scripts as well as Markdown', () => {
  const dir = tree({ 'SKILL.md': 'Run `scripts/x.sh`.', 'scripts/x.sh': 'source "$CLAUDE_PLUGIN_ROOT/lib.sh"; . ../lib.sh' });
  const issues = checkSkillDir(dir).join('\n');
  assert.match(issues, /CLAUDE_PLUGIN_ROOT/);
  assert.match(issues, /leaves the skill folder/);
});

test('fails with no skills, without SKILL.md, or when the README is out of date', () => {
  assert.match(checkRepository(tree({ 'README.md': '', 'plugins/p/x': '' })).join('\n'), /no skills/);
  const root = tree({
    'README.md': '[`gone`](plugins/p/skills/gone/SKILL.md)',
    'plugins/p/skills/listed/SKILL.md': 'x',
    'plugins/p/skills/empty/notes.md': 'x',
  });
  const issues = checkRepository(root).join('\n');
  assert.match(issues, /empty.*no SKILL\.md/);
  assert.match(issues, /listed.*not in README/);
  assert.match(issues, /gone.*does not exist/);
});

test('reports unlisted shared files, unknown skills and unlisted copies', () => {
  const root = tree({
    'shared/a.md': 'a',
    'shared/orphan.md': 'o',
    'shared/manifest.json': JSON.stringify({ 'a.md': ['plugins/p/skills/typo'] }),
    'plugins/p/skills/s/SKILL.md': 'x',
    'plugins/p/skills/s/references/a.md': 'old',
  });
  const issues = checkManifest({ root }).join('\n');
  assert.match(issues, /orphan\.md/);
  assert.match(issues, /typo/);
  assert.match(issues, /skills\/s\/references\/a\.md/);
});
