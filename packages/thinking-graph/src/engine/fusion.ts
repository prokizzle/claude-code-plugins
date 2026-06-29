/**
 * Score fusion primitives for hybrid recall.
 *
 * Recall blends several ranking channels — dense vector similarity, lexical
 * token coverage, and (later) graph signals. Each channel produces raw scores
 * on its own scale, so we min-max normalize per channel, combine with weights,
 * and apply a mild recency reward. These are pure functions with no I/O so the
 * ranking math is unit-testable in isolation from storage and embeddings.
 */

import type { Node, ScoredNode } from './types.js';
import { tokenize } from './dedup.js';
import { config } from '../config.js';

const MS_PER_DAY = 86_400_000;
const DEFAULT_HALF_LIFE_DAYS = 14;

export interface FusionChannel {
  scores: Map<string, number>;
  weight: number;
}

export interface FuseHybridArgs {
  /** Candidate nodes by id. Only ids present here are emitted. */
  nodes: Map<string, Node>;
  /** Raw (un-normalized) channels; each is min-max normalized internally. */
  channels: FusionChannel[];
  /** Recency reward coefficient applied as base * (1 + reward * recency). */
  recencyReward?: number;
  /** Recency half-life in days. */
  halfLifeDays?: number;
  /** Importance reward coefficient (reinforcement boost from mergeCount). */
  importanceWeight?: number;
  /** mergeCount at which the importance reward reaches half its maximum. */
  importanceHalfMerges?: number;
  /** Injectable clock for deterministic tests. */
  now?: Date;
}

/**
 * Reinforcement importance multiplier in [1, 1+weight). A node merged into more
 * often (higher mergeCount) ranks higher, with saturating returns:
 * m=0 → 1, m=halfMerges → 1 + weight/2, m→∞ → 1 + weight.
 */
export function importanceFactor(mergeCount: number, weight: number, halfMerges: number): number {
  // Guard against non-finite / non-positive inputs (bad config or corrupted
  // metadata): no boost rather than NaN or a divide-by-zero.
  if (!Number.isFinite(mergeCount) || mergeCount <= 0) return 1;
  if (!Number.isFinite(weight) || weight <= 0) return 1;
  if (!Number.isFinite(halfMerges) || halfMerges <= 0) return 1;
  return 1 + weight * (mergeCount / (mergeCount + halfMerges));
}

/**
 * Scale a map of raw scores to [0,1] via min-max. All-equal (or single) inputs
 * map to 1 — they are equally relevant, normalized to the top of the channel.
 */
export function minMaxNormalize(scores: Map<string, number>): Map<string, number> {
  if (scores.size === 0) return new Map();
  let min = Infinity;
  let max = -Infinity;
  for (const v of scores.values()) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const range = max - min;
  const out = new Map<string, number>();
  for (const [id, v] of scores) {
    out.set(id, range === 0 ? 1 : (v - min) / range);
  }
  return out;
}

/**
 * Weighted sum across channels over the union of ids. An id absent from a
 * channel contributes 0 for that channel. Weights need not sum to 1.
 */
export function weightedFuse(channels: FusionChannel[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const { scores, weight } of channels) {
    for (const [id, score] of scores) {
      out.set(id, (out.get(id) ?? 0) + weight * score);
    }
  }
  return out;
}

/**
 * Reciprocal Rank Fusion over ranked id lists. Score for an id is the sum of
 * 1/(k + rank) across the lists it appears in, with 1-based rank. Rank-based,
 * so it fuses lists whose raw scores are not comparable (e.g. cosine vs Jaccard).
 */
export function rrfFuse(rankedLists: string[][], k = 60): Map<string, number> {
  const out = new Map<string, number>();
  for (const list of rankedLists) {
    list.forEach((id, idx) => {
      out.set(id, (out.get(id) ?? 0) + 1 / (k + idx + 1));
    });
  }
  return out;
}

/**
 * Exponential time-decay weight in (0,1]. 1 at age 0, 0.5 at one half-life.
 * Future timestamps (negative age) are capped at 1.
 */
export function recencyWeight(
  createdAt: string,
  halfLifeDays = DEFAULT_HALF_LIFE_DAYS,
  now: Date = new Date(),
): number {
  // A non-positive / non-finite half-life would invert or blow up the decay;
  // treat it as "no decay" so the weight stays in (0,1].
  if (!Number.isFinite(halfLifeDays) || halfLifeDays <= 0) return 1;
  const ageDays = (now.getTime() - new Date(createdAt).getTime()) / MS_PER_DAY;
  if (!Number.isFinite(ageDays) || ageDays <= 0) return 1;
  return Math.exp((-ageDays * Math.LN2) / halfLifeDays);
}

/**
 * Lexical relevance from a precomputed query-token set: the fraction of those
 * tokens present in the content. Lets callers tokenize the query once and reuse
 * the set across many candidates. 0 when the set is empty.
 */
export function lexicalScoreTokens(queryTokens: Set<string>, content: string): number {
  if (queryTokens.size === 0) return 0;
  const contentTokens = new Set(tokenize(content));
  let hits = 0;
  for (const t of queryTokens) {
    if (contentTokens.has(t)) hits++;
  }
  return hits / queryTokens.size;
}

/**
 * Lexical relevance as the fraction of distinct query tokens present in the
 * content. 0 when nothing overlaps or the query is empty.
 */
export function lexicalScore(query: string, content: string): number {
  return lexicalScoreTokens(new Set(tokenize(query)), content);
}

/**
 * Fuse weighted channels into a single ranked list of scored nodes. Channels
 * are min-max normalized, weighted-summed, then multiplied by a mild recency
 * reward. Only ids present in `nodes` are emitted. Returns the full ranked list
 * (caller paginates).
 */
export function fuseHybrid(args: FuseHybridArgs): ScoredNode[] {
  const normalized = args.channels.map(c => ({
    scores: minMaxNormalize(c.scores),
    weight: c.weight,
  }));
  const fused = weightedFuse(normalized);

  const reward = args.recencyReward ?? config.recencyReward;
  const halfLife = args.halfLifeDays ?? config.recencyHalfLifeDays;
  const importanceW = args.importanceWeight ?? config.importanceWeight;
  const halfMerges = args.importanceHalfMerges ?? config.importanceHalfMerges;

  const out: ScoredNode[] = [];
  for (const [id, base] of fused) {
    const node = args.nodes.get(id);
    if (!node) continue;
    const recency = recencyWeight(node.createdAt, halfLife, args.now);
    const mergeCount = typeof node.metadata?.mergeCount === 'number' ? node.metadata.mergeCount : 0;
    const importance = importanceFactor(mergeCount, importanceW, halfMerges);
    out.push({ ...node, score: base * (1 + reward * recency) * importance });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}
