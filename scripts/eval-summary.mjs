#!/usr/bin/env node
/**
 * Compares the two arms of `claude plugin eval` results and gates on the improvement.
 *
 * The command's own --threshold looks only at the score with the plugin. A plugin that makes answers
 * worse still passes it when the score stays high, so this looks at the difference instead.
 *
 * Usage: node scripts/eval-summary.mjs [--gate] <result.json>...
 * Prints a Markdown table. With --gate, exits 1 when a rule below fails.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** A case may score this much lower with the plugin before it counts as a loss. Few runs are noisy. */
const ALLOWED_LOSS = 0.1;
/** The mean difference over all cases must be higher than this. */
const REQUIRED_MEAN_DELTA = 0;

const mean = (values) => (values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length);
const round = (value) => (value === null ? null : Math.round(value * 1000) / 1000);
const countPassed = (runs, name) => runs.filter((r) => r.graders.some((g) => g.name === name && g.passed)).length;

function summarizeCase({ name, arms }) {
  const withRuns = arms.with ?? [];
  const withoutRuns = arms.without ?? [];
  const withScore = mean(withRuns.map((r) => r.score));
  const withoutScore = mean(withoutRuns.map((r) => r.score));
  const costWithout = mean(withoutRuns.map((r) => r.costUsd));
  const scored = [...new Set(withRuns.flatMap((r) => r.graders.filter((g) => g.scored).map((g) => g.name)))];
  return {
    name,
    runs: withRuns.length,
    with: round(withScore),
    without: round(withoutScore),
    delta: withScore === null || withoutScore === null ? null : round(withScore - withoutScore),
    skillUsed: countPassed(withRuns, 'skill-fired'),
    costRatio: costWithout ? round(mean(withRuns.map((r) => r.costUsd)) / costWithout) : null,
    graders: scored.map((g) => ({ name: g, with: countPassed(withRuns, g), without: countPassed(withoutRuns, g) })),
  };
}

/** Reduces one result document to the numbers worth keeping. */
export function summarize(result) {
  const runs = result.cases.flatMap((c) => [...(c.arms.with ?? []), ...(c.arms.without ?? [])]);
  return {
    startedAt: result.startedAt,
    claudeVersion: result.claudeVersion,
    partial: result.partial,
    costUsd: round(result.costUsd),
    failedRuns: runs.filter((r) => r.error).length,
    cases: result.cases.map(summarizeCase),
  };
}

/** Returns one message per broken rule; an empty array means the gate passes. */
export function gateProblems(summaries) {
  const cases = summaries.flatMap((s) => s.cases);
  const compared = cases.filter((c) => c.delta !== null);
  const failedRuns = summaries.reduce((sum, s) => sum + s.failedRuns, 0);
  const meanDelta = round(mean(compared.map((c) => c.delta)));
  return [
    ...(summaries.length === 0 || summaries.some((s) => s.cases.length === 0) ? ['a result has no cases'] : []),
    ...(summaries.some((s) => s.partial) ? ['the results are partial'] : []),
    ...(failedRuns > 0 ? [`${failedRuns} run(s) ended with an error`] : []),
    ...cases.filter((c) => c.delta === null).map((c) => `${c.name}: no baseline to compare with`),
    ...compared.filter((c) => c.delta < -ALLOWED_LOSS).map((c) => `${c.name}: worse with the plugin (${c.delta})`),
    ...(meanDelta !== null && meanDelta <= REQUIRED_MEAN_DELTA ? [`no improvement: mean difference ${meanDelta}`] : []),
  ];
}

function toMarkdown(summaries) {
  const signed = (value) => (value === null ? 'n/a' : `${value > 0 ? '+' : ''}${value.toFixed(2)}`);
  const cell = (value) => (value === null ? 'n/a' : value.toFixed(2));
  const rows = summaries
    .flatMap((s) => s.cases)
    .map((c) => `| \`${c.name}\` | ${cell(c.with)} | ${cell(c.without)} | ${signed(c.delta)} | ${c.skillUsed}/${c.runs} | ${cell(c.costRatio)}x |`);
  return ['| Case | With | Without | Difference | Skill used | Cost |', '|---|---|---|---|---|---|', ...rows].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const files = args.filter((a) => a !== '--gate');
  if (files.length === 0) {
    console.error('Usage: node scripts/eval-summary.mjs [--gate] <result.json>...');
    process.exit(2);
  }
  const summaries = files.map((file) => summarize(JSON.parse(readFileSync(file, 'utf-8'))));
  console.log(toMarkdown(summaries));
  const problems = args.includes('--gate') ? gateProblems(summaries) : [];
  if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s):\n${problems.join('\n')}`);
    process.exit(1);
  }
}
