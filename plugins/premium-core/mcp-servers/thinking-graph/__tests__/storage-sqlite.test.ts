import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SQLiteAdapter } from '../src/storage/sqlite';
import { unlinkSync, existsSync } from 'fs';
import type { Node, Edge, Session } from '../src/engine/types';

const TEST_DB = '/tmp/test-thinking-graph.db';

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

describe('SQLiteAdapter', () => {
  let storage: SQLiteAdapter;

  beforeEach(async () => {
    // Clean up any previous test db
    for (const f of [TEST_DB, `${TEST_DB}-wal`, `${TEST_DB}-shm`]) {
      if (existsSync(f)) unlinkSync(f);
    }
    storage = new SQLiteAdapter({ dbPath: TEST_DB });
    await storage.initialize();
    // Insert default session so FK constraints pass
    await storage.insertSession({ id: 'session-1', startedAt: new Date().toISOString(), lastActiveAt: new Date().toISOString() });
  });

  afterEach(async () => {
    await storage.close();
    for (const f of [TEST_DB, `${TEST_DB}-wal`, `${TEST_DB}-shm`]) {
      if (existsSync(f)) unlinkSync(f);
    }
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

    it('preserves metadata as JSON', async () => {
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

    it('searches with FTS', async () => {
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
      // Need session for FK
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

    it('traverses with recursive CTE', async () => {

      // Chain: n1 -> n2 -> n3 -> n4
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

      // Reopen
      const storage2 = new SQLiteAdapter({ dbPath: TEST_DB });
      await storage2.initialize();

      const node = await storage2.getNode('n1');
      expect(node).not.toBeNull();
      expect(node!.content).toBe('Persistent thought');

      await storage2.close();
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
