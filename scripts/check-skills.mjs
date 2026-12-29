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
import { DENYLIST_FILE, denylistHits, loadDenylist } from './brand-denylist.mjs';

/** Plugins and servers this repository used to ship. A skill must not send anyone to them. */
const REMOVED_NAMES =
  /\bpremium-(?:core|ios|android|web|mobile|ipad|macos|watch|tvos|nextjs|astro)\b|\bmarketing-skills\b|\brooks\b|\bfont-tools\b|\bios-to-android-port\b|\bbetter-icons\b|\bvibe-check\b|\bauggie\b|\bmem0\b|\bbedrock-image\b/gi;
/** Other people's MCP servers. Skills name only the author's own; for the rest, use a CLI or describe the kind of tool. */
const THIRD_PARTY_MCP =
  /\b(?:context7|lumen|socraticode|serena|firecrawl|exa|perplexity)\b|\b(?:sentry|vercel|linear|github|supabase|figma|playwright|chrome[ -]devtools|posthog) mcp\b|\bmcp__\w+/gi;
const TEXT_FILE = /\.(?:md|sh|mjs|cjs|js|ts|py|json|ya?ml|toml)$/;
/** Folders that belong to a skill or a plugin, so a path into one must exist in the skill. */
const OWN_PATH = /(?<![\w/.~$}-])(?:\.\/)?((?:references|scripts|assets|templates|hooks|agents|commands)\/[\w./-]+\.\w+)\b/g;
const TEMPLATED_PATH = /(?<![\w/.~$}-])((?:references|scripts|assets|templates)\/[\w/-]*)<[\w-]+>/g;
const INLINE_LINK = /\]\(\s*(?:<([^>]+)>|([^)\s]+))(?:\s+["'(][^)]*)?\)/g;
const REFERENCE_LINK = /^\s*\[[^\]]+\]:\s*<?([^\s>]+)>?/gm;
const PARENT_PATH = /(?<![\w/.])\.\.\/[\w./-]+/g;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const read = (file) => readFileSync(file, 'utf-8');
const withoutFences = (text) => text.replace(/^(\s*)(`{3,}|~{3,})[\s\S]*?^\s*\2`*\s*$/gm, '');

function headingAnchors(text) {
  return [...withoutFences(text).matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)].map((m) =>
    m[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'),
  );
}

/** Links written in Markdown syntax, resolved from the file that holds them. */
function markdownLinks(file, text) {
  const prose = withoutFences(text).replace(/`[^`\n]*`/g, '');
  const targets = [
    ...[...prose.matchAll(INLINE_LINK)].map((m) => m[1] ?? m[2]),
    ...[...prose.matchAll(REFERENCE_LINK)].map((m) => m[1]),
  ];
  return targets
    .filter((t) => !/^[a-z][\w+.-]*:/i.test(t) && !/[<>{}$*]/.test(t))
    .map((t) => {
      const [path, anchor] = t.split('#');
      return { path: path ? resolve(dirname(file), path) : file, anchor };
    });
}

/** Paths named in text or code, resolved from the skill folder. */
const namedPaths = (root, text) => [...text.matchAll(OWN_PATH)].map((m) => ({ path: resolve(root, m[1]) }));

function checkLink(root, { path, anchor }) {
  const name = relative(root, path);
  if (path !== root && !path.startsWith(root + sep)) return `${name} leaves the skill folder`;
  if (!existsSync(path)) return `${name} does not exist`;
  if (anchor && path.endsWith('.md') && !headingAnchors(read(path)).includes(anchor)) return `${name}#${anchor} matches no heading`;
  return null;
}

/** Checks one file and returns its problems and the files it leads to. */
function checkFile(root, file, files, denylist) {
  const text = read(file);
  const isMarkdown = file.endsWith('.md');
  const fromLinks = isMarkdown ? markdownLinks(file, text) : [];
  const unlinkedText = isMarkdown ? text.replace(INLINE_LINK, ']').replace(REFERENCE_LINK, '') : text;
  const links = [...fromLinks, ...namedPaths(root, unlinkedText)];
  const templates = [...text.matchAll(TEMPLATED_PATH)].map((m) => ({
    name: m[0],
    matches: files.filter((f) => f.startsWith(resolve(root, m[1]) + sep)),
  }));
  const parents = isMarkdown
    ? [...text.matchAll(/`(\.\.\/[^`\s]*\.\w+)`/g)].map((m) => m[1])
    : (text.match(PARENT_PATH) ?? []);

  const issues = [
    ...(text.includes('CLAUDE_PLUGIN_ROOT') ? ['uses CLAUDE_PLUGIN_ROOT'] : []),
    ...(text.match(REMOVED_NAMES) ?? []).map((name) => `mentions removed name ${name}`),
    ...(text.match(THIRD_PARTY_MCP) ?? []).map((name) => `names a third-party MCP server: ${name}`),
    ...denylistHits(text, denylist).map((entry) => `mentions entry ${entry} of the private brand denylist`),
    ...links.map((link) => checkLink(root, link)).filter(Boolean),
    ...parents.map((path) => `${path} leaves the skill folder`),
    ...templates.filter((t) => t.matches.length === 0).map((t) => `${t.name} matches no file`),
  ];
  return {
    issues: [...new Set(issues)].map((issue) => `${relative(root, file)}: ${issue}`),
    leadsTo: [...links.map((l) => l.path), ...templates.flatMap((t) => t.matches)].filter((p) => files.includes(p)),
  };
}

function reachable(file, results, seen = new Set()) {
  if (seen.has(file)) return seen;
  return (results.get(file)?.leadsTo ?? []).reduce((acc, next) => reachable(next, results, acc), new Set([...seen, file]));
}

/**
 * Returns one message per problem; an empty array means the skill is self-contained.
 * `denylist` holds private names that no skill may mention (see brand-denylist.mjs).
 */
export function checkSkillDir(dir, { denylist = [] } = {}) {
  const root = resolve(dir);
  const files = walk(root);
  const results = new Map(files.filter((f) => TEXT_FILE.test(f)).map((f) => [f, checkFile(root, f, files, denylist)]));
  const reached = reachable(join(root, 'SKILL.md'), results);
  return [
    ...[...results.values()].flatMap((r) => r.issues),
    ...files.filter((f) => !reached.has(f)).map((f) => `${relative(root, f)} is never linked`),
  ];
}

function skillDirs(root) {
  return readdirSync(join(root, 'plugins')).flatMap((plugin) => {
    const parent = join(root, 'plugins', plugin, 'skills');
    return existsSync(parent) ? readdirSync(parent).map((name) => join(parent, name)) : [];
  });
}

/** Checks every skill, and that README.md lists exactly the skills that exist. */
export function checkRepository(root, { denylist = [] } = {}) {
  const dirs = skillDirs(root);
  if (dirs.length === 0) return ['no skills found'];
  const listed = [...read(join(root, 'README.md')).matchAll(/\]\((plugins\/[^)]+\/SKILL\.md)\)/g)].map((m) => m[1]);
  return [
    ...dirs.flatMap((dir) => {
      const name = relative(root, dir);
      if (!existsSync(join(dir, 'SKILL.md'))) return [`${name}: no SKILL.md`];
      const issues = checkSkillDir(dir, { denylist }).map((issue) => `${name}: ${issue}`);
      return listed.includes(`${name}/SKILL.md`) ? issues : [...issues, `${name}: not in README.md`];
    }),
    ...listed.filter((path) => !existsSync(join(root, path))).map((path) => `README.md: ${path} does not exist`),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const denylist = loadDenylist({ file: join(root, DENYLIST_FILE) });
  const failures = checkRepository(root, { denylist });
  if (failures.length > 0) {
    console.error(`${failures.length} problem(s):\n${failures.join('\n')}`);
    process.exit(1);
  }
  console.log(`ok: ${skillDirs(root).length} self-contained skills`);
}
