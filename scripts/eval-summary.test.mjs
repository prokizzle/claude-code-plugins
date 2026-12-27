import test from 'node:test';
import assert from 'node:assert/strict';
import { gateProblems, summarize } from './eval-summary.mjs';

const run = (score, fired = true) => ({
  score,
  error: null,
  costUsd: 0.1,
  graders: [
    { name: 'finds-it', passed: score === 1, scored: true },
    { name: 'skill-fired', passed: fired, scored: false },
  ],
});
const result = (scoresWith, scoresWithout, extra = {}) => ({
  partial: false,
  claudeVersion: '2.1.358',
  startedAt: '2026-12-25T00:00:00Z',
  costUsd: 1,
  cases: [{ name: 'a-case', arms: { with: scoresWith.map((s) => run(s)), without: scoresWithout.map((s) => run(s, false)) } }],
  ...extra,
});

test('summarize reports both arms, the difference and how often the skill was used', () => {
  const [row] = summarize(result([1, 1], [1, 0])).cases;
  assert.deepEqual(row, {
    name: 'a-case',
    runs: 2,
    with: 1,
    without: 0.5,
    delta: 0.5,
    skillUsed: 2,
    costRatio: 1,
    graders: [{ name: 'finds-it', with: 2, without: 1 }],
  });
});

test('the gate passes an improvement and a tie', () => {
  assert.deepEqual(gateProblems([summarize(result([1, 1], [0, 0]))]), []);
  assert.deepEqual(gateProblems([summarize(result([1, 1], [1, 1])), summarize(result([1, 1], [0, 1]))]), []);
});

test('the gate fails a case that the plugin makes worse, even with a high score', () => {
  const summary = summarize(result([0.8, 0.8], [1, 1]));
  assert.match(gateProblems([summary]).join('\n'), /a-case.*worse/);
});

test('the gate fails when there is nothing to compare', () => {
  assert.match(gateProblems([]).join('\n'), /no cases/);
  const empty = summarize({ ...result([], []), cases: [] });
  assert.match(gateProblems([empty, summarize(result([1], [0]))]).join('\n'), /no cases/);
});

test('rounding errors do not count as an improvement', () => {
  const cases = [0.1, 0.2, -0.1, -0.1, -0.1].map((delta, i) => ({ name: `case-${i}`, delta }));
  assert.match(gateProblems([{ partial: false, failedRuns: 0, cases }]).join('\n'), /no improvement/);
});

test('the gate fails when no case improves', () => {
  assert.match(gateProblems([summarize(result([1], [1]))]).join('\n'), /no improvement/);
});

test('the gate fails on partial results, run errors and a missing baseline', () => {
  assert.match(gateProblems([summarize(result([1], [0], { partial: true }))]).join('\n'), /partial/);
  assert.match(gateProblems([summarize(result([1], []))]).join('\n'), /no baseline/);
  const failed = result([1], [0]);
  const broken = { ...failed, cases: [{ ...failed.cases[0], arms: { with: [run(1)], without: [{ ...run(0), error: 'API error' }] } }] };
  assert.match(gateProblems([summarize(broken)]).join('\n'), /1 run.*error/);
});
