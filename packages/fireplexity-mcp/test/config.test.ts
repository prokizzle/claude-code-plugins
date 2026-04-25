import { afterEach, describe, expect, it } from 'vitest';
import { resolveConfig } from '../src/lib/config.js';

describe('resolveConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('throws when FIRECRAWL_API_KEY is missing', () => {
    delete process.env.FIRECRAWL_API_KEY;
    expect(() => resolveConfig()).toThrow(/FIRECRAWL_API_KEY/);
  });

  it('uses sane defaults', () => {
    process.env.FIRECRAWL_API_KEY = 'fc-test';
    delete process.env.FIREPLEXITY_BASE_URL;
    delete process.env.FIREPLEXITY_DEFAULT_MODEL;

    const config = resolveConfig();
    expect(config.baseUrl).toBe('https://api.firecrawl.dev/v2');
    expect(config.defaultModel).toBe('spark-1-mini');
    expect(config.pollIntervalMs).toBe(2000);
    expect(config.maxPollMs).toBe(120000);
  });

  it('accepts model override', () => {
    process.env.FIRECRAWL_API_KEY = 'fc-test';
    process.env.FIREPLEXITY_DEFAULT_MODEL = 'spark-1-pro';

    const config = resolveConfig();
    expect(config.defaultModel).toBe('spark-1-pro');
  });
});
