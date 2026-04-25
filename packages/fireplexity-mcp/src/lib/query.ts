export type RecencyFilter = 'hour' | 'day' | 'week' | 'month' | 'year';

export function toTbs(filter?: RecencyFilter): string | undefined {
  if (!filter) return undefined;
  const map: Record<RecencyFilter, string> = {
    hour: 'qdr:h',
    day: 'qdr:d',
    week: 'qdr:w',
    month: 'qdr:m',
    year: 'qdr:y',
  };
  return map[filter];
}

function normalizeDomainToken(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');
}

export function applyDomainFilters(query: string, filters?: string[]): string {
  if (!filters || filters.length === 0) return query;

  const operators = filters
    .map(normalizeDomainToken)
    .filter(Boolean)
    .map((domain) => {
      if (domain.startsWith('-')) {
        const cleaned = normalizeDomainToken(domain.slice(1));
        return cleaned ? `-site:${cleaned}` : '';
      }
      return `site:${domain}`;
    })
    .filter(Boolean);

  if (operators.length === 0) return query;
  return `${query} ${operators.join(' ')}`.trim();
}
