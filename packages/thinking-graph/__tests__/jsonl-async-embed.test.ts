import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { rmSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { Node } from '../src/engine/types';

// Deterministic embedder: every content maps to the same unit vector, so any
// query matches any embedded node — we only assert presence/absence of vectors.
// Content-sensitive so we can tell an OLD embed from a NEW one (race test).
// Everything else maps to a single shared axis, so same-content query/node match.
vi.mock('../src/storage/embedding', () => ({
  embedText: vi.fn(async (t: string) => {
    if (process.env.THINKING_GRAPH_EMBEDDINGS === 'false') return null;
    if (/OLD/.test(t)) return new Float32Array([1, 0, 0]);
    if (/NEW/.test(t)) return new Float32Array([0, 1, 0]);
    return new Float32Array([0, 0, 1]);
  }),
}));

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: `n-${Math.random().toString(36).slice(2, 8)}`,
    type: 'thought',
    content: 'content',
    sessionId: 's1',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const TEST_DIR = '/tmp/test-thinking-graph-async-embed';

// ASYNC_EMBED is read once at module load, so enable it before importing.
async function loadAdapter() {
  process.env.THINKING_GRAPH_ASYNC_EMBED = 'true';
  vi.resetModules();
  const mod = await import('../src/storage/jsonl');
  return mod.JSONLAdapter;
}

describe('JSONLAdapter async embedding', () => {
  let prev: string | undefined;

  beforeEach(() => {
    prev = process.env.THINKING_GRAPH_ASYNC_EMBED;
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    if (prev === undefined) delete process.env.THINKING_GRAPH_ASYNC_EMBED;
    else process.env.THINKING_GRAPH_ASYNC_EMBED = prev;
  });

  it('embeds inserted nodes in the background; flushEmbeds() awaits them', async () => {
    const JSONLAdapter = await loadAdapter();
    const storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();

    await storage.insertNode(makeNode({ id: 'n1', content: 'alpha' }));
    await storage.flushEmbeds();

    // The vector is present once flushed → findNearest can place the node.
    const near = await storage.findNearest('alpha', { type: 'thought' });
    expect(near?.id).toBe('n1');
    await storage.close();
  });

  it('self-heals a missing vector on the next initialize()', async () => {
    // Simulate a crash: a node persisted to nodes.jsonl but never embedded.
    mkdirSync(TEST_DIR, { recursive: true });
    writeFileSync(
      join(TEST_DIR, 'nodes.jsonl'),
      JSON.stringify(makeNode({ id: 'orphan', content: 'beta' })) + '\n',
      'utf-8',
    );

    const JSONLAdapter = await loadAdapter();
    const storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize(); // enqueues the un-embedded node
    await storage.flushEmbeds();

    const near = await storage.findNearest('beta', { type: 'thought' });
    expect(near?.id).toBe('orphan');
    await storage.close();
  });

  it('flushEmbeds() terminates under many concurrent inserts (no spin)', async () => {
    const JSONLAdapter = await loadAdapter();
    const storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();

    await Promise.all(
      Array.from({ length: 25 }, (_, i) => storage.insertNode(makeNode({ id: `c${i}`, content: `c${i}` }))),
    );
    // Must resolve (regression guard for the drain-restart race).
    await storage.flushEmbeds();

    const near = await storage.findNearest('c0', { type: 'thought' });
    expect(near).not.toBeNull();
    await storage.close();
  }, 15000);

  it('skips the self-heal scan when embeddings are disabled', async () => {
    const prevEmb = process.env.THINKING_GRAPH_EMBEDDINGS;
    process.env.THINKING_GRAPH_EMBEDDINGS = 'false';
    try {
      mkdirSync(TEST_DIR, { recursive: true });
      writeFileSync(
        join(TEST_DIR, 'nodes.jsonl'),
        JSON.stringify(makeNode({ id: 'n', content: 'x' })) + '\n',
        'utf-8',
      );

      const JSONLAdapter = await loadAdapter(); // ASYNC=true, EMBEDDINGS=false
      const storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize(); // self-heal must be skipped
      await storage.flushEmbeds(); // must return promptly

      // Embeddings disabled → no vector, findNearest yields null (no crash/hang).
      expect(await storage.findNearest('x', { type: 'thought' })).toBeNull();
      await storage.close();
    } finally {
      if (prevEmb === undefined) delete process.env.THINKING_GRAPH_EMBEDDINGS;
      else process.env.THINKING_GRAPH_EMBEDDINGS = prevEmb;
    }
  });

  it('a newer inline updateNode wins over a stale queued insert embed', async () => {
    const JSONLAdapter = await loadAdapter();
    const storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();

    await storage.insertNode(makeNode({ id: 'x', content: 'the OLD content' })); // queued (async)
    await storage.updateNode('x', { content: 'the NEW content' });               // inline re-embed
    await storage.flushEmbeds(); // drains the stale OLD embed — must be skipped

    const near = await storage.findNearest('probe NEW', { type: 'thought' });
    expect(near?.id).toBe('x');
    expect(near?.score).toBeCloseTo(1, 5); // vector reflects NEW, not the stale OLD
    await storage.close();
  });

  it('close() flushes pending embeddings', async () => {
    const JSONLAdapter = await loadAdapter();
    const storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();
    await storage.insertNode(makeNode({ id: 'n2', content: 'gamma' }));
    await storage.close(); // must drain before returning

    // Re-open: the embedding was persisted, so no re-embed is needed.
    const reopened = new JSONLAdapter({ dir: TEST_DIR });
    await reopened.initialize();
    const near = await reopened.findNearest('gamma', { type: 'thought' });
    expect(near?.id).toBe('n2');
    await reopened.close();
  });
});
