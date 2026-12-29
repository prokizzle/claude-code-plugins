/**
 * Optional private denylist for check-skills.mjs.
 *
 * Some names must never appear in a skill, but listing them here would publish them. So the
 * list lives outside the repository: in the BRAND_DENYLIST environment variable (in CI, a
 * repository secret) or in a git-ignored `.brand-denylist` file at the repository root. Both
 * hold one name per line; blank lines and lines starting with `#` are ignored. When neither
 * exists the list is empty and the check is skipped.
 *
 * Problems name the entry by its line number only, so a CI log never prints the name itself.
 */
import { existsSync, readFileSync } from 'node:fs';

export const DENYLIST_ENV = 'BRAND_DENYLIST';
export const DENYLIST_FILE = '.brand-denylist';

/** Turns a newline list into lower-case names, keeping their order. */
export function parseDenylist(text) {
  return (text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.toLowerCase());
}

/** Reads the list from the environment first, then from the file. Returns [] when neither is set. */
export function loadDenylist({ env = process.env, file } = {}) {
  const fromEnv = env[DENYLIST_ENV];
  if (fromEnv && fromEnv.trim()) return parseDenylist(fromEnv);
  if (file && existsSync(file)) return parseDenylist(readFileSync(file, 'utf-8'));
  return [];
}

/** Returns the 1-based numbers of the entries that occur in the text, ignoring case. */
export function denylistHits(text, denylist) {
  const haystack = text.toLowerCase();
  return denylist.flatMap((name, index) => (haystack.includes(name) ? [index + 1] : []));
}
