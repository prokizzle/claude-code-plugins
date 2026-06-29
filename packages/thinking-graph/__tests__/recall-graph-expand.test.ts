import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryAdapter } from '../src/storage/memory';
import { ThinkingGraph } from '../src/engine/graph';
import { recallHandler } from '../src/tools/recall';

function parse(res: { content: { text: string }[] }): any {
  return JSON.parse(res.content[0].text);
}

describe('recall graph expansion (multi-hop gating)', () => {
  let storage: InMemoryAdapter;
  let graph: ThinkingGraph;

  beforeEach(async () => {
    storage = new InMemoryAdapter();
    graph = new ThinkingGraph(storage);
    // A is the content hit; B and C are 1-hop typed-edge neighbours of A that do
    // NOT match the query lexically, so they can only arrive via expansion.
    const a = await graph.addNode({ type: 'insight', content: 'auth relies on keychain storage', sessionId: 's1', metadata: {} });
    const b = await graph.addNode({ type: 'code_fact', content: 'enclave hardware module', sessionId: 's1', metadata: {} });
    const c = await graph.addNode({ type: 'decision', content: 'rotate signing keys quarterly', sessionId: 's1', metadata: {} });
    await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'depends_on' });
    await graph.addEdge({ sourceId: a.id, targetId: c.id, type: 'supports' });
  });

  it('pulls in 1-hop neighbours for a multi-hop query', async () => {
    const out = parse(await recallHandler(graph, { query: 'how does auth relate to storage' }));

    expect(out.intent.multiHop).toBe(true);
    expect(out.nodes[0].content).toContain('auth');
    const relatedContents = (out.related ?? []).map((n: any) => n.content);
    expect(relatedContents).toContain('enclave hardware module');
    expect(relatedContents).toContain('rotate signing keys quarterly');
    expect(out.related.every((n: any) => n.graphExpanded === true)).toBe(true);
  });

  it('does not expand for a plain single-entity query', async () => {
    const out = parse(await recallHandler(graph, { query: 'auth keychain storage' }));

    expect(out.intent.multiHop).toBe(false);
    expect(out.related).toBeUndefined();
  });

  it('includes intent on the relatedTo traversal response too', async () => {
    const a = (await storage.queryNodes({ limit: 10 })).items.find(n => n.content.includes('auth'))!;

    const out = parse(await recallHandler(graph, { relatedTo: a.id, edgeType: 'depends_on' }));

    expect(out.intent).toBeDefined();
    expect(out.intent.multiHop).toBe(false);
  });

  it('never includes a node that is already in the content results', async () => {
    const out = parse(await recallHandler(graph, { query: 'how does auth relate to storage' }));
    const nodeIds = new Set(out.nodes.map((n: any) => n.id));
    for (const r of out.related ?? []) {
      expect(nodeIds.has(r.id)).toBe(false);
    }
  });
});
