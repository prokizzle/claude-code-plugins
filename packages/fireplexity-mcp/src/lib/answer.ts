import type { FirecrawlWebResult } from './firecrawl.js';

export interface Citation {
  url: string;
  title?: string;
  snippet?: string;
}

export interface NormalizedAnswer {
  answer: string;
  citations: Citation[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeCitation(value: unknown): Citation | null {
  if (!isRecord(value)) return null;
  if (typeof value.url !== 'string' || value.url.trim().length === 0) return null;

  return {
    url: value.url,
    title: typeof value.title === 'string' ? value.title : undefined,
    snippet: typeof value.snippet === 'string' ? value.snippet : undefined,
  };
}

export function normalizeAnswerPayload(data: unknown, fallbackSources: FirecrawlWebResult[] = []): NormalizedAnswer {
  let answer = '';
  let citations: Citation[] = [];

  if (typeof data === 'string') {
    answer = data;
  } else if (isRecord(data)) {
    if (typeof data.answer === 'string') answer = data.answer;

    if (Array.isArray(data.citations)) {
      citations = data.citations.map(normalizeCitation).filter((item): item is Citation => item !== null);
    }
  }

  if (!answer) {
    answer = 'No answer was returned by Firecrawl agent.';
  }

  if (citations.length === 0) {
    citations = fallbackSources
      .filter((source) => typeof source.url === 'string')
      .slice(0, 8)
      .map((source) => ({
        url: source.url,
        title: source.title,
        snippet: source.description || source.snippet,
      }));
  }

  return { answer, citations };
}

export function formatAnswer(answer: string, citations: Citation[]): string {
  if (citations.length === 0) return answer;

  const citationLines = citations.map((citation, index) => {
    const title = citation.title || citation.url;
    const snippet = citation.snippet ? ` — ${citation.snippet}` : '';
    return `[${index + 1}] ${title} (${citation.url})${snippet}`;
  });

  return `${answer}\n\nSources:\n${citationLines.join('\n')}`;
}
