import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DENYLIST_ENV, denylistHits, loadDenylist, parseDenylist } from './brand-denylist.mjs';
import { checkSkillDir } from './check-skills.mjs';

const scratch = () => mkdtempSync(join(tmpdir(), 'denylist-'));

test('parses one name per line and skips blanks and comments', () => {
  assert.deepEqual(parseDenylist('# private\nAcme Corp\n\n  widget-co  \r\n#x\n'), ['acme corp', 'widget-co']);
  assert.deepEqual(parseDenylist(undefined), []);
});

test('loads from the environment before the file', () => {
  const file = join(scratch(), '.brand-denylist');
  writeFileSync(file, 'from-file\n');
  assert.deepEqual(loadDenylist({ env: { [DENYLIST_ENV]: 'from-env' }, file }), ['from-env']);
  assert.deepEqual(loadDenylist({ env: { [DENYLIST_ENV]: '  ' }, file }), ['from-file']);
  assert.deepEqual(loadDenylist({ env: {}, file }), ['from-file']);
});

test('is empty when neither the environment nor the file is set', () => {
  assert.deepEqual(loadDenylist({ env: {}, file: join(scratch(), 'missing') }), []);
  assert.deepEqual(loadDenylist({ env: {} }), []);
});

test('reports entry numbers, ignoring case', () => {
  assert.deepEqual(denylistHits('Built for ACME Corp and others.', ['widget-co', 'acme corp']), [2]);
  assert.deepEqual(denylistHits('nothing here', ['acme corp']), []);
  assert.deepEqual(denylistHits('anything', []), []);
});

test('check-skills reports a denylisted name by entry number only', () => {
  const dir = scratch();
  writeFileSync(join(dir, 'SKILL.md'), 'Made for Acme Corp.');
  assert.deepEqual(checkSkillDir(dir), []);
  const issues = checkSkillDir(dir, { denylist: ['widget-co', 'acme corp'] });
  assert.equal(issues.length, 1);
  assert.match(issues[0], /entry 2 of the private brand denylist/);
  assert.doesNotMatch(issues[0], /acme/i);
});
