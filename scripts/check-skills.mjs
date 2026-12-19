#!/usr/bin/env node
/**
 * CI check: every skill folder works when it is installed on its own.
 *
 * Installers for agents other than Claude Code copy only the skill's folder, so a link to
 * anything outside it is broken for those users.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REMOVED_NAMES = /\bpremium-(?:core|ios|android|web|mobile|ipad|macos|watch|tvos)\b|\bmarketing-skills\b|\brooks\b|\bfeeling-mindful\b/gi;
const CODE_PATH = /(?<![\w/.-])(?:references|scripts)\/[\w./-]+\.(?:md|sh|mjs|py|json)\b/g;
const MARKDOWN_LINK = /\]\(([^)\s]+)\)/g;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/** Returns one message per problem; an empty array means the skill is self-contained. */
export function checkSkillDir(dir) {
  const root = resolve(dir);
  const files = walk(root);
  const linked = new Set();
  const issues = [];

  for (const file of files.filter((f) => f.endsWith('.md'))) {
    const rel = relative(root, file);
    const text = readFileSync(file, 'utf-8');

    if (text.includes('CLAUDE_PLUGIN_ROOT')) issues.push(`${rel}: uses CLAUDE_PLUGIN_ROOT`);
    for (const name of new Set(text.match(REMOVED_NAMES) ?? [])) issues.push(`${rel}: mentions removed name ${name}`);

    const fromRoot = [...text.matchAll(CODE_PATH)].map((m) => resolve(root, m[0]));
    const fromFile = [...text.matchAll(MARKDOWN_LINK)]
      .map((m) => m[1].split('#')[0])
      .filter((t) => t && !/^[a-z]+:/i.test(t) && !/[<>{}$*]/.test(t) && /\.\w+$/.test(t))
      .map((t) => resolve(dirname(file), t));
    // A root-relative path inside link syntax matches both patterns; the link form wins.
    const linkText = new Set([...text.matchAll(MARKDOWN_LINK)].map((m) => resolve(root, m[1].split('#')[0])));

    for (const target of new Set([...fromFile, ...fromRoot.filter((t) => !linkText.has(t))])) {
      if (!target.startsWith(root + sep)) issues.push(`${rel}: ${relative(root, target)} leaves the skill folder`);
      else if (!existsSync(target)) issues.push(`${rel}: ${relative(root, target)} does not exist`);
      else linked.add(target);
    }
    // A templated path such as references/platforms/<platform>.md links its whole folder.
    for (const m of text.matchAll(/((?:references|scripts)\/[\w/-]*)<[\w-]+>/g)) {
      files.filter((f) => f.startsWith(resolve(root, m[1]) + sep)).forEach((f) => linked.add(f));
    }
  }

  for (const file of files) {
    const rel = relative(root, file);
    if (/^(?:references|scripts)\//.test(rel) && !linked.has(file)) issues.push(`${rel} is never linked`);
  }
  return issues;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const skills = walk(join(root, 'plugins')).filter((f) => f.endsWith(`${sep}SKILL.md`)).map(dirname);
  const failures = skills.flatMap((dir) => checkSkillDir(dir).map((issue) => `${relative(root, dir)}: ${issue}`));
  if (failures.length) {
    console.error(`${failures.length} problem(s):\n${failures.join('\n')}`);
    process.exit(1);
  }
  console.log(`ok: ${skills.length} self-contained skills`);
}
