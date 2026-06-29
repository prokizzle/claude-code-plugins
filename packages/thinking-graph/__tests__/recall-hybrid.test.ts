import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { rmSync, existsSync } from 'fs';
import { InMemoryAdapter } from '../src/storage/memory';
import { JSONLAdapter } from '../src/storage/jsonl';
import { ThinkingGraph } from '../src/engine/graph';
import { recallHandler } from '../src/tools/recall';
import { embedText } from '../src/storage/embedding';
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

function parse(res: { content: { text: string }[] }): any {
  return JSON.parse(res.content[0].text);
}

describe('hybrid recall', () => {
  describe('InMemoryAdapter.searchHybrid (lexical-only)', () => {
    let storage: InMemoryAdapter;

    beforeEach(() => {
      storage = new InMemoryAdapter();
    });

    it('ranks by lexical coverage and excludes zero-overlap nodes', async () => {
      await storage.insertNode(makeNode({ id: 'hit', content: 'authentication token storage flow' }));
      await storage.insertNode(makeNode({ id: 'miss', content: 'completely unrelated banana content' }));

      const scored = await storage.searchHybrid({ query: 'authentication token' });

      expect(scored.map(n => n.id)).toEqual(['hit']);
      expect(typeof scored[0].score).toBe('number');
      expect(scored[0].score).toBeGreaterThan(0);
    });

    it('rewards recency between equal lexical matches', async () => {
      await storage.insertNode(makeNode({ id: 'old', content: 'token refresh logic', createdAt: '2025-01-01T00:00:00.000Z' }));
      await storage.insertNode(makeNode({ id: 'new', content: 'token refresh logic', createdAt: new Date().toISOString() }));

      const scored = await storage.searchHybrid({ query: 'token refresh' });

      expect(scored.map(n => n.id)).toEqual(['new', 'old']);
    });

    it('surfaces subword/substring matches the old substring filter would catch (no regression)', async () => {
      await storage.insertNode(makeNode({ id: 'sub', content: 'authentication token storage flow' }));

      // "auth" shares no exact token with the content, but is a substring of it.
      const scored = await storage.searchHybrid({ query: 'auth' });

      expect(scored.map(n => n.id)).toEqual(['sub']);
      expect(scored[0].score).toBeGreaterThan(0);
    });

    it('ranks an exact-token match above a substring-only match', async () => {
      await storage.insertNode(makeNode({ id: 'token', content: 'token rotation policy' }));
      await storage.insertNode(makeNode({ id: 'substr', content: 'tokenization pipeline notes' }));

      const scored = await storage.searchHybrid({ query: 'token' });

      expect(scored.map(n => n.id)).toEqual(['token', 'substr']);
    });

    it('applies attribute filters (type)', async () => {
      await storage.insertNode(makeNode({ id: 'a', type: 'insight', content: 'caching strategy notes' }));
      await storage.insertNode(makeNode({ id: 'b', type: 'thought', content: 'caching strategy notes' }));

      const scored = await storage.searchHybrid({ query: 'caching strategy', type: 'insight' });

      expect(scored.map(n => n.id)).toEqual(['a']);
    });
  });

  describe('JSONLAdapter.searchHybrid with embeddings disabled', () => {
    const TEST_DIR = '/tmp/test-thinking-graph-hybrid';
    let storage: JSONLAdapter;
    let prevEmbed: string | undefined;

    beforeEach(async () => {
      prevEmbed = process.env.THINKING_GRAPH_EMBEDDINGS;
      process.env.THINKING_GRAPH_EMBEDDINGS = 'false';
      if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();
    });

    afterEach(async () => {
      await storage.close();
      if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
      if (prevEmbed === undefined) delete process.env.THINKING_GRAPH_EMBEDDINGS;
      else process.env.THINKING_GRAPH_EMBEDDINGS = prevEmbed;
    });

    it('degrades to lexical recall and respects the since filter', async () => {
      await storage.insertNode(makeNode({ id: 'old', content: 'database migration plan', createdAt: '2025-01-01T00:00:00.000Z' }));
      await storage.insertNode(makeNode({ id: 'new', content: 'database migration plan', createdAt: '2026-06-01T00:00:00.000Z' }));

      const scored = await storage.searchHybrid({ query: 'database migration', since: '2026-01-01T00:00:00.000Z' });

      expect(scored.map(n => n.id)).toEqual(['new']);
    });
  });

  describe('recallHandler hybrid path', () => {
    let graph: ThinkingGraph;
    let storage: InMemoryAdapter;

    beforeEach(() => {
      storage = new InMemoryAdapter();
      graph = new ThinkingGraph(storage);
    });

    it('returns a single ranked nodes[] array with scores for a text query', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'oauth token refresh and rotation' }));
      await storage.insertNode(makeNode({ id: 'b', content: 'sunset color gradient palette' }));

      const out = parse(await recallHandler(graph, { query: 'oauth token' }));

      expect(out.nodes).toHaveLength(1);
      expect(out.nodes[0].id).toBe('a');
      expect(typeof out.nodes[0].score).toBe('number');
      expect(out.vault).toBeUndefined();
    });

    it('routes to the legacy substring path when a metadata filter is present', async () => {
      // A metadata filter forces the substring path (hybrid does not filter on
      // metadata). The tell-tale: the legacy path attaches no fused `score`.
      await storage.insertNode(makeNode({ id: 'a', content: 'token handling', metadata: { area: 'auth' } }));
      await storage.insertNode(makeNode({ id: 'b', content: 'color palette', metadata: { area: 'auth' } }));

      const out = parse(await recallHandler(graph, { query: 'token', metadata: { area: 'auth' } }));

      expect(out.nodes.map((n: any) => n.id)).toEqual(['a']);
      expect(out.nodes[0].score).toBeUndefined();
    });
  });

  describe('JSONLAdapter dense channel (requires embedding model)', () => {
    const TEST_DIR = '/tmp/test-thinking-graph-dense';
    let storage: JSONLAdapter;

    beforeEach(async () => {
      delete process.env.THINKING_GRAPH_EMBEDDINGS;
      if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();
    });

    afterEach(async () => {
      await storage.close();
      if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    });

    it('surfaces a semantically-related node that shares no query tokens', async () => {
      const available = (await embedText('warmup probe')) !== null;
      if (!available) {
        // Embedding model unavailable (offline CI): dense channel cannot be
        // exercised. Lexical fallback is covered elsewhere.
        return;
      }

      await storage.insertNode(makeNode({ id: 'sem', content: 'the canine sprinted across the meadow' }));
      await storage.insertNode(makeNode({ id: 'noise', content: 'quarterly invoice reconciliation spreadsheet' }));

      // "dog running in a field" shares no tokens with the stored sentence.
      const scored = await storage.searchHybrid({ query: 'dog running in a field' });

      expect(scored.map(n => n.id)).toContain('sem');
      expect(scored[0].id).toBe('sem');
    }, 60_000);
  });
});
