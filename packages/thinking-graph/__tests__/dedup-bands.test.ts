import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryAdapter } from '../src/storage/memory';
import { ThinkingGraph } from '../src/engine/graph';
import { learnHandler } from '../src/tools/learn';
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

function parse(res: { content: { text: string }[] }): any {
  return JSON.parse(res.content[0].text);
}

describe('banded dedup (Jaccard fallback, no embeddings)', () => {
  let storage: InMemoryAdapter;
  let graph: ThinkingGraph;

  beforeEach(() => {
    storage = new InMemoryAdapter();
    graph = new ThinkingGraph(storage);
  });

  describe('findDuplicate', () => {
    it('detects a normalized exact match regardless of case/dash/whitespace', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'AuthService — uses  Keychain' }));

      const dup = await graph.findDuplicate('authservice - uses keychain', 'insight');

      expect(dup).not.toBeNull();
      expect(dup!.band).toBe('exact');
      expect(dup!.node.id).toBe('a');
      expect(dup!.score).toBe(1);
    });

    it('bands a near-identical paraphrase as high', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'one two three four five six seven eight nine ten' }));

      // 10 shared, union 11 → Jaccard 0.909 ≥ 0.9 → high
      const dup = await graph.findDuplicate('one two three four five six seven eight nine ten eleven', 'insight');

      expect(dup).not.toBeNull();
      expect(dup!.band).toBe('high');
    });

    it('bands a partial-overlap paraphrase as borderline', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'alpha beta gamma delta epsilon zeta eta theta' }));

      // 7 shared, union 9 → 0.778 → borderline (0.75..0.9)
      const dup = await graph.findDuplicate('alpha beta gamma delta epsilon zeta eta iota', 'insight');

      expect(dup).not.toBeNull();
      expect(dup!.band).toBe('borderline');
    });

    it('returns null for unrelated content', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'alpha beta gamma delta' }));

      const dup = await graph.findDuplicate('completely different unrelated sentence here', 'insight');

      expect(dup).toBeNull();
    });

    it('never matches degenerate (punctuation/whitespace-only) content', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: '???' }));

      // '!!!' and '???' both tokenize to nothing; without the guard they'd
      // score similarity 1.0 and auto-merge into an unrelated node.
      expect(await graph.findDuplicate('!!!', 'insight')).toBeNull();
      expect(await graph.findDuplicate('   ', 'insight')).toBeNull();
      expect(await graph.findDuplicate('', 'insight')).toBeNull();
    });

    it('scopes candidates by type', async () => {
      await storage.insertNode(makeNode({ id: 'a', type: 'pattern', content: 'shared exact content here' }));

      const dup = await graph.findDuplicate('shared exact content here', 'insight');

      expect(dup).toBeNull();
    });
  });

  describe('reinforceNode', () => {
    it('increments mergeCount and records a distinct variant', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'original fact' }));

      await graph.reinforceNode('a', 'original fact reworded slightly');
      let node = await graph.getNode('a');
      expect(node!.metadata.mergeCount).toBe(1);
      expect(node!.metadata.mergedVariants).toEqual(['original fact reworded slightly']);

      await graph.reinforceNode('a', 'original fact reworded slightly');
      node = await graph.getNode('a');
      expect(node!.metadata.mergeCount).toBe(2);
      // duplicate variant is not stored twice
      expect(node!.metadata.mergedVariants).toEqual(['original fact reworded slightly']);
    });

    it('does not record a variant identical to the node content', async () => {
      await storage.insertNode(makeNode({ id: 'a', content: 'the fact' }));

      await graph.reinforceNode('a', 'The   Fact');
      const node = await graph.getNode('a');
      expect(node!.metadata.mergeCount).toBe(1);
      expect(node!.metadata.mergedVariants).toBeUndefined();
    });
  });

  describe('learnHandler routing', () => {
    it('reinforces and reports a merge on an exact duplicate', async () => {
      const first = parse(await learnHandler(graph, { content: 'GRDB beats SwiftData for CloudKit sharing', type: 'insight' }));
      const dup = parse(await learnHandler(graph, { content: 'GRDB beats SwiftData for CloudKit sharing', type: 'insight' }));

      expect(dup.duplicateOf).toBe(first.nodeId);
      expect(dup.merged).toBe(true);
      expect(dup.band).toBe('exact');

      const node = await graph.getNode(first.nodeId);
      expect(node!.metadata.mergeCount).toBe(1);
    });

    it('does not merge degenerate-content learns into one node', async () => {
      const a = parse(await learnHandler(graph, { content: '???', type: 'insight' }));
      const b = parse(await learnHandler(graph, { content: '!!!', type: 'insight' }));

      expect(b.duplicateOf).toBeNull();
      expect(b.merged).toBeUndefined();
      expect(b.nodeId).not.toBe(a.nodeId);
    });

    it('keeps a borderline near-duplicate but links it with a similar_to edge', async () => {
      const first = parse(await learnHandler(graph, { content: 'alpha beta gamma delta epsilon zeta eta theta', type: 'insight' }));
      const near = parse(await learnHandler(graph, { content: 'alpha beta gamma delta epsilon zeta eta iota', type: 'insight' }));

      expect(near.duplicateOf).toBeNull();
      expect(near.nearDuplicateOf).toBe(first.nodeId);
      expect(near.band).toBe('borderline');
      expect(near.relatedCount).toBe(1); // the auto similar_to edge is counted

      const edges = await graph.getEdges(near.nodeId, 'outgoing', 'similar_to');
      expect(edges.map(e => e.targetId)).toContain(first.nodeId);
    });
  });
});
