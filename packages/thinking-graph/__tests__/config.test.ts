import { describe, it, expect, vi, afterEach } from 'vitest';
import { config } from '../src/config';

describe('config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('exposes scoring defaults', () => {
    expect(config.denseWeight).toBe(0.6);
    expect(config.lexicalWeight).toBe(0.4);
    expect(config.recencyHalfLifeDays).toBe(14);
    expect(config.recencyReward).toBe(0.2);
    expect(config.importanceWeight).toBe(0.3);
    expect(config.importanceHalfMerges).toBe(3);
  });

  it('reads env overrides with numeric coercion', async () => {
    vi.stubEnv('THINKING_GRAPH_IMPORTANCE_WEIGHT', '0.9');
    vi.resetModules();
    const fresh = await import('../src/config');
    expect(fresh.config.importanceWeight).toBe(0.9);
  });

  it('falls back to defaults on invalid env (negative / non-numeric / non-finite)', async () => {
    vi.stubEnv('THINKING_GRAPH_IMPORTANCE_HALF_MERGES', '-3'); // must be > 0
    vi.stubEnv('THINKING_GRAPH_DENSE_WEIGHT', 'not-a-number');
    vi.stubEnv('THINKING_GRAPH_RECENCY_HALF_LIFE_DAYS', 'Infinity');
    vi.resetModules();
    const fresh = await import('../src/config');
    expect(fresh.config.importanceHalfMerges).toBe(3);
    expect(fresh.config.denseWeight).toBe(0.6);
    expect(fresh.config.recencyHalfLifeDays).toBe(14);
  });
});
