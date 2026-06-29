import { describe, it, expect } from 'vitest';
import {
  minMaxNormalize,
  weightedFuse,
  rrfFuse,
  recencyWeight,
  lexicalScore,
  importanceFactor,
  fuseHybrid,
} from '../src/engine/fusion';
import type { Node } from '../src/engine/types';

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: 'n',
    type: 'thought',
    content: 'content',
    sessionId: 's',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('fusion', () => {
  describe('minMaxNormalize', () => {
    it('returns empty for empty input', () => {
      expect(minMaxNormalize(new Map())).toEqual(new Map());
    });

    it('maps a single value to 1', () => {
      expect(minMaxNormalize(new Map([['a', 3]]))).toEqual(new Map([['a', 1]]));
    });

    it('maps all-equal values to 1 (equally ranked)', () => {
      expect(minMaxNormalize(new Map([['a', 5], ['b', 5]]))).toEqual(
        new Map([['a', 1], ['b', 1]]),
      );
    });

    it('scales min to 0 and max to 1', () => {
      const out = minMaxNormalize(new Map([['a', 0], ['b', 10]]));
      expect(out.get('a')).toBe(0);
      expect(out.get('b')).toBe(1);
    });

    it('places interior values proportionally', () => {
      const out = minMaxNormalize(new Map([['a', 2], ['b', 4], ['c', 6]]));
      expect(out.get('a')).toBe(0);
      expect(out.get('b')).toBeCloseTo(0.5, 6);
      expect(out.get('c')).toBe(1);
    });
  });

  describe('weightedFuse', () => {
    it('sums weighted channels over the union of ids, missing treated as 0', () => {
      const out = weightedFuse([
        { scores: new Map([['a', 1], ['b', 0.5]]), weight: 0.6 },
        { scores: new Map([['a', 0.5], ['c', 1]]), weight: 0.4 },
      ]);
      expect(out.get('a')).toBeCloseTo(0.8, 6); // 0.6*1 + 0.4*0.5
      expect(out.get('b')).toBeCloseTo(0.3, 6); // 0.6*0.5
      expect(out.get('c')).toBeCloseTo(0.4, 6); // 0.4*1
    });

    it('returns empty for no channels', () => {
      expect(weightedFuse([])).toEqual(new Map());
    });
  });

  describe('rrfFuse', () => {
    it('sums 1/(k+rank) across ranked lists (1-based rank)', () => {
      const out = rrfFuse([['a', 'b', 'c'], ['b', 'a']], 60);
      const a = 1 / 61 + 1 / 62;
      const b = 1 / 62 + 1 / 61;
      const c = 1 / 63;
      expect(out.get('a')).toBeCloseTo(a, 9);
      expect(out.get('b')).toBeCloseTo(b, 9);
      expect(out.get('c')).toBeCloseTo(c, 9);
      // items in both lists outrank an item in only one
      expect(out.get('a')!).toBeGreaterThan(out.get('c')!);
    });

    it('defaults k to 60', () => {
      const out = rrfFuse([['x']]);
      expect(out.get('x')).toBeCloseTo(1 / 61, 9);
    });
  });

  describe('recencyWeight', () => {
    const now = new Date('2026-06-29T00:00:00.000Z');

    it('is 1 for something created now', () => {
      expect(recencyWeight(now.toISOString(), 14, now)).toBeCloseTo(1, 6);
    });

    it('halves at one half-life', () => {
      const old = new Date('2026-06-15T00:00:00.000Z'); // 14 days earlier
      expect(recencyWeight(old.toISOString(), 14, now)).toBeCloseTo(0.5, 3);
    });

    it('decreases monotonically with age', () => {
      const recent = recencyWeight('2026-06-28T00:00:00.000Z', 14, now);
      const older = recencyWeight('2026-06-01T00:00:00.000Z', 14, now);
      expect(recent).toBeGreaterThan(older);
    });

    it('stays in (0,1] and caps future timestamps at 1', () => {
      const future = recencyWeight('2026-07-29T00:00:00.000Z', 14, now);
      expect(future).toBeLessThanOrEqual(1);
      expect(future).toBeGreaterThan(0);
    });

    it('treats a non-positive half-life as no decay (weight 1)', () => {
      expect(recencyWeight('2026-06-01T00:00:00.000Z', 0, now)).toBe(1);
      expect(recencyWeight('2026-06-01T00:00:00.000Z', -14, now)).toBe(1);
    });
  });

  describe('lexicalScore', () => {
    it('is 1 when all query tokens appear in content', () => {
      expect(lexicalScore('hello world', 'hello there world friend')).toBe(1);
    });

    it('is 0 when no query tokens appear', () => {
      expect(lexicalScore('foo bar', 'hello world')).toBe(0);
    });

    it('is the coverage fraction for partial overlap', () => {
      expect(lexicalScore('hello world', 'hello there')).toBe(0.5);
    });

    it('is 0 for an empty query', () => {
      expect(lexicalScore('', 'anything')).toBe(0);
    });
  });

  describe('importanceFactor', () => {
    it('is 1 for an un-reinforced node', () => {
      expect(importanceFactor(0, 0.3, 3)).toBe(1);
    });

    it('is 1 + weight/2 at the half-merges point', () => {
      expect(importanceFactor(3, 0.3, 3)).toBeCloseTo(1.15, 6);
    });

    it('approaches 1 + weight with saturation and never exceeds it', () => {
      expect(importanceFactor(100000, 0.3, 3)).toBeGreaterThan(1.29);
      expect(importanceFactor(100000, 0.3, 3)).toBeLessThan(1.3);
    });

    it('is 1 when the weight is 0', () => {
      expect(importanceFactor(50, 0, 3)).toBe(1);
    });

    it('returns 1 (no boost) for non-positive halfMerges instead of dividing by zero', () => {
      expect(importanceFactor(3, 0.3, 0)).toBe(1);
      expect(importanceFactor(3, 0.3, -3)).toBe(1); // would be -inf/NaN without the guard
    });

    it('returns 1 for non-finite inputs', () => {
      expect(importanceFactor(NaN, 0.3, 3)).toBe(1);
      expect(importanceFactor(Infinity, 0.3, 3)).toBe(1);
      expect(importanceFactor(3, NaN, 3)).toBe(1);
      expect(importanceFactor(3, 0.3, Infinity)).toBe(1);
    });
  });

  describe('fuseHybrid', () => {
    const now = new Date('2026-06-29T00:00:00.000Z');

    it('ranks a reinforced node (higher mergeCount) above an equal-base peer', () => {
      const ts = '2026-06-29T00:00:00.000Z';
      const nodes = new Map<string, Node>([
        ['hot', makeNode({ id: 'hot', content: 'x', createdAt: ts, metadata: { mergeCount: 10 } })],
        ['cold', makeNode({ id: 'cold', content: 'x', createdAt: ts, metadata: {} })],
      ]);
      const lexical = new Map([['hot', 0.5], ['cold', 0.5]]);
      const ranked = fuseHybrid({
        nodes,
        channels: [{ scores: lexical, weight: 1 }],
        importanceWeight: 0.3,
        importanceHalfMerges: 3,
        now,
      });
      expect(ranked.map(n => n.id)).toEqual(['hot', 'cold']);
    });

    it('surfaces a semantic-only (dense) match above a lexical-only match', () => {
      const nodes = new Map<string, Node>([
        ['a', makeNode({ id: 'a', content: 'lexical hit', createdAt: '2026-06-28T00:00:00.000Z' })],
        ['b', makeNode({ id: 'b', content: 'no shared tokens at all', createdAt: '2026-06-28T00:00:00.000Z' })],
      ]);
      // b matches only on the dense channel, a only on lexical
      const dense = new Map([['b', 0.9]]);
      const lexical = new Map([['a', 0.8]]);
      const ranked = fuseHybrid({
        nodes,
        channels: [{ scores: dense, weight: 0.6 }, { scores: lexical, weight: 0.4 }],
        now,
      });
      expect(ranked.map(n => n.id)).toEqual(['b', 'a']);
      expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
    });

    it('rewards recency as a tie-break between equal base scores', () => {
      const nodes = new Map<string, Node>([
        ['fresh', makeNode({ id: 'fresh', content: 'x', createdAt: '2026-06-29T00:00:00.000Z' })],
        ['stale', makeNode({ id: 'stale', content: 'x', createdAt: '2026-05-01T00:00:00.000Z' })],
      ]);
      const lexical = new Map([['fresh', 0.5], ['stale', 0.5]]);
      const ranked = fuseHybrid({ nodes, channels: [{ scores: lexical, weight: 1 }], now });
      expect(ranked.map(n => n.id)).toEqual(['fresh', 'stale']);
    });

    it('only emits ids present in the nodes map', () => {
      const nodes = new Map<string, Node>([['a', makeNode({ id: 'a' })]]);
      const dense = new Map([['a', 1], ['ghost', 1]]);
      const ranked = fuseHybrid({ nodes, channels: [{ scores: dense, weight: 1 }], now });
      expect(ranked.map(n => n.id)).toEqual(['a']);
    });
  });
});
