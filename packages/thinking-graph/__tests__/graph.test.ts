import { describe, it, expect, beforeEach } from 'vitest';
import { ThinkingGraph } from '../src/engine/graph';
import { InMemoryAdapter } from '../src/storage/memory';

describe('ThinkingGraph', () => {
  let graph: ThinkingGraph;

  beforeEach(async () => {
    const storage = new InMemoryAdapter();
    await storage.initialize();
    graph = new ThinkingGraph(storage);
  });

  describe('nodes', () => {
    it('adds a node with generated UUID', async () => {
      const node = await graph.addNode({
        type: 'thought',
        content: 'We should use MVI',
        sessionId: 's1',
        metadata: {},
      });
      expect(node.id).toBeTruthy();
      expect(node.type).toBe('thought');
      expect(node.createdAt).toBeTruthy();
    });

    it('retrieves a node by ID', async () => {
      const created = await graph.addNode({
        type: 'decision',
        content: 'Chose Stripe',
        sessionId: 's1',
        metadata: { reason: 'better docs' },
      });
      const found = await graph.getNode(created.id);
      expect(found).not.toBeNull();
      expect(found!.content).toBe('Chose Stripe');
    });

    it('finds nodes by type', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 's1', metadata: {} });
      await graph.addNode({ type: 'decision', content: 'B', sessionId: 's1', metadata: {} });
      await graph.addNode({ type: 'thought', content: 'C', sessionId: 's1', metadata: {} });

      const result = await graph.findNodes({ type: 'thought' });
      expect(result.items.length).toBe(2);
    });

    it('searches nodes by content', async () => {
      await graph.addNode({ type: 'code_fact', content: 'AuthService uses Keychain', sessionId: 's1', metadata: {} });
      await graph.addNode({ type: 'code_fact', content: 'PaymentService uses Stripe', sessionId: 's1', metadata: {} });

      const results = await graph.searchNodes('Keychain');
      expect(results.length).toBe(1);
      expect(results[0].content).toContain('Keychain');
    });

    it('auto-adjusts totalThoughts', async () => {
      const node = await graph.addNode({
        type: 'thought',
        content: 'Thought 5',
        sessionId: 's1',
        metadata: {},
        thoughtNumber: 5,
        totalThoughts: 3,
      });
      expect(node.totalThoughts).toBe(5);
    });
  });

  describe('deduplication', () => {
    it('finds similar existing node', async () => {
      await graph.addNode({
        type: 'code_fact',
        content: 'AuthService uses Keychain for secure token storage',
        sessionId: 's1',
        projectId: 'proj-a',
        metadata: {},
      });

      const similar = await graph.findSimilar(
        'AuthService uses Keychain for secure token storage',
        'code_fact',
        'proj-a',
      );
      expect(similar).not.toBeNull();
    });

    it('returns null for dissimilar content', async () => {
      await graph.addNode({
        type: 'code_fact',
        content: 'AuthService uses Keychain for secure token storage',
        sessionId: 's1',
        projectId: 'proj-a',
        metadata: {},
      });

      const similar = await graph.findSimilar(
        'PaymentService integrates with Stripe billing API',
        'code_fact',
        'proj-a',
      );
      expect(similar).toBeNull();
    });
  });

  describe('edges', () => {
    it('creates an edge between nodes', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'A', sessionId: 's1', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'B', sessionId: 's1', metadata: {} });

      const edge = await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'depends_on' });
      expect(edge.created).toBe(true);
      expect(edge.type).toBe('depends_on');
    });

    it('rejects duplicate edges', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'A', sessionId: 's1', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'B', sessionId: 's1', metadata: {} });

      await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'depends_on' });
      const dup = await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'depends_on' });
      expect(dup.created).toBe(false);
    });

    it('retrieves edges in both directions', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'A', sessionId: 's1', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'B', sessionId: 's1', metadata: {} });
      await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'supports' });

      const outgoing = await graph.getEdges(a.id, 'outgoing');
      expect(outgoing.length).toBe(1);

      const incoming = await graph.getEdges(b.id, 'incoming');
      expect(incoming.length).toBe(1);

      const both = await graph.getEdges(a.id, 'both');
      expect(both.length).toBe(1);
    });

    it('traverses dependency chain', async () => {
      const n1 = await graph.addNode({ type: 'thought', content: 'Root', sessionId: 's1', metadata: {} });
      const n2 = await graph.addNode({ type: 'thought', content: 'L1', sessionId: 's1', metadata: {} });
      const n3 = await graph.addNode({ type: 'thought', content: 'L2', sessionId: 's1', metadata: {} });

      await graph.addEdge({ sourceId: n1.id, targetId: n2.id, type: 'depends_on' });
      await graph.addEdge({ sourceId: n2.id, targetId: n3.id, type: 'depends_on' });

      const depth2 = await graph.traverse(n1.id, 'depends_on', 2);
      expect(depth2.length).toBe(2);
    });
  });

  describe('contradictions', () => {
    it('finds contradicting nodes', async () => {
      const a = await graph.addNode({ type: 'decision', content: 'Use Stripe', sessionId: 's1', metadata: {} });
      const b = await graph.addNode({ type: 'decision', content: 'Use Clerk Billing', sessionId: 's1', metadata: {} });
      await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'contradicts', reasoning: 'Cannot use both' });

      const contradictions = await graph.findContradictions('s1');
      expect(contradictions.length).toBe(1);
      expect(contradictions[0].reasoning).toBe('Cannot use both');
    });
  });

  describe('violations', () => {
    it('finds principle violations', async () => {
      const principle = await graph.addNode({
        id: 'principle-dry',
        type: 'principle',
        content: 'DRY',
        sessionId: 'seed',
        metadata: {},
      });
      const code = await graph.addNode({
        type: 'code_fact',
        content: 'Duplicate validation in 3 files',
        sessionId: 's1',
        projectId: 'proj-a',
        metadata: {},
      });
      await graph.addEdge({ sourceId: code.id, targetId: principle.id, type: 'violates' });

      const violations = await graph.findViolations('proj-a');
      expect(violations.length).toBe(1);
      expect(violations[0].principle.content).toBe('DRY');
    });
  });

  describe('sessions', () => {
    it('creates and retrieves sessions', async () => {
      const session = await graph.createSession({ projectId: 'proj-a' });
      expect(session.id).toBeTruthy();

      const current = await graph.getCurrentSession();
      expect(current.id).toBe(session.id);
    });

    it('auto-creates session if none exists', async () => {
      const session = await graph.getCurrentSession();
      expect(session.id).toBeTruthy();
    });
  });

  describe('node with edges', () => {
    it('returns node with edge previews', async () => {
      const a = await graph.addNode({ type: 'decision', content: 'Chose MVI', sessionId: 's1', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'MVI separates concerns', sessionId: 's1', metadata: {} });
      await graph.addEdge({ sourceId: b.id, targetId: a.id, type: 'supports' });

      const result = await graph.getNodeWithEdges(a.id);
      expect(result).not.toBeNull();
      expect(result!.edges.length).toBe(1);
      expect(result!.edges[0].direction).toBe('incoming');
      expect(result!.edges[0].type).toBe('supports');
    });
  });

  describe('export', () => {
    it('exports summary as markdown', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 's1', metadata: {} });
      await graph.addNode({ type: 'tech_debt', content: 'B', sessionId: 's1', metadata: {} });

      const summary = await graph.exportSummary();
      expect(summary).toContain('# Thinking Graph Summary');
      expect(summary).toContain('thought: 1');
      expect(summary).toContain('tech_debt: 1');
    });

    it('exports graph as JSON', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 's1', metadata: {} });
      const exp = await graph.exportGraph();
      expect(exp.nodeCount).toBe(1);
    });
  });

  describe('skill registry', () => {
    it('finds skills for area', async () => {
      await graph.storage.insertSkill({
        id: 'ios-refactor',
        pluginName: 'premium-ios',
        skillName: 'refactor',
        verb: 'refactor',
        invocation: '/premium-ios refactor',
        areas: ['architecture', 'design-tokens'],
        detects: ['needs-work'],
        produces: ['tech_debt'],
        invokes: [],
        platform: 'ios',
      });

      const skills = await graph.getSkillsForArea('architecture', 'ios');
      expect(skills.length).toBe(1);
      expect(skills[0].invocation).toBe('/premium-ios refactor');
    });
  });
});
