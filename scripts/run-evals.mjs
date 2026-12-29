#!/usr/bin/env node
/**
 * Runs the eval suites of both plugins, each case with and without the plugin.
 *
 * Usage: node scripts/run-evals.mjs [--named] [--runs <n>] [--out <folder>]
 *
 * As written, the prompts never name a skill, so they also measure whether Claude picks it by itself.
 * With --named, each prompt starts by asking for its skill, the way README.md tells people to. That
 * variant is made in a temporary copy, so every case has one source.
 *
 * Runs on your account and costs money. It also runs each case's fixture.sh as you.
 */
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const PLUGINS = ['agent-workflows', 'anti-slop', 'launch-different'];
const MODEL = 'claude-sonnet-5-6';
/** Haiku misread several rubrics: it failed replies that met them word for word. */
const JUDGE_MODEL = 'claude-sonnet-5-6';
const MAX_COST_USD = '15';
const CONCURRENCY = '4';
const root = fileURLToPath(new URL('..', import.meta.url));

/** Puts a request for the case's skill, named by its first tag, in front of the prompt. */
export function nameSkill(promptFile) {
  const [, header, skill, body] = promptFile.match(/^(---\n[\s\S]*?tags: \[([\w-]+)[\s\S]*?\n---\n+)([\s\S]*)$/) ?? [];
  if (!skill) throw new Error('prompt.md has no tags: [<skill>] in its frontmatter');
  return `${header}Use the ${skill} skill for this. ${body}`;
}

function copyWithNamedSkills(plugin) {
  const copy = join(mkdtempSync(join(tmpdir(), 'evals-')), plugin);
  cpSync(join(root, 'plugins', plugin), copy, { recursive: true });
  for (const name of readdirSync(join(copy, 'evals')).filter((n) => n !== 'results')) {
    const file = join(copy, 'evals', name, 'prompt.md');
    writeFileSync(file, nameSkill(readFileSync(file, 'utf-8')));
  }
  return copy;
}

function runSuite(plugin, { named, runs, out }) {
  const cwd = named ? copyWithNamedSkills(plugin) : join(root, 'plugins', plugin);
  const result = join(out, `${plugin}.json`);
  if (existsSync(result)) throw new Error(`${result} exists. Choose another --out folder.`);
  const args = [
    'plugin', 'eval', '.', '--runs', runs, '--concurrency', CONCURRENCY,
    '--model', MODEL, '--judge-model', JUDGE_MODEL, '--max-cost-usd', MAX_COST_USD,
    '--scaffold', '--trust-plugin', '--no-publish', '--json', result, '--output-dir', join(out, plugin),
  ];
  return new Promise((done, fail) => {
    // The exit code says only whether a score is below the threshold. eval-summary.mjs is the gate.
    spawn('claude', args, { cwd, stdio: 'inherit' }).on('error', fail).on('close', () => {
      if (existsSync(result)) done(result);
      else fail(new Error(`${plugin}: the eval run wrote no result`));
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: { named: { type: 'boolean', default: false }, runs: { type: 'string', default: '5' }, out: { type: 'string' } },
  });
  const out = resolve(values.out ?? mkdtempSync(join(tmpdir(), 'eval-results-')));
  mkdirSync(out, { recursive: true });
  const results = await Promise.all(PLUGINS.map((plugin) => runSuite(plugin, { ...values, out })));
  console.log(`\nCompare the arms:\nnode scripts/eval-summary.mjs --gate ${results.join(' ')}`);
}
