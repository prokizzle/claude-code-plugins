/**
 * Edge cases for the shared SKILL.md frontmatter rules.
 *
 * Every case here came out of review on the PR that introduced the module, which is the
 * argument for pinning them: they are the ones already proven easy to get wrong.
 *
 * Run: node --test 'scripts/*.test.mjs'
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { unquoteScalar, validateSkillFrontmatter } from '../.claude/hooks/lib/skill-frontmatter.mjs';

const DQ = '"';
const SQ = "'";
const BS = '\\';

test('strips a plain quoted scalar', () => {
  assert.equal(unquoteScalar(`${DQ}Use when x${DQ}`), 'Use when x');
});

test('drops a YAML inline comment after a quoted scalar', () => {
  // The original bug: an endsWith() test left the comment attached, so the prefix check
  // compared `"Use when x"  # trigger` and rejected a legal description.
  assert.equal(unquoteScalar(`${DQ}Use when x${DQ}  # trigger`), 'Use when x');
  assert.equal(unquoteScalar(`${SQ}Use when x${SQ} # c`), 'Use when x');
});

test('unescapes a doubled quote inside a single-quoted scalar', () => {
  // '' is YAML's escape for a literal quote, so the value is `it's`, not `it''s`.
  assert.equal(unquoteScalar(`${SQ}Use when it${SQ}${SQ}s x${SQ}`), `Use when it${SQ}s x`);
});

test('treats a backslash-escaped quote as literal, not as the terminator', () => {
  // Without this the scan stops at the escaped quote, finds real text rather than a comment
  // after it, bails, and returns a still-quoted value — which then fails the prefix check
  // and rejects a valid description.
  const inner = `Use when ${BS}${DQ}q${BS}${DQ} x`;
  assert.equal(unquoteScalar(`${DQ}${inner}${DQ}`), inner);
  assert.equal(unquoteScalar(`${DQ}${inner}${DQ}  # c`), inner);
});

test('leaves an unquoted, unterminated, or mid-text quote alone', () => {
  assert.equal(unquoteScalar('Use when x'), 'Use when x');
  assert.equal(unquoteScalar(`${DQ}Use when unterminated`), `${DQ}Use when unterminated`);
  // A quote with ordinary text after it was never a quoted scalar to begin with.
  assert.equal(unquoteScalar(`${DQ}Use${DQ} when x`), `${DQ}Use${DQ} when x`);
});

test('a description with an inline comment passes end to end', () => {
  const skill = `---\nname: x\ndescription: ${DQ}Use when doing x${DQ}  # trigger\n---\nbody\n`;
  assert.deepEqual(validateSkillFrontmatter(skill, { requireFrontmatter: true }), []);
});

test('missing frontmatter is tolerated for the hook and rejected for CI', () => {
  // The hook sees one Edit at a time and a body-only edit legitimately has none. CI sees
  // whole files, where absence is exactly what the contract forbids.
  assert.deepEqual(validateSkillFrontmatter('# body only\n'), []);
  assert.equal(validateSkillFrontmatter('# body only\n', { requireFrontmatter: true }).length, 1);
});

test('the three original rules still fire', () => {
  const bad = `---\nname: x\nversion: 1\ndescription: Handles stuff\n---\n`;
  const issues = validateSkillFrontmatter(bad, { requireFrontmatter: true });
  assert.ok(issues.some((i) => i.includes('Disallowed frontmatter field')));
  assert.ok(issues.some((i) => i.includes('must start with')));

  const long = `---\nname: x\ndescription: Use when ${'x'.repeat(1100)}\n---\n`;
  assert.ok(validateSkillFrontmatter(long).some((i) => i.includes('exceeds 1024')));
});
