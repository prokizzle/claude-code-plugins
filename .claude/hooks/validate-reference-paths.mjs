#!/usr/bin/env node

/**
 * PostToolUse hook: skills point at heavy docs under references/ and templates/.
 * A path that no longer resolves fails silently at runtime — the skill just
 * reads nothing and carries on with less context than it thinks it has, which
 * is far harder to notice than a missing file.
 *
 * Warns (non-blocking) about paths in an edited .md that don't exist on disk.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname, sep } from 'path';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const filePath = input.tool_input?.file_path || '';

if (!filePath.endsWith('.md')) process.exit(0);
if (!filePath.includes(`${sep}plugins${sep}`)) process.exit(0);

// Plans, specs and release notes quote paths as they were when written. A path
// that has since moved is history, not a bug, so warning on them is noise.
const HISTORICAL = [`${sep}plans${sep}`, `${sep}specs${sep}`, `${sep}docs${sep}`];
if (HISTORICAL.some((p) => filePath.includes(p))) process.exit(0);
if (filePath.endsWith('RELEASE-NOTES.md') || filePath.endsWith('CHANGELOG.md')) process.exit(0);

let content;
try {
  content = readFileSync(filePath, 'utf-8');
} catch {
  process.exit(0);
}

// The plugin root is the directory holding .claude-plugin/, which is what
// ${CLAUDE_PLUGIN_ROOT} expands to at runtime.
function findPluginRoot(startDir) {
  let dir = startDir;
  for (let i = 0; i < 8; i++) {
    if (existsSync(resolve(dir, '.claude-plugin', 'plugin.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

const pluginRoot = findPluginRoot(dirname(filePath));
if (!pluginRoot) process.exit(0);

const missing = new Set();

// Style 1: ${CLAUDE_PLUGIN_ROOT}/references/foo.md — always plugin-root relative.
for (const m of content.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([A-Za-z0-9._/-]+)/g)) {
  const rel = m[1];
  if (!rel.includes('.')) continue; // a directory mention, not a file
  if (!existsSync(resolve(pluginRoot, rel))) missing.add(`\${CLAUDE_PLUGIN_ROOT}/${rel}`);
}

// Style 2: `references/foo.md` or `templates/foo.md` in backticks. Resolved
// against the plugin root first, then against the file's own directory —
// both spellings appear in these skills and both are legitimate.
for (const m of content.matchAll(/`((?:references|templates)\/[A-Za-z0-9._/-]+\.md)`/g)) {
  const rel = m[1];
  if (existsSync(resolve(pluginRoot, rel))) continue;
  if (existsSync(resolve(dirname(filePath), rel))) continue;
  missing.add(rel);
}

if (missing.size > 0) {
  process.stderr.write(
    `⚠ Reference paths in ${filePath.split(sep).slice(-2).join(sep)} do not resolve:\n` +
      [...missing].map((p) => `  - ${p}`).join('\n') +
      `\n  A skill reading a missing path gets nothing back and does not error.\n`
  );
}

process.exit(0);
