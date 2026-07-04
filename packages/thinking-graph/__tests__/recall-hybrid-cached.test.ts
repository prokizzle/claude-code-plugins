import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryAdapter } from '../src/storage/memory';
import { ThinkingGraph } from '../src/engine/graph';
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

/** InMemoryAdapter with a call counter on the hybrid index. */
class CountingAdapter extends InMemoryAdapter {
  hybridCalls = 0;

  override async searchHybrid(...args: Parameters<NonNullable<InMemoryAdapter['searchHybrid']>>) {
    this.hybridCalls++;
    return super.searchHybrid!(...args);
  }
}

describe('recallHybrid caching', () => {
  let storage: CountingAdapter;
  let graph: ThinkingGraph;

  beforeEach(async () => {
    storage = new CountingAdapter();
    graph = new ThinkingGraph(storage);
    await storage.insertNode(makeNode({ id: 'auth', content: 'authentication token storage flow' }));
  });

  it('serves repeated identical queries from cache', async () => {
    const first = await graph.recallHybrid({ query: 'authentication token' });
    const second = await graph.recallHybrid({ query: 'authentication token' });

    expect(storage.hybridCalls).toBe(1);
    expect(second.items.map(n => n.id)).toEqual(first.items.map(n => n.id));
  });

  it('different queries or filters miss the cache', async () => {
    await graph.recallHybrid({ query: 'authentication token' });
    await graph.recallHybrid({ query: 'authentication token', type: 'insight' });
    await graph.recallHybrid({ query: 'storage flow' });

    expect(storage.hybridCalls).toBe(3);
  });

  it('addNode invalidates the cache', async () => {
    await graph.recallHybrid({ query: 'authentication token' });
    await graph.addNode({ type: 'thought', content: 'new authentication note', sessionId: 's', metadata: {} });
    const after = await graph.recallHybrid({ query: 'authentication token' });

    expect(storage.hybridCalls).toBe(2);
    expect(after.items.length).toBeGreaterThanOrEqual(1);
  });

  it('reinforceNode invalidates the cache', async () => {
    await graph.recallHybrid({ query: 'authentication token' });
    await graph.reinforceNode('auth');
    await graph.recallHybrid({ query: 'authentication token' });

    expect(storage.hybridCalls).toBe(2);
  });

  it('addEdge invalidates the cache', async () => {
    await storage.insertNode(makeNode({ id: 'other', content: 'other node' }));
    await graph.recallHybrid({ query: 'authentication token' });
    await graph.addEdge({ sourceId: 'auth', targetId: 'other', type: 'relates_to' });
    await graph.recallHybrid({ query: 'authentication token' });

    expect(storage.hybridCalls).toBe(2);
  });

  it('concurrent identical queries share one storage call (singleflight)', async () => {
    const [a, b] = await Promise.all([
      graph.recallHybrid({ query: 'authentication token' }),
      graph.recallHybrid({ query: 'authentication token' }),
    ]);

    expect(storage.hybridCalls).toBe(1);
    expect(a.items.map(n => n.id)).toEqual(b.items.map(n => n.id));
  });

  it('cached results are defensive copies — caller mutation cannot corrupt the cache', async () => {
    const first = await graph.recallHybrid({ query: 'authentication token' });
    first.items.length = 0; // hostile caller

    const second = await graph.recallHybrid({ query: 'authentication token' });
    expect(second.items.map(n => n.id)).toEqual(['auth']);
  });

  it('copies are deep — item and metadata mutation cannot corrupt the cache', async () => {
    const first = await graph.recallHybrid({ query: 'authentication token' });
    first.items[0].content = 'vandalized';
    (first.items[0].metadata as Record<string, unknown>).injected = true;

    const second = await graph.recallHybrid({ query: 'authentication token' });
    expect(second.items[0].content).toBe('authentication token storage flow');
    expect((second.items[0].metadata as Record<string, unknown>).injected).toBeUndefined();
  });

  it('equivalent type-filter orderings share one cache entry', async () => {
    await graph.recallHybrid({ query: 'authentication token', type: ['thought', 'insight'] });
    await graph.recallHybrid({ query: 'authentication token', type: ['insight', 'thought'] });

    expect(storage.hybridCalls).toBe(1);
  });

  it('scalar type and one-element array share a cache entry', async () => {
    await graph.recallHybrid({ query: 'authentication token', type: 'thought' });
    await graph.recallHybrid({ query: 'authentication token', type: ['thought'] });

    expect(storage.hybridCalls).toBe(1);
  });

  it('crossProject false and omitted share a cache entry', async () => {
    await graph.recallHybrid({ query: 'authentication token', crossProject: false });
    await graph.recallHybrid({ query: 'authentication token' });

    expect(storage.hybridCalls).toBe(1);
  });

  it('adapter index mutations (background embeds) invalidate the cache', async () => {
    let fire: () => void = () => {};
    class NotifyingAdapter extends CountingAdapter {
      onIndexMutation(listener: () => void): void {
        fire = listener;
      }
    }
    const notifying = new NotifyingAdapter();
    const g = new ThinkingGraph(notifying);
    await notifying.insertNode(makeNode({ id: 'auth', content: 'authentication token storage flow' }));

    await g.recallHybrid({ query: 'authentication token' });
    fire(); // a background embed lands
    await g.recallHybrid({ query: 'authentication token' });

    expect(notifying.hybridCalls).toBe(2);
  });
});
