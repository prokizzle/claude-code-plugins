/** The CI job must report on every pull request. See docs/failures/required-check-never-reported.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf-8');

test('the job is named ci', () => {
  assert.match(workflow, /^jobs:\n {2}ci:\n {4}name: ci$/m);
});

test('the workflow runs on every pull request', () => {
  assert.match(workflow, /^ {2}pull_request:\n(?! {4})/m);
  assert.doesNotMatch(workflow, /^\s*paths(?:-ignore)?:/m);
});
