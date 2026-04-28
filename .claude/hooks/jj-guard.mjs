#!/usr/bin/env node

/**
 * PreToolUse hook: intercepts git write commands in jj-managed repos.
 *
 * When jj is co-located with git, direct git write operations (add, commit,
 * stash, rebase) can cause sync issues. This hook detects them and suggests
 * jj equivalents.
 *
 * Read-only git operations (status, diff, log, show) are allowed.
 * Git operations with no jj equivalent (submodule, push) are allowed.
 *
 * Reads tool input from stdin (JSON with tool_name, tool_input).
 * Exits 0 to allow, exits 2 to block with message on stderr.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { execSync } from 'child_process';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));

// Only intercept Bash tool calls
if (input.tool_name !== 'Bash') {
  process.exit(0);
}

const command = (input.tool_input?.command || '').trim();

// Only intercept git commands
if (!command.match(/\bgit\s/)) {
  process.exit(0);
}

// Check if this is a jj-managed repo (look for .jj/ directory)
const cwd = process.cwd();
if (!existsSync(resolve(cwd, '.jj'))) {
  process.exit(0);
}

// Git write commands that should use jj instead
const gitWritePatterns = [
  { pattern: /\bgit\s+add\b/, jjEquivalent: 'jj tracks all changes automatically — no staging needed. Use `jj commit -m "..."` to commit, or `jj split` to select specific changes.' },
  { pattern: /\bgit\s+commit\b/, jjEquivalent: 'Use `jj commit -m "type: description"` instead. No staging needed — jj commits all working copy changes.' },
  { pattern: /\bgit\s+stash\b/, jjEquivalent: 'Use `jj new` to start a fresh change (current work is preserved as a commit). Use `jj edit <change-id>` to go back.' },
  { pattern: /\bgit\s+rebase\b/, jjEquivalent: 'jj rebases descendants automatically. Use `jj rebase -d <destination>` only for manual rebase targets.' },
  { pattern: /\bgit\s+merge\b/, jjEquivalent: 'Use `jj new <change1> <change2>` to create a merge commit.' },
  { pattern: /\bgit\s+checkout\s+-b\b/, jjEquivalent: 'Use `jj new` to start a new change, then `jj bookmark create <name>` if you need a named branch.' },
  { pattern: /\bgit\s+reset\b/, jjEquivalent: 'Use `jj restore` to restore files, or `jj abandon` to discard a change entirely.' },
  { pattern: /\bgit\s+cherry-pick\b/, jjEquivalent: 'Use `jj duplicate <change-id>` to copy a change.' },
];

// Git read commands and allowed operations — let these through
const gitAllowedPatterns = [
  /\bgit\s+status\b/,
  /\bgit\s+diff\b/,
  /\bgit\s+log\b/,
  /\bgit\s+show\b/,
  /\bgit\s+blame\b/,
  /\bgit\s+ls-files\b/,
  /\bgit\s+rev-parse\b/,
  /\bgit\s+branch\b(?!\s+-[dD])/,
  /\bgit\s+remote\b/,
  /\bgit\s+submodule\b/,
  /\bgit\s+push\b/,
  /\bgit\s+pull\b/,
  /\bgit\s+fetch\b/,
  /\bgit\s+clone\b/,
  /\bgit\s+config\b/,
  /\bgit\s+tag\b/,
  /\bgit\s+check-ignore\b/,
  /\bgit\s+ls-tree\b/,
];

// Check allowed patterns first
for (const allowed of gitAllowedPatterns) {
  if (allowed.test(command)) {
    process.exit(0);
  }
}

// Submodule pointer escape hatch — jj cannot record gitlink updates, so
// `git add <submodule-path>` and the corresponding `git commit` MUST go
// through git directly. Allow them when scoped to .gitmodules and submodule
// paths only; refuse to widen if a non-submodule path slips into the same
// commit (which would silently bypass jj for normal files).
function getSubmodulePaths() {
  try {
    const content = readFileSync(resolve(cwd, '.gitmodules'), 'utf-8');
    return content.split('\n')
      .map(l => l.match(/^\s*path\s*=\s*(.+)$/))
      .filter(Boolean)
      .map(m => m[1].trim());
  } catch {
    return [];
  }
}

function isSubmoduleScopedAdd(cmd) {
  const m = cmd.match(/^\s*git\s+add\s+(.+)$/);
  if (!m) return false;
  const paths = m[1].split(/\s+/).filter(t => t && !t.startsWith('-'));
  if (paths.length === 0) return false;
  const allowed = new Set(['.gitmodules', ...getSubmodulePaths()]);
  return paths.every(p => allowed.has(p));
}

function isSubmoduleScopedCommit(cmd) {
  if (!/^\s*git\s+commit\b/.test(cmd)) return false;
  try {
    const staged = execSync('git diff --cached --name-only', {
      cwd, encoding: 'utf-8',
    }).split('\n').map(s => s.trim()).filter(Boolean);
    if (staged.length === 0) return false;
    const allowed = new Set(['.gitmodules', ...getSubmodulePaths()]);
    return staged.every(p => allowed.has(p));
  } catch {
    return false;
  }
}

if (isSubmoduleScopedAdd(command) || isSubmoduleScopedCommit(command)) {
  process.exit(0);
}

// Check write patterns
for (const { pattern, jjEquivalent } of gitWritePatterns) {
  if (pattern.test(command)) {
    process.stderr.write(
      `jj-guard: This repo uses jj (Jujutsu) co-located with git.\n\n` +
      `Detected: \`${command.substring(0, 80)}\`\n\n` +
      `jj equivalent: ${jjEquivalent}\n\n` +
      `If you must use git directly, run \`jj git import\` afterward to sync jj's state.`
    );
    process.exit(2);
  }
}

// Unknown git command — allow but don't block
process.exit(0);
