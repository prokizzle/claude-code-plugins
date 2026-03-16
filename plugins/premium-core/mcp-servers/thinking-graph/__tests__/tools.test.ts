import { describe, it, expect, beforeEach } from 'vitest';
import { ThinkingGraph } from '../src/engine/graph';
import { InMemoryAdapter } from '../src/storage/memory';
import { thinkHandler } from '../src/tools/think';
import { relateHandler } from '../src/tools/relate';
import { recallHandler } from '../src/tools/recall';
import { learnHandler } from '../src/tools/learn';
import { exportHandler } from '../src/tools/export';

function parseResponse(result: { content: { text: string }[] }) {
  return JSON.parse(result.content[0].text);
}

describe('tool handlers', () => {
  let graph: ThinkingGraph;

  beforeEach(async () => {
    const storage = new InMemoryAdapter();
    await storage.initialize();
    graph = new ThinkingGraph(storage);
    await graph.createSession({ id: 'test-session', projectId: 'test-project' });
  });

  describe('think', () => {
    it('creates a thought node', async () => {
      const result = await thinkHandler(graph, {
        thought: 'We should use MVI architecture',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.nodeId).toBeTruthy();
      expect(data.thoughtNumber).toBe(1);
      expect(data.nextThoughtNeeded).toBe(true);
    });

    it('supports typed nodes', async () => {
      const result = await thinkHandler(graph, {
        thought: 'Chose Stripe for billing',
        type: 'decision',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: false,
        metadata: { reason: 'better docs' },
      });
      const data = parseResponse(result);
      const node = await graph.getNode(data.nodeId);
      expect(node!.type).toBe('decision');
      expect(node!.metadata).toEqual({ reason: 'better docs' });
    });

    it('creates inline relationships', async () => {
      const first = await thinkHandler(graph, {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
      });
      const firstId = parseResponse(first).nodeId;

      const result = await thinkHandler(graph, {
        thought: 'Second thought that supports first',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false,
        relates: [{ type: 'supports', targetId: firstId }],
      });
      const data = parseResponse(result);
      expect(data.relatedNodes).toBe(1);
    });
  });

  describe('relate', () => {
    it('creates a relationship', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'B', sessionId: 'test-session', metadata: {} });

      const result = await relateHandler(graph, {
        sourceId: a.id,
        targetId: b.id,
        type: 'depends_on',
        reasoning: 'A requires B',
      });
      const data = parseResponse(result);
      expect(data.created).toBe(true);
      expect(data.type).toBe('depends_on');
    });

    it('resolves content search shorthand', async () => {
      await graph.addNode({ type: 'code_fact', content: 'AuthService uses Keychain', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'We should refactor auth', sessionId: 'test-session', metadata: {} });

      const result = await relateHandler(graph, {
        sourceId: b.id,
        targetId: '?AuthService',
        type: 'addresses',
      });
      const data = parseResponse(result);
      expect(data.created).toBe(true);
    });
  });

  describe('recall', () => {
    it('finds nodes by type', async () => {
      await graph.addNode({ type: 'code_fact', content: 'Fact 1', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'decision', content: 'Decision 1', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'code_fact', content: 'Fact 2', sessionId: 'test-session', metadata: {} });

      const result = await recallHandler(graph, { type: 'code_fact' });
      const data = parseResponse(result);
      expect(data.totalCount).toBe(2);
    });

    it('searches by content', async () => {
      await graph.addNode({ type: 'code_fact', content: 'AuthService uses Keychain', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'code_fact', content: 'PaymentService uses Stripe', sessionId: 'test-session', metadata: {} });

      const result = await recallHandler(graph, { query: 'Keychain' });
      const data = parseResponse(result);
      expect(data.totalCount).toBe(1);
    });

    it('traverses related nodes', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'Root', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'Child', sessionId: 'test-session', metadata: {} });
      await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'depends_on' });

      const result = await recallHandler(graph, { relatedTo: a.id, edgeType: 'depends_on', depth: 1 });
      const data = parseResponse(result);
      expect(data.totalCount).toBe(1);
    });
  });

  describe('learn', () => {
    it('stores a code fact', async () => {
      const result = await learnHandler(graph, {
        content: 'AuthService.swift uses Keychain for token storage',
        type: 'code_fact',
        projectId: 'test-project',
        filePath: 'Sources/Auth/AuthService.swift',
        lineRange: [45, 89],
      });
      const data = parseResponse(result);
      expect(data.nodeId).toBeTruthy();
      expect(data.duplicateOf).toBeNull();

      const node = await graph.getNode(data.nodeId);
      expect(node!.metadata).toEqual({
        filePath: 'Sources/Auth/AuthService.swift',
        lineRange: [45, 89],
      });
    });

    it('deduplicates similar content', async () => {
      const first = await learnHandler(graph, {
        content: 'AuthService uses Keychain for secure token storage',
        type: 'code_fact',
        projectId: 'test-project',
      });
      const firstId = parseResponse(first).nodeId;

      const dup = await learnHandler(graph, {
        content: 'AuthService uses Keychain for secure token storage',
        type: 'code_fact',
        projectId: 'test-project',
      });
      const dupData = parseResponse(dup);
      expect(dupData.duplicateOf).toBe(firstId);
    });

    it('stores tech debt with severity', async () => {
      const result = await learnHandler(graph, {
        content: 'Cyclomatic complexity 34 in PaymentService',
        type: 'tech_debt',
        severity: 'high',
        effort: '4 hours',
        impact: 'Hard to maintain and test',
      });
      const data = parseResponse(result);
      const node = await graph.getNode(data.nodeId);
      expect(node!.metadata).toMatchObject({
        severity: 'high',
        effort: '4 hours',
      });
    });
  });

  describe('export', () => {
    it('exports summary', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'tech_debt', content: 'B', sessionId: 'test-session', metadata: {} });

      const result = await exportHandler(graph, { format: 'summary' });
      expect(result.content[0].text).toContain('# Thinking Graph Summary');
      expect(result.content[0].text).toContain('thought: 1');
    });

    it('exports JSON', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });

      const result = await exportHandler(graph, { format: 'json' });
      const data = JSON.parse(result.content[0].text);
      expect(data.nodeCount).toBe(1);
    });
  });
});
