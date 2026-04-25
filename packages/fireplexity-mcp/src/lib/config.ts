import { homedir } from 'os';
import { join } from 'path';
import type { FirecrawlModel } from './firecrawl.js';

export interface FireplexityConfig {
  apiKey: string;
  baseUrl: string;
  pollIntervalMs: number;
  maxPollMs: number;
  defaultModel: FirecrawlModel;
  defaultMaxCredits: number;
}

function expandHome(pathValue: string): string {
  return pathValue.startsWith('~') ? join(homedir(), pathValue.slice(1)) : pathValue;
}

function parseInteger(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

function parseModel(value: string | undefined, fallback: FirecrawlModel): FirecrawlModel {
  if (value === 'spark-1-mini' || value === 'spark-1-pro') return value;
  return fallback;
}

export function resolveConfig(): FireplexityConfig {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    throw new Error('FIRECRAWL_API_KEY is required.');
  }

  const rawBaseUrl = process.env.FIREPLEXITY_BASE_URL || 'https://api.firecrawl.dev/v2';
  const baseUrl = expandHome(rawBaseUrl).replace(/\/+$/, '');

  return {
    apiKey,
    baseUrl,
    pollIntervalMs: parseInteger(process.env.FIREPLEXITY_POLL_INTERVAL_MS, 2000),
    maxPollMs: parseInteger(process.env.FIREPLEXITY_MAX_POLL_MS, 120000),
    defaultModel: parseModel(process.env.FIREPLEXITY_DEFAULT_MODEL, 'spark-1-mini'),
    defaultMaxCredits: parseInteger(process.env.FIREPLEXITY_DEFAULT_MAX_CREDITS, 500),
  };
}
