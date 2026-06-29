/**
 * Centralized, env-overridable tuning for recall scoring. Flat schema so every
 * weight/half-life lives in one place instead of scattered module constants.
 * Values are read once at process start; override via environment variables.
 */

import { z } from 'zod';

// Coercing parsers that fall back to the default on any invalid input (missing,
// non-numeric, NaN/Infinity, or out of range) rather than throwing at startup.
// Weights are finite and >= 0; half-life / half-merges must be > 0 (they are
// denominators / decay constants).
const nonneg = (def: number) => z.coerce.number().finite().nonnegative().catch(def);
const positive = (def: number) => z.coerce.number().finite().positive().catch(def);

const schema = z.object({
  // Hybrid recall channel weights.
  THINKING_GRAPH_DENSE_WEIGHT: nonneg(0.6),
  THINKING_GRAPH_LEXICAL_WEIGHT: nonneg(0.4),
  // Recency reward: score *= 1 + reward * exp(-age*ln2/halfLife).
  THINKING_GRAPH_RECENCY_HALF_LIFE_DAYS: positive(14),
  THINKING_GRAPH_RECENCY_REWARD: nonneg(0.2),
  // Importance reward from reinforcement: score *= 1 + weight * m/(m+halfMerges),
  // where m is the node's mergeCount (how often a duplicate reinforced it).
  THINKING_GRAPH_IMPORTANCE_WEIGHT: nonneg(0.3),
  THINKING_GRAPH_IMPORTANCE_HALF_MERGES: positive(3),
  // Graph expansion (multi-hop recall): how many top content hits to seed the
  // 1-hop typed-edge walk from, and how many neighbours to pull in.
  THINKING_GRAPH_GRAPH_SEED_COUNT: positive(3),
  THINKING_GRAPH_GRAPH_EXPAND_LIMIT: positive(10),
});

const env = schema.parse(process.env);

export const config = {
  denseWeight: env.THINKING_GRAPH_DENSE_WEIGHT,
  lexicalWeight: env.THINKING_GRAPH_LEXICAL_WEIGHT,
  recencyHalfLifeDays: env.THINKING_GRAPH_RECENCY_HALF_LIFE_DAYS,
  recencyReward: env.THINKING_GRAPH_RECENCY_REWARD,
  importanceWeight: env.THINKING_GRAPH_IMPORTANCE_WEIGHT,
  importanceHalfMerges: env.THINKING_GRAPH_IMPORTANCE_HALF_MERGES,
  graphSeedCount: env.THINKING_GRAPH_GRAPH_SEED_COUNT,
  graphExpandLimit: env.THINKING_GRAPH_GRAPH_EXPAND_LIMIT,
} as const;

export type ScoringConfig = typeof config;
