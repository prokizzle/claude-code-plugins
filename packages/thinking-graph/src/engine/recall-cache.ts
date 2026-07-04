/**
 * TTL + generation cache with singleflight for hybrid recall.
 *
 * Recall is read-heavy and bursty — agents often issue the same query several
 * times within a turn (recall → enrich → re-recall), sometimes concurrently.
 * Entries live until a TTL or any graph write, whichever comes first: writes
 * bump a generation counter and results computed under an older generation are
 * never stored, so a write landing mid-flight cannot poison the cache.
 * Singleflight collapses concurrent identical queries into one storage call.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface Flight<T> {
  promise: Promise<T>;
  generation: number;
}

export class RecallCache<T> {
  private entries = new Map<string, CacheEntry<T>>();
  private inflight = new Map<string, Flight<T>>();
  private generation = 0;

  constructor(
    private ttlMs: number,
    private maxEntries: number,
    private clock: () => number = Date.now,
  ) {}

  /** Drop all cached results — call after any write that can change rankings. */
  invalidate(): void {
    this.generation++;
    this.entries.clear();
    // In-flight promises stay resolvable for their callers, but the generation
    // bump prevents both joining them and storing their results.
    this.inflight.clear();
  }

  async getOrCompute(key: string, compute: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > this.clock()) {
      // LRU touch: re-insert so Map iteration order tracks recency.
      this.entries.delete(key);
      this.entries.set(key, hit);
      return hit.value;
    }
    if (hit) this.entries.delete(key);

    const flying = this.inflight.get(key);
    if (flying && flying.generation === this.generation) {
      return flying.promise;
    }

    const generation = this.generation;
    // Cleanup must run inside the settlement handlers (not a separate chained
    // reaction): the handlers settle `promise` itself, so they run strictly
    // before any joined caller observes the result. A detached cleanup chain
    // leaves a one-microtask window where a caller catching the failure and
    // synchronously retrying would join the already-dead promise.
    const clearInflight = () => {
      if (this.inflight.get(key)?.promise === promise) {
        this.inflight.delete(key);
      }
    };
    const promise = compute().then(
      value => {
        clearInflight();
        // Store only when no write landed while computing — a stale result
        // must be returned to its caller (consistent read) but never cached.
        if (generation === this.generation) {
          this.entries.set(key, { value, expiresAt: this.clock() + this.ttlMs });
          this.evictOverflow();
        }
        return value;
      },
      err => {
        // Failed computes are surfaced to every joined caller and removed so
        // the next call retries instead of re-throwing a cached rejection.
        clearInflight();
        throw err;
      },
    );
    this.inflight.set(key, { promise, generation });
    return promise;
  }

  private evictOverflow(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) return;
      this.entries.delete(oldest);
    }
  }
}

/**
 * Deterministic cache key for a plain-object query: object keys sorted
 * recursively, undefined values dropped (they are absent filters), and
 * primitive arrays sorted — recall's array filters (type, edgeType) are sets,
 * so ['a','b'] and ['b','a'] must hit the same entry. Arrays containing
 * objects keep their order.
 */
export function stableKey(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    const mapped = value.map(sortValue);
    const primitivesOnly = mapped.every(v => v === null || typeof v !== 'object');
    return primitivesOnly ? [...mapped].sort() : mapped;
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) sorted[key] = sortValue(v);
    }
    return sorted;
  }
  return value;
}
