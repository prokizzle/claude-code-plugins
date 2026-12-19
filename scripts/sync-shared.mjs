#!/usr/bin/env node
/**
 * Copies shared/<file> into each skill listed for it in shared/manifest.json.
 * Skills must be self-contained, so shared text is duplicated; this keeps the copies equal.
 *
 *   node scripts/sync-shared.mjs          write the copies
 *   node scripts/sync-shared.mjs --check  fail if a copy is stale
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Returns the copies that were stale. Writes them unless `check` is true. */
export function syncShared({ root, check }) {
  const manifest = JSON.parse(readFileSync(join(root, 'shared/manifest.json'), 'utf-8'));
  return Object.entries(manifest).flatMap(([file, skills]) => {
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
  const stale = syncShared({ root: resolve(dirname(fileURLToPath(import.meta.url)), '..'), check });
  if (check && stale.length) {
    console.error(`Stale copies, run node scripts/sync-shared.mjs:\n${stale.join('\n')}`);
    process.exit(1);
  }
  console.log(check ? 'ok: shared copies match' : `updated ${stale.length} copies`);
}
