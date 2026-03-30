#!/usr/bin/env node

/**
 * PostToolUse hook: after creating/editing a plugin.json, check that
 * the plugin is registered in .claude-plugin/marketplace.json.
 *
 * Reads tool result from stdin. Outputs a warning (non-blocking) if
 * the plugin isn't registered.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname, basename } from 'path';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const toolName = input.tool_name;
const toolInput = input.tool_input;

const filePath = toolInput?.file_path || '';
if (!filePath.includes('plugin.json') || !filePath.includes('.claude-plugin')) {
  process.exit(0);
}

// Extract plugin directory name
// Path like: plugins/<name>/.claude-plugin/plugin.json
const parts = filePath.split('/');
const pluginIdx = parts.indexOf('plugins');
if (pluginIdx === -1 || pluginIdx + 1 >= parts.length) {
  process.exit(0);
}
const pluginName = parts[pluginIdx + 1];

// Find marketplace.json relative to the repo root
// Walk up from the plugin.json to find .claude-plugin/marketplace.json at repo root
let dir = dirname(filePath);
let marketplacePath = null;
for (let i = 0; i < 5; i++) {
  dir = dirname(dir);
  const candidate = resolve(dir, '.claude-plugin', 'marketplace.json');
  if (existsSync(candidate)) {
    marketplacePath = candidate;
    break;
  }
}

if (!marketplacePath) {
  process.exit(0);
}

try {
  const marketplace = JSON.parse(readFileSync(marketplacePath, 'utf-8'));
  const registered = (marketplace.plugins || []).some(
    p => p.name === pluginName || p.path?.includes(pluginName)
  );

  if (!registered) {
    process.stderr.write(
      `⚠ Plugin "${pluginName}" is NOT registered in marketplace.json!\n` +
      `  Add it to .claude-plugin/marketplace.json or it won't appear in Claude Code.\n`
    );
  }
} catch {
  // Non-fatal — don't block on parse errors
}

process.exit(0);
