import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryAdapter } from '../src/storage/memory';
import type { Node, Edge, Session } from '../src/engine/types';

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

describe('InMemoryAdapter', () => {
  let storage: InMemoryAdapter;

  beforeEach(async () => {
    storage = new InMemoryAdapter();
    await storage.initialize();
  });

  describe('nodes', () => {
    it('inserts and retrieves a node', async () => {
      const node = makeNode({ id: 'n1', content: 'Hello world' });
      await storage.insertNode(node);
      const result = await storage.getNode('n1');
      expect(result).not.toBeNull();
      expect(result!.content).toBe('Hello world');
    });

    it('returns null for missing node', async () => {
      expect(await storage.getNode('nonexistent')).toBeNull();
    });

    it('queries by type', async () => {
      await storage.insertNode(makeNode({ id: 'n1', type: 'thought' }));
      await storage.insertNode(makeNode({ id: 'n2', type: 'decision' }));
      await storage.insertNode(makeNode({ id: 'n3', type: 'thought' }));

      const result = await storage.queryNodes({ type: 'thought' });
      expect(result.items.length).toBe(2);
      expect(result.totalCount).toBe(2);
    });

    it('queries by multiple types', async () => {
      await storage.insertNode(makeNode({ id: 'n1', type: 'thought' }));
      await storage.insertNode(makeNode({ id: 'n2', type: 'decision' }));
      await storage.insertNode(makeNode({ id: 'n3', type: 'tech_debt' }));

      const result = await storage.queryNodes({ type: ['thought', 'decision'] });
      expect(result.items.length).toBe(2);
    });

    it('queries by project', async () => {
      await storage.insertNode(makeNode({ id: 'n1', projectId: 'proj-a' }));
      await storage.insertNode(makeNode({ id: 'n2', projectId: 'proj-b' }));

      const result = await storage.queryNodes({ projectId: 'proj-a' });
      expect(result.items.length).toBe(1);
    });

    it('cross-project ignores project filter', async () => {
      await storage.insertNode(makeNode({ id: 'n1', projectId: 'proj-a' }));
      await storage.insertNode(makeNode({ id: 'n2', projectId: 'proj-b' }));

      const result = await storage.queryNodes({ projectId: 'proj-a', crossProject: true });
      expect(result.items.length).toBe(2);
    });

    it('paginates results', async () => {
      for (let i = 0; i < 10; i++) {
        await storage.insertNode(makeNode({ id: `n${i}` }));
      }

      const page1 = await storage.queryNodes({ limit: 3, offset: 0 });
      expect(page1.items.length).toBe(3);
      expect(page1.totalCount).toBe(10);
      expect(page1.hasMore).toBe(true);

      const page2 = await storage.queryNodes({ limit: 3, offset: 9 });
      expect(page2.items.length).toBe(1);
      expect(page2.hasMore).toBe(false);
    });

    it('searches content', async () => {
      await storage.insertNode(makeNode({ id: 'n1', content: 'AuthService uses Keychain' }));
      await storage.insertNode(makeNode({ id: 'n2', content: 'PaymentService uses Stripe' }));

      const results = await storage.searchContent('Keychain');
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('n1');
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

      const to = await storage.getEdgesTo('n2');
      expect(to.length).toBe(1);
      expect(to[0].sourceId).toBe('n1');
    });

    it('rejects duplicate edges', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));

      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1', type: 'depends_on' }));
      const dup = await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e2', type: 'depends_on' }));
      expect(dup).toBe(false);
    });

    it('allows different edge types between same nodes', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));

      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1', type: 'depends_on' }));
      const ok = await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e2', type: 'supports' }));
      expect(ok).toBe(true);
    });

    it('filters edges by type', async () => {
      await storage.insertNode(makeNode({ id: 'n1' }));
      await storage.insertNode(makeNode({ id: 'n2' }));
      await storage.insertNode(makeNode({ id: 'n3' }));

      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1', type: 'depends_on' }));
      await storage.insertEdge(makeEdge('n1', 'n3', { id: 'e2', type: 'contradicts' }));

      const deps = await storage.getEdgesFrom('n1', 'depends_on');
      expect(deps.length).toBe(1);
      expect(deps[0].targetId).toBe('n2');
    });

    it('traverses edges to depth', async () => {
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
      expect(depth1[0].id).toBe('n2');

      const depth3 = await storage.traverseEdges('n1', 'depends_on', 3);
      expect(depth3.length).toBe(3);
    });
  });

  describe('sessions', () => {
    it('inserts and retrieves a session', async () => {
      const session: Session = {
        id: 's1',
        projectId: 'proj-a',
        startedAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      await storage.insertSession(session);
      const result = await storage.getSession('s1');
      expect(result).not.toBeNull();
      expect(result!.projectId).toBe('proj-a');
    });

    it('updates a session', async () => {
      const session: Session = {
        id: 's1',
        startedAt: new Date().toISOString(),
        lastActiveAt: '2024-01-01T00:00:00Z',
      };
      await storage.insertSession(session);
      await storage.updateSession('s1', { lastActiveAt: '2025-01-01T00:00:00Z' });
      const result = await storage.getSession('s1');
      expect(result!.lastActiveAt).toBe('2025-01-01T00:00:00Z');
    });
  });

  describe('skill registry', () => {
    it('inserts and queries skills', async () => {
      await storage.insertSkill({
        id: 'ios-refactor',
        pluginName: 'premium-ios',
        skillName: 'refactor',
        verb: 'refactor',
        invocation: '/premium-ios refactor',
        areas: ['architecture', 'design-tokens'],
        detects: ['needs-work'],
        produces: ['tech_debt', 'code_fact'],
        invokes: ['/premium-core humanize'],
        platform: 'ios',
      });

      const results = await storage.querySkills({ platform: 'ios' });
      expect(results.length).toBe(1);
      expect(results[0].invocation).toBe('/premium-ios refactor');
    });

    it('filters by verb', async () => {
      await storage.insertSkill({
        id: 'ios-init', pluginName: 'premium-ios', skillName: 'init', verb: 'init',
        invocation: '/premium-ios init', areas: [], detects: [], produces: [], invokes: [],
      });
      await storage.insertSkill({
        id: 'ios-audit', pluginName: 'premium-ios', skillName: 'audit', verb: 'audit',
        invocation: '/premium-ios audit', areas: [], detects: [], produces: [], invokes: [],
      });

      const inits = await storage.querySkills({ verb: 'init' });
      expect(inits.length).toBe(1);
    });
  });

  describe('stats', () => {
    it('counts nodes and edges by type', async () => {
      await storage.insertNode(makeNode({ id: 'n1', type: 'thought' }));
      await storage.insertNode(makeNode({ id: 'n2', type: 'tech_debt' }));
      await storage.insertNode(makeNode({ id: 'n3', type: 'tech_debt' }));
      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1', type: 'violates' }));

      const stats = await storage.getStats();
      expect(stats.totalNodes).toBe(3);
      expect(stats.totalEdges).toBe(1);
      expect(stats.nodesByType['tech_debt']).toBe(2);
      expect(stats.techDebtCount).toBe(2);
      expect(stats.principleViolations).toBe(1);
    });
  });

  describe('export', () => {
    it('exports all data', async () => {
      await storage.insertSession({ id: 's1', startedAt: '', lastActiveAt: '' });
      await storage.insertNode(makeNode({ id: 'n1', sessionId: 's1' }));
      await storage.insertNode(makeNode({ id: 'n2', sessionId: 's1' }));
      await storage.insertEdge(makeEdge('n1', 'n2', { id: 'e1' }));

      const exp = await storage.exportAll();
      expect(exp.nodeCount).toBe(2);
      expect(exp.edgeCount).toBe(1);
      expect(exp.sessions.length).toBe(1);
    });

    it('filters export by session', async () => {
      await storage.insertNode(makeNode({ id: 'n1', sessionId: 's1' }));
      await storage.insertNode(makeNode({ id: 'n2', sessionId: 's2' }));

      const exp = await storage.exportAll({ format: 'json', sessionId: 's1' });
      expect(exp.nodeCount).toBe(1);
    });
  });
});
