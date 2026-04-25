#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { normalizeAnswerPayload, formatAnswer } from './lib/answer.js';
import { resolveConfig } from './lib/config.js';
import { FirecrawlClient, type FirecrawlModel, type FirecrawlWebResult } from './lib/firecrawl.js';
import { applyDomainFilters, toTbs } from './lib/query.js';

const config = resolveConfig();
const client = new FirecrawlClient({
  apiKey: config.apiKey,
  baseUrl: config.baseUrl,
});

const server = new McpServer({
  name: 'fireplexity',
  version: '0.1.0',
});

const recencySchema = z.enum(['hour', 'day', 'week', 'month', 'year']);
const firecrawlModelSchema = z.enum(['spark-1-mini', 'spark-1-pro']);

const searchSchema = z.object({
  query: z.string().min(1).max(500).describe('Search query'),
  max_results: z.number().int().min(1).max(20).optional().describe('Maximum number of results per source (default: 10)'),
  sources: z.array(z.enum(['web', 'news', 'images'])).optional().describe('Sources to search (default: [web])'),
  search_recency_filter: recencySchema.optional().describe('Recency filter: hour/day/week/month/year'),
  search_domain_filter: z.array(z.string()).optional().describe('Domain filters like ["wikipedia.org", "-reddit.com"]'),
  location: z.string().optional().describe('Geo location, e.g. "San Francisco,California,United States"'),
  country: z.string().optional().describe('ISO country code, e.g. "US"'),
  include_markdown: z.boolean().optional().describe('Include markdown scrape content for each result'),
});

const askSchema = z.object({
  query: z.string().min(1).max(500).describe('User question'),
  max_results: z.number().int().min(1).max(12).optional().describe('How many candidate web pages to use as context (default: 8)'),
  search_recency_filter: recencySchema.optional().describe('Recency filter: hour/day/week/month/year'),
  search_domain_filter: z.array(z.string()).optional().describe('Domain filters like ["docs.firecrawl.dev", "-reddit.com"]'),
  max_credits: z.number().int().min(1).max(20000).optional().describe('Agent credit cap for this request'),
  timeout_ms: z.number().int().min(5000).max(300000).optional().describe('Polling timeout before returning processing status'),
  model: firecrawlModelSchema.optional().describe('Agent model override'),
});

const agentStartSchema = z.object({
  prompt: z.string().min(1).max(10000).describe('Prompt describing what to research/extract'),
  urls: z.array(z.string()).optional().describe('Optional URLs to constrain the agent'),
  schema: z.unknown().optional().describe('Optional JSON schema for structured response'),
  max_credits: z.number().int().min(1).max(20000).optional().describe('Maximum credits'),
  strict_constrain_to_urls: z.boolean().optional().describe('If true, agent only visits provided URLs'),
  model: firecrawlModelSchema.optional().describe('Agent model'),
});

const agentStatusSchema = z.object({
  job_id: z.string().describe('Agent job ID'),
});

const ANSWER_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string', description: 'Final response to the user question.' },
    citations: {
      type: 'array',
      description: 'Source list used to support the answer.',
      items: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          title: { type: 'string' },
          snippet: { type: 'string' },
        },
        required: ['url'],
      },
    },
  },
  required: ['answer', 'citations'],
} as const;

type AskInput = z.infer<typeof askSchema>;

function buildSearchQuery(query: string, filters?: string[]): string {
  return applyDomainFilters(query, filters);
}

function sourceHints(webResults: FirecrawlWebResult[]): string {
  if (webResults.length === 0) return 'No pre-fetched URLs were found. You may browse the web as needed.';
  return webResults
    .map((result, index) => `[${index + 1}] ${result.title || result.url} (${result.url})`)
    .join('\n');
}

function buildPrompt(mode: 'ask' | 'reason' | 'research', query: string, webResults: FirecrawlWebResult[]): string {
  const modeInstructions: Record<typeof mode, string> = {
    ask: 'Answer clearly and concisely.',
    reason: 'Answer with explicit logical reasoning and key assumptions.',
    research: 'Provide a deep research-style answer with synthesized insights and important caveats.',
  };

  return [
    'You are Fireplexity, a research assistant.',
    modeInstructions[mode],
    'Use reliable web sources. Include concrete citations with urls.',
    'Return only JSON matching the provided schema.',
    '',
    `User query: ${query}`,
    '',
    'Candidate sources (prefer these first):',
    sourceHints(webResults),
  ].join('\n');
}

