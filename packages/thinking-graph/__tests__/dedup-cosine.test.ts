import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { rmSync, existsSync } from 'fs';

// Graded mock embedder in a 3-axis topic space (cosine vs the "alpha" axis is
// controllable; "qmiss" is orthogonal to everything for the cosine-miss case).
//   alpha/omega → [1,0,0]      (cosine 1.0 vs alpha → high)
//   gamma       → [0.85,…,0]   (cosine 0.85 vs alpha → borderline)
//   qmiss       → [0,0,1]      (orthogonal → cosine miss)
//   else        → [0,1,0]
vi.mock('../src/storage/embedding', () => ({
  embedText: vi.fn(async (text: string) => {
    const t = text.toLowerCase();
    if (/alpha|omega/.test(t)) return new Float32Array([1, 0, 0]);
    if (/gamma/.test(t)) return new Float32Array([0.85, 0.5267827, 0]);
    if (/qmiss/.test(t)) return new Float32Array([0, 0, 1]);
    return new Float32Array([0, 1, 0]);
  }),
}));

import { JSONLAdapter } from '../src/storage/jsonl';
import { ThinkingGraph } from '../src/engine/graph';
import type { Node } from '../src/engine/types';

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: `n-${Math.random().toString(36).slice(2, 8)}`,
    type: 'insight',
    content: 'content',
    sessionId: 'session-1',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const TEST_DIR = '/tmp/test-thinking-graph-dedup-cosine';

describe('banded dedup (cosine, mocked embedder)', () => {
  let storage: JSONLAdapter;
  let graph: ThinkingGraph;

  beforeEach(async () => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();
    graph = new ThinkingGraph(storage);
    await storage.insertNode(makeNode({ id: 'alpha', content: 'alpha primary topic note' }));
  });

  afterEach(async () => {
    await storage.close();
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  it('bands a semantically identical but lexically disjoint match as high', async () => {
    // "omega …" shares no tokens with "alpha …" but maps to the same vector.
    const dup = await graph.findDuplicate('omega rewritten entirely different words', 'insight');

    expect(dup).not.toBeNull();
    expect(dup!.band).toBe('high');
    expect(dup!.node.id).toBe('alpha');
    expect(dup!.score).toBeCloseTo(1, 5);
  });

  it('bands a moderately-related match as borderline', async () => {
    const dup = await graph.findDuplicate('gamma adjacent related concept', 'insight');

    expect(dup).not.toBeNull();
    expect(dup!.band).toBe('borderline');
    expect(dup!.score).toBeCloseTo(0.85, 2);
  });

  it('returns null when the nearest neighbour is below the borderline band', async () => {
    const dup = await graph.findDuplicate('zeta orthogonal unrelated', 'insight');

    expect(dup).toBeNull();
  });

  it('prefers a normalized exact match over the cosine path', async () => {
    const dup = await graph.findDuplicate('alpha primary topic note', 'insight');

    expect(dup!.band).toBe('exact');
    expect(dup!.score).toBe(1);
  });

  it('re-embeds on a content update so the vector index does not go stale', async () => {
    // 'alpha' node starts on the [1,0,0] axis; move its content to the qmiss axis.
    await storage.updateNode('alpha', { content: 'qmiss relocated content here' });

    // A qmiss-axis query must now match it via cosine (vector was refreshed).
    const dup = await graph.findDuplicate('qmiss something else entirely', 'insight');

    expect(dup).not.toBeNull();
    expect(dup!.node.id).toBe('alpha');
    expect(dup!.band).toBe('high');
  });

  it('falls back to Jaccard when the nearest cosine neighbour is below borderline', async () => {
    // Stored node is lexically near the query but maps to an orthogonal vector,
    // so cosine yields no band — Jaccard must still catch the lexical duplicate.
    await storage.insertNode(makeNode({ id: 'lex', content: 'qmiss lexical tokens one two three four' }));

    const dup = await graph.findDuplicate('neutral lexical tokens one two three four', 'insight');

    expect(dup).not.toBeNull();
    expect(dup!.node.id).toBe('lex');
    expect(dup!.band).toBe('borderline'); // Jaccard 6/8 = 0.75
  });
});
