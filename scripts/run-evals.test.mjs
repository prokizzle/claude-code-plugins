import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { nameSkill } from './run-evals.mjs';

test('nameSkill asks for the skill in the first tag and keeps the rest', () => {
  const file = '---\ntags: [audit]\nmax_turns: 5\n---\n\nCheck this.\n';
  assert.equal(nameSkill(file), '---\ntags: [audit]\nmax_turns: 5\n---\n\nUse the audit skill for this. Check this.\n');
});

test('nameSkill refuses a prompt without a skill tag', () => {
  assert.throws(() => nameSkill('---\nmax_turns: 5\n---\n\nCheck this.\n'), /no tags/);
});

test('every eval case names a skill that exists', () => {
  for (const plugin of ['agent-workflows', 'anti-slop']) {
    const root = new URL(`../plugins/${plugin}/`, import.meta.url);
    const skills = readdirSync(new URL('skills/', root));
    for (const name of readdirSync(new URL('evals/', root)).filter((n) => n !== 'results')) {
      const prompt = readFileSync(new URL(`evals/${name}/prompt.md`, root), 'utf-8');
      const [, skill] = nameSkill(prompt).match(/Use the ([\w-]+) skill/);
      assert.ok(skills.includes(skill), `${name}: ${skill}`);
      assert.ok(!prompt.split('---\n').at(-1).toLowerCase().includes(skill), `${name}: the prompt gives the skill away`);
    }
  }
});
