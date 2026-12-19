#!/usr/bin/env node
/**
 * Copies shared/<file> into each skill listed for it in shared/manifest.json.
 * Skills must be self-contained, so shared text is duplicated; this keeps the copies equal.
 *
 *   node scripts/sync-shared.mjs          write the copies
 *   node scripts/sync-shared.mjs --check  fail if a copy is stale
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const readManifest = (root) => JSON.parse(readFileSync(join(root, 'shared/manifest.json'), 'utf-8'));

function listSkills(root) {
  return readdirSync(join(root, 'plugins')).flatMap((plugin) => {
    const dir = `plugins/${plugin}/skills`;
    return existsSync(join(root, dir)) ? readdirSync(join(root, dir)).map((name) => `${dir}/${name}`) : [];
  });
}

function listSources(root) {
  const shared = join(root, 'shared');
  return readdirSync(shared, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(shared, join(entry.parentPath, entry.name)))
    .filter((file) => file !== 'manifest.json');
}

/** Returns problems that copying cannot fix: wrong names, and files the manifest leaves out. */
export function checkManifest({ root }) {
  const manifest = readManifest(root);
  const sources = listSources(root);
  const skills = listSkills(root);
  return [
    ...sources.filter((file) => !manifest[file]).map((file) => `shared/${file} is not in the manifest`),
    ...Object.entries(manifest).flatMap(([file, listed]) => [
      ...(sources.includes(file) ? [] : [`manifest lists shared/${file}, which does not exist`]),
      ...listed.filter((s) => !existsSync(join(root, s, 'SKILL.md'))).map((s) => `manifest lists ${s}, which is not a skill`),
      ...skills
        .filter((s) => !listed.includes(s) && existsSync(join(root, s, 'references', file)))
        .map((s) => `${s}/references/${file} has a shared file's name but is not in the manifest`),
    ]),
  ];
}

/** Returns the copies that were stale. Writes them unless `check` is true. */
export function syncShared({ root, check }) {
  return Object.entries(readManifest(root)).flatMap(([file, skills]) => {
    const source = readFileSync(join(root, 'shared', file), 'utf-8');
    return skills.map((skill) => `${skill}/references/${file}`).filter((copy) => {
      const target = join(root, copy);
      if (existsSync(target) && readFileSync(target, 'utf-8') === source) return false;
      if (!check) {
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, source);
      }
      return true;
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const problems = checkManifest({ root });
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  const stale = syncShared({ root, check });
  if (check && stale.length > 0) {
    console.error(`Stale copies, run node scripts/sync-shared.mjs:\n${stale.join('\n')}`);
    process.exit(1);
  }
  console.log(check ? 'ok: shared copies match' : `updated ${stale.length} copies`);
}
