#!/usr/bin/env node

/**
 * PreToolUse hook: validates SKILL.md frontmatter on Write/Edit.
 *
 * The rules live in ./lib/skill-frontmatter.mjs so this hook and the CI check
 * (scripts/validate-skills.mjs) enforce the same thing. Exits 0 to allow, 2 to block
 * with the reasons on stderr.
 */

import { readFileSync } from 'fs';
import { validateSkillFrontmatter } from './lib/skill-frontmatter.mjs';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const toolInput = input.tool_input;

if (!(toolInput?.file_path || '').endsWith('SKILL.md')) process.exit(0);

// Write carries the whole file; Edit carries only the replacement, which may be body-only.
// validateSkillFrontmatter returns no issues when there is no frontmatter to judge.
const content = input.tool_name === 'Write' ? toolInput.content : toolInput.new_string;
if (!content) process.exit(0);

const issues = validateSkillFrontmatter(content);
if (issues.length > 0) {
  process.stderr.write(`SKILL.md frontmatter issues:\n${issues.map((i) => `  - ${i}`).join('\n')}\n`);
  process.exit(2);
}
process.exit(0);
