/**
 * Content deduplication using Jaccard similarity on word tokens.
 */

export function tokenize(content: string): string[] {
  return content.toLowerCase().split(/\W+/).filter(Boolean);
}

// Duplicate-detection bands. Cosine bands apply when an embedding index is
// available; Jaccard bands are the offline fallback (token-overlap runs hotter
// than cosine, so its thresholds differ).
export const DUP_COSINE_HIGH = 0.92;
export const DUP_COSINE_BORDERLINE = 0.80;
export const DUP_JACCARD_HIGH = 0.9;
export const DUP_JACCARD_BORDERLINE = 0.75;

/**
 * Canonicalize content for exact-match dedup: casefold, unify unicode
 * dashes/hyphens to '-', and collapse all whitespace runs. So trivially
 * different renderings of the same fact compare equal.
 */
export function normalizeForExactMatch(content: string): string {
  return content
    .toLowerCase()
    .replace(/[‐-―−]/g, '-') // hyphens, en/em dashes, minus → '-'
    .replace(/\s+/g, ' ')
    .trim();
}

export function similarity(a: string, b: string): number {
  const tokensA = new Set(tokenize(a));
  const tokensB = new Set(tokenize(b));
  if (tokensA.size === 0 && tokensB.size === 0) return 1.0;
  if (tokensA.size === 0 || tokensB.size === 0) return 0.0;
  const intersection = [...tokensA].filter(t => tokensB.has(t)).length;
  const union = new Set([...tokensA, ...tokensB]).size;
  return intersection / union;
}
