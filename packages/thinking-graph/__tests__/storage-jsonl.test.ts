import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { JSONLAdapter } from '../src/storage/jsonl';
import { rmSync, existsSync } from 'fs';
import type { Node, Edge } from '../src/engine/types';

const TEST_DIR = '/tmp/test-thinking-graph-jsonl';

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: `node-${Math.random().toString(36).slice(2, 8)}`,
    type: 'thought',
    content: 'Test thought',
    sessionId: 'session-1',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeEdge(source: string, target: string, overrides: Partial<Edge> = {}): Edge {
  return {
    id: `edge-${Math.random().toString(36).slice(2, 8)}`,
    sourceId: source,
    targetId: target,
    type: 'depends_on',
    weight: 1.0,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('JSONLAdapter', () => {
  let storage: JSONLAdapter;

  beforeEach(async () => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    storage = new JSONLAdapter({ dir: TEST_DIR });
    await storage.initialize();
    await storage.insertSession({ id: 'session-1', startedAt: new Date().toISOString(), lastActiveAt: new Date().toISOString() });
  });

  afterEach(async () => {
    await storage.close();
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  describe('nodes', () => {
    it('inserts and retrieves a node', async () => {
      const node = makeNode({ id: 'n1', content: 'Hello world' });
      await storage.insertNode(node);
      const result = await storage.getNode('n1');
      expect(result).not.toBeNull();
      expect(result!.content).toBe('Hello world');
      expect(result!.type).toBe('thought');
    });

    it('returns null for missing node', async () => {
      expect(await storage.getNode('nonexistent')).toBeNull();
    });

    it('preserves metadata', async () => {
      const node = makeNode({ id: 'n1', metadata: { filePath: 'src/auth.ts', lines: [10, 20] } });
      await storage.insertNode(node);
      const result = await storage.getNode('n1');
      expect(result!.metadata).toEqual({ filePath: 'src/auth.ts', lines: [10, 20] });
    });

    it('queries by type', async () => {
      await storage.insertNode(makeNode({ id: 'n1', type: 'thought' }));
      await storage.insertNode(makeNode({ id: 'n2', type: 'decision' }));
      await storage.insertNode(makeNode({ id: 'n3', type: 'thought' }));
      const result = await storage.queryNodes({ type: 'thought' });
      expect(result.items.length).toBe(2);
    });

    it('searches content by substring', async () => {
      await storage.insertNode(makeNode({ id: 'n1', content: 'AuthService uses Keychain for token storage' }));
      await storage.insertNode(makeNode({ id: 'n2', content: 'PaymentService integrates with Stripe API' }));
      await storage.insertNode(makeNode({ id: 'n3', content: 'Keychain wrapper provides secure access' }));
      const results = await storage.searchContent('Keychain');
      expect(results.length).toBe(2);
      expect(results.map(r => r.id).sort()).toEqual(['n1', 'n3'].sort());
    });

    it('paginates results', async () => {
      for (let i = 0; i < 10; i++) {
        await storage.insertNode(makeNode({ id: `n${i}` }));
      }
      const page = await storage.queryNodes({ limit: 3, offset: 0 });
      expect(page.items.length).toBe(3);
      expect(page.totalCount).toBe(10);
      expect(page.hasMore).toBe(true);
    });
  });

  describe('edges', () => {
    it('inserts and retrieves edges', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));
      const created = await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1' }));
      expect(created).toBe(true);
      const from = await storage.getEdgesFrom('n1');
      expect(from.length).toBe(1);
      expect(from[0].targetId).toBe('n2');
    });

    it('rejects duplicate edges', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));
      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1', type: 'depends_on' }));
      const dup = await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e2', type: 'depends_on' }));
      expect(dup).toBe(false);
    });

    it('traverses edges via BFS', async () => {
      await storage.insertNode(makeNode({ id: 'n1', content: 'Root' }));
      await storage.insertNode(makeNode({ id: 'n2', content: 'Level 1' }));
      await storage.insertNode(makeNode({ id: 'n3', content: 'Level 2' }));
      await storage.insertNode(makeNode({ id: 'n4', content: 'Level 3' }));
      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1' }));
      await storage.insertEdge(makeEdge('n2', 'n3', { id: 'e2' }));
      await storage.insertEdge(makeEdge('n3', 'n4', { id: 'e3' }));

      const depth1 = await storage.traverseEdges('n1', 'depends_on', 1);
      expect(depth1.length).toBe(1);

      const depth3 = await storage.traverseEdges('n1', 'depends_on', 3);
      expect(depth3.length).toBe(3);
      expect(depth3.map(n => n.id)).toEqual(['n2', 'n3', 'n4']);
    });
  });

  describe('persistence', () => {
    it('survives close and reopen', async () => {
      await storage.insertNode(makeNode({ id: 'n1', content: 'Persistent thought' }));
      await storage.close();

      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();

      const node = await storage.getNode('n1');
      expect(node).not.toBeNull();
      expect(node!.content).toBe('Persistent thought');
    });

    it('persists edges across restarts', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));
      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1' }));
      await storage.close();

      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();

      const edges = await storage.getEdgesFrom('n1');
      expect(edges.length).toBe(1);
      expect(edges[0].id).toBe('e1');
    });

    it('deduplicates edges on reload (no double-appending)', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));
      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1', type: 'depends_on' }));
      await storage.close();

      // Reopen and try to insert same edge again
      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();
      const dup = await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e2', type: 'depends_on' }));
      expect(dup).toBe(false);
    });

    it('persists session updates', async () => {
      await storage.updateSession('session-1', { description: 'updated' });
      await storage.close();

      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();

      const session = await storage.getSession('session-1');
      expect(session!.description).toBe('updated');
    });
  });

  describe('skills', () => {
    it('is idempotent on re-insert', async () => {
      const skill = { id: 'sk1', pluginName: 'test', skillName: 'do-thing', invocation: '/do-thing', areas: [], detects: [], produces: [], invokes: [] };
      await storage.insertSkill(skill);
      await storage.insertSkill(skill); // second call should be no-op
      const results = await storage.querySkills({ id: 'sk1' });
      expect(results.length).toBe(1);
    });

    it('persists skills across restarts', async () => {
      const skill = { id: 'sk1', pluginName: 'test', skillName: 'do-thing', invocation: '/do-thing', areas: [], detects: [], produces: [], invokes: [] };
      await storage.insertSkill(skill);
      await storage.close();

      storage = new JSONLAdapter({ dir: TEST_DIR });
      await storage.initialize();
      // Re-seeding should not duplicate
      await storage.insertSkill(skill);

      const results = await storage.querySkills({ id: 'sk1' });
      expect(results.length).toBe(1);
    });
  });

  describe('stats', () => {
    it('counts nodes and edges by type', async () => {
      await storage.insertNode(makeNode({ id: 'n1', type: 'thought' }));
      await storage.insertNode(makeNode({ id: 'n2', type: 'tech_debt' }));
      await storage.insertNode(makeNode({ id: 'n3', type: 'principle' }));
      await storage.insertEdge(makeEdge('n1', 'n3', { id: 'e1', type: 'violates' }));

      const stats = await storage.getStats();
      expect(stats.totalNodes).toBe(3);
      expect(stats.totalEdges).toBe(1);
      expect(stats.techDebtCount).toBe(1);
      expect(stats.principleViolations).toBe(1);
    });
  });
});
