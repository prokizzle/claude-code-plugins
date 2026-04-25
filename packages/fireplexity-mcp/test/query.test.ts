import { describe, expect, it } from 'vitest';
import { applyDomainFilters, toTbs } from '../src/lib/query.js';

describe('query helpers', () => {
  it('maps recency filters to tbs values', () => {
    expect(toTbs('hour')).toBe('qdr:h');
    expect(toTbs('day')).toBe('qdr:d');
    expect(toTbs('week')).toBe('qdr:w');
    expect(toTbs('month')).toBe('qdr:m');
    expect(toTbs('year')).toBe('qdr:y');
  });

  it('applies include and exclude domain filters', () => {
    const result = applyDomainFilters('latest ai chips', ['www.nvidia.com', '-reddit.com']);
    expect(result).toContain('site:nvidia.com');
    expect(result).toContain('-site:reddit.com');
  });
});