function effectiveModel(mode: 'ask' | 'reason' | 'research', model?: FirecrawlModel): FirecrawlModel {
  if (model) return model;
  if (mode === 'ask') return config.defaultModel;
  return 'spark-1-pro';
}

async function runAskLikeMode(mode: 'ask' | 'reason' | 'research', input: AskInput) {
  const query = buildSearchQuery(input.query, input.search_domain_filter);
  const searchResult = await client.search({
    query,
    limit: input.max_results ?? 8,
    sources: ['web'],
    tbs: toTbs(input.search_recency_filter),
  });

  const webResults = searchResult.data?.web ?? [];
  const urls = webResults.map((result) => result.url).filter(Boolean).slice(0, input.max_results ?? 8);
  const prompt = buildPrompt(mode, input.query, webResults);

  const started = await client.startAgent({
    prompt,
    urls: urls.length > 0 ? urls : undefined,
    strictConstrainToURLs: urls.length > 0 ? true : undefined,
    maxCredits: input.max_credits ?? config.defaultMaxCredits,
    model: effectiveModel(mode, input.model),
    schema: ANSWER_SCHEMA,
  });

  const status = await client.waitForAgent(
    started.id,
    input.timeout_ms ?? config.maxPollMs,
    config.pollIntervalMs
  );

  if (status.status === 'processing') {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'processing',
          message: 'Agent run is still processing. Call fireplexity_agent_status with this job_id.',
          job_id: started.id,
        }, null, 2),
      }],
    };
  }

  if (status.status === 'failed' || status.status === 'cancelled') {
    throw new Error(status.error || `Agent job ${started.id} ${status.status}.`);
  }

  const normalized = normalizeAnswerPayload(status.data, webResults);
  const answerText = formatAnswer(normalized.answer, normalized.citations);

  return {
    content: [{
      type: 'text' as const,
      text: answerText,
    }],
  };
}

server.tool(
  'fireplexity_search',
  'Search the web via Firecrawl and return web/news/image results with optional markdown content.',
  searchSchema.shape,
  async (input) => {
    const search = await client.search({
      query: buildSearchQuery(input.query, input.search_domain_filter),
      limit: input.max_results ?? 10,
      sources: input.sources ?? ['web'],
      tbs: toTbs(input.search_recency_filter),
      location: input.location,
      country: input.country,
      scrapeOptions: input.include_markdown
        ? {
            formats: ['markdown'],
            onlyMainContent: true,
            maxAge: 86_400_000,
          }
        : undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(search, null, 2),
      }],
    };
  }
);

server.tool(
  'fireplexity_ask',
  'Perplexity-style ask mode powered by Firecrawl search + agent synthesis with citations.',
  askSchema.shape,
  async (input) => runAskLikeMode('ask', input as AskInput)
);

server.tool(
  'fireplexity_reason',
  'Reasoning mode (Spark 1 Pro by default) for harder questions, with sourced output.',
  askSchema.shape,
  async (input) => runAskLikeMode('reason', input as AskInput)
);

server.tool(
  'fireplexity_research',
  'Deep research mode (Spark 1 Pro) for comprehensive sourced analysis.',
  askSchema.shape,
  async (input) => runAskLikeMode('research', input as AskInput)
);

server.tool(
  'fireplexity_agent_start',
  'Start a Firecrawl agent job asynchronously and return the job ID.',
  agentStartSchema.shape,
  async (input) => {
    const response = await client.startAgent({
      prompt: input.prompt,
      urls: input.urls,
      schema: input.schema,
      maxCredits: input.max_credits,
      strictConstrainToURLs: input.strict_constrain_to_urls,
      model: input.model,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(response, null, 2),
      }],
    };
  }
);

server.tool(
  'fireplexity_agent_status',
  'Get status/details for a Firecrawl agent job.',
  agentStatusSchema.shape,
  async (input) => {
    const status = await client.getAgentStatus(input.job_id);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify(status, null, 2),
      }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('fireplexity MCP server started');
}

main().catch((error) => {
  console.error('Failed to start fireplexity MCP server:', error);
  process.exit(1);
});
