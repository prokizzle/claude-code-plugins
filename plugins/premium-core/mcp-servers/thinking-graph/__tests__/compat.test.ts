import { describe, it, expect, beforeEach } from 'vitest';
import { ThinkingGraph } from '../src/engine/graph';
import { InMemoryAdapter } from '../src/storage/memory';
import { compatHandler } from '../src/compat/sequential';

function parseResponse(result: { content: { text: string }[] }) {
  return JSON.parse(result.content[0].text);
}

describe('backward compatibility (sequentialthinking)', () => {
  let graph: ThinkingGraph;

  beforeEach(async () => {
    const storage = new InMemoryAdapter();
    await storage.initialize();
    graph = new ThinkingGraph(storage);
  });

  it('accepts original input format', async () => {
    const result = await compatHandler(graph, {
      thought: 'First thinking step',
      thoughtNumber: 1,
      totalThoughts: 3,
      nextThoughtNeeded: true,
    });
    const data = parseResponse(result);
    expect(data.thoughtNumber).toBe(1);
    expect(data.totalThoughts).toBe(3);
    expect(data.nextThoughtNeeded).toBe(true);
    expect(data.branches).toEqual([]);
    expect(typeof data.thoughtHistoryLength).toBe('number');
  });

  it('returns original output format', async () => {
    const result = await compatHandler(graph, {
      thought: 'A thought',
      thoughtNumber: 1,
      totalThoughts: 1,
      nextThoughtNeeded: false,
    });
    const data = parseResponse(result);

    // Must have exactly these keys for backward compat
    const keys = Object.keys(data).sort();
    expect(keys).toEqual([
      'branches', 'nextThoughtNeeded', 'thoughtHistoryLength',
      'thoughtNumber', 'totalThoughts',
    ]);
  });

  it('persists thoughts as nodes', async () => {
    await compatHandler(graph, {
      thought: 'Thought 1',
      thoughtNumber: 1,
      totalThoughts: 2,
      nextThoughtNeeded: true,
    });
    await compatHandler(graph, {
      thought: 'Thought 2',
      thoughtNumber: 2,
      totalThoughts: 2,
      nextThoughtNeeded: false,
    });

    const stats = await graph.storage.getStats();
    expect(stats.totalNodes).toBe(2);
  });

  it('auto-adjusts totalThoughts', async () => {
    const result = await compatHandler(graph, {
      thought: 'Thought 5 of 3',
      thoughtNumber: 5,
      totalThoughts: 3,
      nextThoughtNeeded: true,
    });
    const data = parseResponse(result);
    expect(data.totalThoughts).toBe(5);
  });

  it('handles branching fields', async () => {
    const result = await compatHandler(graph, {
      thought: 'Branch thought',
      thoughtNumber: 3,
      totalThoughts: 5,
      nextThoughtNeeded: true,
      branchFromThought: 2,
      branchId: 'alt-approach',
    });
    const data = parseResponse(result);
    expect(data.thoughtNumber).toBe(3);
  });

  it('handles revision fields', async () => {
    const result = await compatHandler(graph, {
      thought: 'Revised thought',
      thoughtNumber: 2,
      totalThoughts: 5,
      nextThoughtNeeded: true,
      isRevision: true,
      revisesThought: 1,
    });
    const data = parseResponse(result);
    expect(data.thoughtNumber).toBe(2);
  });
});
