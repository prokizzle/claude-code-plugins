import { describe, it, expect } from 'vitest';
import { RecallCache, stableKey } from '../src/engine/recall-cache.js';

function makeClock(start = 0) {
  let now = start;
  return {
    now: () => now,
    advance: (ms: number) => { now += ms; },
  };
}

describe('stableKey', () => {
  it('is insensitive to key order', () => {
    expect(stableKey({ a: 1, b: 'x' })).toBe(stableKey({ b: 'x', a: 1 }));
  });

  it('distinguishes different values', () => {
    expect(stableKey({ a: 1 })).not.toBe(stableKey({ a: 2 }));
  });

  it('ignores undefined values', () => {
    expect(stableKey({ a: 1, b: undefined })).toBe(stableKey({ a: 1 }));
  });

  it('treats primitive arrays as sets (recall array filters are sets)', () => {
    expect(stableKey({ type: ['a', 'b'] })).toBe(stableKey({ type: ['b', 'a'] }));
    expect(stableKey({ type: ['a'] })).not.toBe(stableKey({ type: ['b'] }));
  });

  it('preserves order for arrays of objects', () => {
    expect(stableKey({ a: [{ x: 1 }, { x: 2 }] })).not.toBe(stableKey({ a: [{ x: 2 }, { x: 1 }] }));
  });

  it('handles nested objects', () => {
    expect(stableKey({ a: { x: 1, y: 2 } })).toBe(stableKey({ a: { y: 2, x: 1 } }));
  });
});

describe('RecallCache', () => {
  it('returns cached value within TTL without recomputing', async () => {
    const clock = makeClock();
    const cache = new RecallCache<number>(1000, 10, clock.now);
    let calls = 0;
    const compute = async () => { calls++; return 42; };

    expect(await cache.getOrCompute('k', compute)).toBe(42);
    clock.advance(999);
    expect(await cache.getOrCompute('k', compute)).toBe(42);
    expect(calls).toBe(1);
  });

  it('recomputes after TTL expiry', async () => {
    const clock = makeClock();
    const cache = new RecallCache<number>(1000, 10, clock.now);
    let calls = 0;
    const compute = async () => { calls++; return calls; };

    expect(await cache.getOrCompute('k', compute)).toBe(1);
    clock.advance(1001);
    expect(await cache.getOrCompute('k', compute)).toBe(2);
    expect(calls).toBe(2);
  });

  it('singleflight: concurrent identical queries share one compute', async () => {
    const cache = new RecallCache<number>(1000, 10);
    let calls = 0;
    let release!: (v: number) => void;
    const gate = new Promise<number>(res => { release = res; });
    const compute = () => { calls++; return gate; };

    const [a, b, c] = [
      cache.getOrCompute('k', compute),
      cache.getOrCompute('k', compute),
      cache.getOrCompute('k', compute),
    ];
    release(7);
    expect(await Promise.all([a, b, c])).toEqual([7, 7, 7]);
    expect(calls).toBe(1);
  });

  it('distinct keys do not share flights', async () => {
    const cache = new RecallCache<string>(1000, 10);
    let calls = 0;
    const compute = (v: string) => async () => { calls++; return v; };

    const [a, b] = await Promise.all([
      cache.getOrCompute('k1', compute('one')),
      cache.getOrCompute('k2', compute('two')),
    ]);
    expect([a, b]).toEqual(['one', 'two']);
    expect(calls).toBe(2);
  });

  it('invalidate forces recompute', async () => {
    const cache = new RecallCache<number>(1000, 10);
    let calls = 0;
    const compute = async () => { calls++; return calls; };

    expect(await cache.getOrCompute('k', compute)).toBe(1);
    cache.invalidate();
    expect(await cache.getOrCompute('k', compute)).toBe(2);
  });

  it('does not cache a result computed before an invalidation landed', async () => {
    const cache = new RecallCache<number>(1000, 10);
    let calls = 0;
    let release!: (v: number) => void;
    const gate = new Promise<number>(res => { release = res; });

    const first = cache.getOrCompute('k', () => { calls++; return gate; });
    cache.invalidate(); // write lands while the recall is in flight
    release(1);
    expect(await first).toBe(1); // caller still gets the stale-but-consistent read

    // The stale result must not have been cached.
    expect(await cache.getOrCompute('k', async () => { calls++; return 2; })).toBe(2);
    expect(calls).toBe(2);
  });

  it('does not join an in-flight compute from before an invalidation', async () => {
    const cache = new RecallCache<number>(1000, 10);
    let release!: (v: number) => void;
    const gate = new Promise<number>(res => { release = res; });

    const stale = cache.getOrCompute('k', () => gate);
    cache.invalidate();
    const fresh = cache.getOrCompute('k', async () => 99);
    release(1);
    expect(await stale).toBe(1);
    expect(await fresh).toBe(99);
  });

  it('failed computes are not cached and do not poison the key', async () => {
    const cache = new RecallCache<number>(1000, 10);
    await expect(
      cache.getOrCompute('k', async () => { throw new Error('boom'); }),
    ).rejects.toThrow('boom');
    expect(await cache.getOrCompute('k', async () => 5)).toBe(5);
  });

  it('a synchronous retry from a rejection handler starts a fresh compute', async () => {
    const cache = new RecallCache<number>(1000, 10);
    const first = cache.getOrCompute('k', async () => { throw new Error('boom'); });
    // The retry runs inside the rejection reaction itself — the tightest
    // possible window. It must not join the already-dead in-flight promise.
    const result = await first.catch(() => cache.getOrCompute('k', async () => 5));
    expect(result).toBe(5);
  });

  it('evicts the least recently used entry beyond maxEntries', async () => {
    const clock = makeClock();
    const cache = new RecallCache<number>(10_000, 2, clock.now);
    let calls = 0;
    const compute = async () => { calls++; return calls; };

    await cache.getOrCompute('a', compute); // calls=1
    await cache.getOrCompute('b', compute); // calls=2
    await cache.getOrCompute('a', compute); // touch a (hit)
    await cache.getOrCompute('c', compute); // calls=3, evicts b
    expect(calls).toBe(3);

    await cache.getOrCompute('a', compute); // still cached
    expect(calls).toBe(3);
    await cache.getOrCompute('b', compute); // evicted → recompute
    expect(calls).toBe(4);
  });
});
