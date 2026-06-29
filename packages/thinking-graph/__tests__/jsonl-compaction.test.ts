import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { rmSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { JSONLAdapter } from '../src/storage/jsonl';
import type { Node } from '../src/engine/types';

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: 'n1',
    type: 'insight',
    content: 'a stable fact',
    sessionId: 'session-1',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const TEST_DIR = '/tmp/test-thinking-graph-compaction';

function nodeLineCount(): number {
  return readFileSync(join(TEST_DIR, 'nodes.jsonl'), 'utf-8')
    .split('\n')
    .filter(l => l.trim().length > 0).length;
}

describe('JSONL node-file compaction', () => {
  let prevEmbed: string | undefined;

  beforeEach(() => {
    prevEmbed = process.env.THINKING_GRAPH_EMBEDDINGS;
    process.env.THINKING_GRAPH_EMBEDDINGS = 'false';
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
    if (prevEmbed === undefined) delete process.env.THINKING_GRAPH_EMBEDDINGS;
    else process.env.THINKING_GRAPH_EMBEDDINGS = prevEmbed;
  });

  it('rewrites a bloated nodes.jsonl on reload, keeping the latest version', async () => {
    const a = new JSONLAdapter({ dir: TEST_DIR });
    await a.initialize();
    await a.insertNode(makeNode());
    for (let i = 0; i < 250; i++) {
      await a.updateNode('n1', { metadata: { mergeCount: i + 1 } });
    }
    await a.close();

    // 1 insert + 250 update appends.
    expect(nodeLineCount()).toBeGreaterThan(200);

    // Reload triggers compaction (lines >> live node count).
    const b = new JSONLAdapter({ dir: TEST_DIR });
    await b.initialize();

    expect(nodeLineCount()).toBe(1);
    const node = await b.getNode('n1');
    expect(node!.metadata.mergeCount).toBe(250);
    await b.close();
  });

  it('does not compact a small node file', async () => {
    const a = new JSONLAdapter({ dir: TEST_DIR });
    await a.initialize();
    await a.insertNode(makeNode());
    await a.updateNode('n1', { metadata: { mergeCount: 1 } });
    await a.close();

    const before = nodeLineCount();
    const b = new JSONLAdapter({ dir: TEST_DIR });
    await b.initialize();
    expect(nodeLineCount()).toBe(before); // untouched (below threshold)
    await b.close();
  });
});
