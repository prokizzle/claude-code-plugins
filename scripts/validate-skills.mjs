#!/usr/bin/env node

/**
 * CI check: every first-party SKILL.md satisfies the frontmatter rules, and every JSON
 * file this repo ships parses.
 *
 * Exists because `main` requires a status check named `ci` that no workflow produced, so
 * every PR sat BLOCKED forever — a required check that never reports is indistinguishable
 * from one that never passes.
 *
 * Shares its rules with the PreToolUse hook via .claude/hooks/lib/skill-frontmatter.mjs
 * rather than restating them.
 */

import { readFileSync, readdirSync, lstatSync, existsSync } from 'fs';
import { join, relative } from 'path';
import { validateSkillFrontmatter } from '../.claude/hooks/lib/skill-frontmatter.mjs';

const ROOT = new URL('..', import.meta.url).pathname;

/**
 * Paths this repo does not own.
 *
 * `overlay/` holds files staged for a fork. Holding vendored code to this repo's house
 * style would mean editing other people's files to satisfy a rule their authors never
 * agreed to, and the diff would have to be re-applied on every bump.
 */
const VENDORED = ['/overlay/', '/node_modules/', '/.git/'];

/**
 * Submodule paths, read from `.gitmodules` rather than restated here.
 *
 * Every submodule is someone else's repository. The hardcoded list held `/upstream/` but
 * not `plugins/font-tools/font-mcp` or `packages/knowledge-graph`, both declared in
 * `.gitmodules`, so with those initialised the walk validated their contents as if this
 * checkout owned them — and a submodule bump could turn CI red with no change to this
 * repo. Reading the manifest keeps the exclusion in sync by construction, and makes the
 * `/upstream/` literal redundant since both upstream entries are submodules too.
 */
function submoduleDirs(root) {
  const file = join(root, '.gitmodules');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf-8')
    .split('\n')
    .map((l) => l.match(/^\s*path\s*=\s*(.+?)\s*$/))
    .filter(Boolean)
    .map((m) => `/${m[1]}/`);
}

const EXCLUDED = [...VENDORED, ...submoduleDirs(ROOT)];

/**
 * First-party skills that predate the rule and are deliberately exempt.
 *
 * Keep this list short and justified. An entry is a promise that the exception was
 * considered, not a place to park a failure.
 */
const EXEMPT = new Map([
  [
    'plugins/linear-superpowers/skills/brainstorming/SKILL.md',
    'Vendored from obra/superpowers. Its "You MUST use this before any creative work" ' +
      'opening is a deliberate assertive trigger, and rewording it would both drift from ' +
      'upstream and weaken the selection behaviour the skill depends on.',
  ],
]);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (EXCLUDED.some((v) => `${full}/`.includes(v))) continue;

    let st;
    try {
      // lstat, not stat: the EXCLUDED check above tests the path we arrived by, and a symlink's
      // own path does not contain its target's. `plugins/marketing-skills/skills/ad-creative`
      // points into `../upstream/skills/`, so following it lints vendored files under a path
      // the filter cannot see — 69 failures locally, and green in CI only because the submodule
      // is not checked out there. A symlink target is either vendored (not ours) or already
      // reachable by its real path (so walking it again adds nothing). Skip symlinks outright.
      st = lstatSync(full);
    } catch {
      // A submodule that CI did not check out leaves a dangling entry. Not ours to lint.
      continue;
    }
    if (st.isSymbolicLink()) continue;

    if (st.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(ROOT);
const failures = [];
let checkedSkills = 0;
let checkedJson = 0;

for (const file of files) {
  const rel = relative(ROOT, file);

  if (file.endsWith('SKILL.md')) {
    if (EXEMPT.has(rel)) continue;
    checkedSkills++;
    // Strict: CI reads whole files, so a missing frontmatter block is a real failure here
    // even though the hook has to tolerate it on partial Edit fragments.
    const issues = validateSkillFrontmatter(readFileSync(file, 'utf-8'), { requireFrontmatter: true });
    if (issues.length) failures.push(`${rel}\n${issues.map((i) => `    - ${i}`).join('\n')}`);
  }

  if (file.endsWith('.json')) {
    checkedJson++;
    try {
      JSON.parse(readFileSync(file, 'utf-8'));
    } catch (e) {
      failures.push(`${rel}\n    - invalid JSON: ${e.message}`);
    }
  }
}

// An exemption for a file that no longer exists is stale and hides a rule nobody is
// enforcing any more. Fail on it rather than let the list rot.
for (const [rel] of EXEMPT) {
  if (!existsSync(join(ROOT, rel))) failures.push(`${rel}\n    - exempt but missing; drop the entry`);
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n\n${failures.join('\n\n')}\n`);
  process.exit(1);
}
console.log(`ok — ${checkedSkills} SKILL.md, ${checkedJson} JSON, ${EXEMPT.size} exempt`);
