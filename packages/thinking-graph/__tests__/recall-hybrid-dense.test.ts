import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { rmSync, existsSync } from 'fs';

// Mock the embedder with a deterministic 3-axis "topic" space so the dense
// channel can be exercised without downloading the real model. Unit basis
// vectors are already normalized, so dot product == cosine.
vi.mock('../src/storage/embedding', () => ({
  embedText: vi.fn(async (text: string) => {
    const t = text.toLowerCase();
    if (/(canine|\bdog\b|puppy|hound)/.test(t)) return new Float32Array([1, 0, 0]);
    if (/(invoice|spreadsheet|reconcil|ledger)/.test(t)) return new Float32Array([0, 1, 0]);
    return new Float32Array([0, 0, 1]);
  }),
}));

import { JSONLAdapter } from '../src/storage/jsonl';
import type { Node } from '../src/engine/types';

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: `n-${Math.random().toString(36).slice(2, 8)}`,
    type: 'thought',
    content: 'content',
    sessionId: 'session-1',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const TEST_DIR = '/tmp/test-thinking-graph-dense-mock';

describe('JSONLAdapter dense channel (mocked embedder)', () => {
  let storage: JSONLAdapter;

  beforeEach(async () => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();
  });

  afterEach(async () => {
    await storage.close();
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  it('surfaces a semantic match that shares no query tokens, and excludes the orthogonal node', async () => {
    await storage.insertNode(makeNode({ id: 'sem', content: 'the canine sprinted across the meadow' }));
    await storage.insertNode(makeNode({ id: 'noise', content: 'quarterly invoice reconciliation ledger' }));

    // "dog" maps to the same topic axis as "canine"; zero lexical overlap with
    // either stored sentence. The orthogonal invoice node must be filtered out.
    const scored = await storage.searchHybrid({ query: 'dog' });

    expect(scored.map(n => n.id)).toEqual(['sem']);
    expect(scored[0].score).toBeGreaterThan(0);
  });

  it('surfaces an in-filter semantic match ranked beyond the global dense top-K', async () => {
    // 60 same-topic nodes in project A (vectors tie at cosine 1.0) would fill the
    // global dense top-K=50; the in-filter project-B target has NO lexical overlap
    // with the query, so it is only reachable via the dense channel. Filter-before-
    // rank must score it; global-rank-then-intersect would drop it.
    for (let i = 0; i < 60; i++) {
      await storage.insertNode(makeNode({ id: `fill-${i}`, projectId: 'A', content: 'dog treats and chew toys' }));
    }
    await storage.insertNode(makeNode({ id: 'target', projectId: 'B', content: 'the hound naps by the hearth' }));

    const scored = await storage.searchHybrid({ query: 'dog', projectId: 'B' });

    expect(scored.map(n => n.id)).toEqual(['target']);
  });

  it('returns nothing for a token-empty query even with embeddings enabled', async () => {
    await storage.insertNode(makeNode({ id: 'a', content: 'dog park notes' }));

    const scored = await storage.searchHybrid({ query: '!!! ??? ...' });

    expect(scored).toEqual([]);
  });

  it('fuses dense + lexical so an exact-term node and a semantic node both surface', async () => {
    await storage.insertNode(makeNode({ id: 'lex', content: 'dog grooming appointment notes' }));
    await storage.insertNode(makeNode({ id: 'sem', content: 'the hound rested by the fire' }));
    await storage.insertNode(makeNode({ id: 'noise', content: 'spreadsheet ledger totals' }));

    const scored = await storage.searchHybrid({ query: 'dog' });
    const ids = scored.map(n => n.id);

    expect(ids).toContain('lex'); // dense + lexical ("dog" token present)
    expect(ids).toContain('sem'); // dense only (hound → canine axis)
    expect(ids).not.toContain('noise'); // orthogonal topic
    expect(ids[0]).toBe('lex'); // exact-term + semantic outranks semantic-only
  });
});
