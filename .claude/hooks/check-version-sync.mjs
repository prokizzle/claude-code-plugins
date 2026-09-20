#!/usr/bin/env node

/**
 * PostToolUse hook: a plugin's version lives in two places — its own
 * plugin.json and its entry in the root marketplace.json. Claude Code reads
 * the marketplace entry, so a bump applied to only one of them ships the old
 * version while the repo claims the new one.
 *
 * Fires on an edit to either file and warns (non-blocking) when they disagree.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const filePath = input.tool_input?.file_path || '';

const isPluginJson = filePath.includes('.claude-plugin') && filePath.endsWith('plugin.json');
const isMarketplace = filePath.endsWith('marketplace.json');
if (!isPluginJson && !isMarketplace) process.exit(0);

// Walk up for the root marketplace.json. Start at the file's own directory so a
// marketplace.json edit finds itself rather than a marketplace above it.
function findMarketplace(startDir) {
  let dir = startDir;
  for (let i = 0; i < 6; i++) {
    const candidate = resolve(dir, '.claude-plugin', 'marketplace.json');
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function read(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return null; // Mid-edit invalid JSON is not this hook's business.
  }
}

const marketplacePath = findMarketplace(dirname(resolve(filePath, '..')));
if (!marketplacePath) process.exit(0);

const marketplace = read(marketplacePath);
if (!marketplace) process.exit(0);

const repoRoot = dirname(dirname(marketplacePath));

// A marketplace edit can desync any plugin, so check them all. A plugin.json
// edit only needs its own entry — but checking everything costs nothing here
// and catches a bump left half-applied by an earlier edit.
const mismatches = [];
for (const entry of marketplace.plugins || []) {
  const source = entry.source || `./plugins/${entry.name}`;
  const pluginJson = resolve(repoRoot, source, '.claude-plugin', 'plugin.json');
  if (!existsSync(pluginJson)) {
    mismatches.push(`${entry.name}: listed in marketplace.json but ${source} has no plugin.json`);
    continue;
  }
  const plugin = read(pluginJson);
  if (!plugin) continue;
  if (plugin.version !== entry.version) {
    mismatches.push(
      `${entry.name}: plugin.json ${plugin.version} vs marketplace.json ${entry.version}`
    );
  }
}

if (mismatches.length > 0) {
  process.stderr.write(
    `⚠ Version drift between plugin.json and marketplace.json:\n` +
      mismatches.map((m) => `  - ${m}`).join('\n') +
      `\n  Claude Code installs the marketplace.json version.\n`
  );
}

process.exit(0);
