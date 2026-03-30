#!/usr/bin/env node

/**
 * PreToolUse hook: validates SKILL.md frontmatter on Write/Edit.
 *
 * Rules (from CLAUDE.md):
 * - Only `name` and `description` fields allowed
 * - Max 1024 chars total frontmatter
 * - `description` must start with "Use when"
 *
 * Reads tool input from stdin (JSON with tool_name, tool_input).
 * Exits 0 to allow, exits 2 to block with message on stderr.
 */

import { readFileSync } from 'fs';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const toolName = input.tool_name;
const toolInput = input.tool_input;

// Only check Write/Edit targeting SKILL.md files
const filePath = toolInput?.file_path || '';
if (!filePath.endsWith('SKILL.md')) {
  process.exit(0);
}

// For Edit, check if new_string contains frontmatter
// For Write, check content
const content = toolName === 'Write' ? toolInput.content : toolInput.new_string;
if (!content) {
  process.exit(0);
}

// Extract frontmatter if present
const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
if (!fmMatch) {
  // No frontmatter in this edit — might be editing body only
  process.exit(0);
}

const frontmatter = fmMatch[1];
const lines = frontmatter.split('\n').filter(l => l.trim());

// Check for disallowed fields
const allowedKeys = new Set(['name', 'description']);
const issues = [];

for (const line of lines) {
  const keyMatch = line.match(/^(\w[\w-]*):/);
  if (keyMatch && !allowedKeys.has(keyMatch[1])) {
    issues.push(`Disallowed frontmatter field: "${keyMatch[1]}". Only "name" and "description" are allowed.`);
  }
}

// Check total frontmatter length
if (fmMatch[0].length > 1024) {
  issues.push(`Frontmatter exceeds 1024 chars (${fmMatch[0].length} chars). Keep it concise.`);
}

// Check description starts with "Use when"
const descMatch = frontmatter.match(/description:\s*(.+)/);
if (descMatch) {
  const desc = descMatch[1].trim();
  if (!desc.startsWith('Use when')) {
    issues.push(`Description must start with "Use when..." — got: "${desc.slice(0, 40)}..."`);
  }
}

if (issues.length > 0) {
  process.stderr.write(`SKILL.md frontmatter issues:\n${issues.map(i => `  - ${i}`).join('\n')}\n`);
  process.exit(2);
}

process.exit(0);
