#!/usr/bin/env node

/**
 * PostToolUse hook: warns (non-blocking) when an edited skill no longer works on its own,
 * or when the edited file is a generated copy of something in shared/.
 */

import { existsSync, readFileSync } from 'fs';
import { dirname, join, relative, sep } from 'path';
import { checkSkillDir } from '../../scripts/check-skills.mjs';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const filePath = input.tool_input?.file_path || '';
if (!filePath.endsWith('.md') || !filePath.includes(`${sep}plugins${sep}`)) process.exit(0);

function findSkillDir(start) {
  for (let dir = start; dir !== dirname(dir); dir = dirname(dir)) {
    if (existsSync(join(dir, 'SKILL.md'))) return dir;
  }
  return null;
}

const skillDir = findSkillDir(dirname(filePath));
if (!skillDir) process.exit(0);

const root = new URL('../..', import.meta.url).pathname;
const manifest = JSON.parse(readFileSync(join(root, 'shared/manifest.json'), 'utf-8'));
const shared = relative(join(skillDir, 'references'), filePath);
const isCopy = (manifest[shared] ?? []).includes(relative(root, skillDir));

const warnings = [
  ...(isCopy ? [`generated copy: edit shared/${shared}, then run node scripts/sync-shared.mjs`] : []),
  ...checkSkillDir(skillDir),
];
if (warnings.length > 0) process.stderr.write(`⚠ ${relative(root, skillDir)}\n${warnings.map((w) => `  - ${w}`).join('\n')}\n`);
process.exit(0);
