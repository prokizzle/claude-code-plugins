import { setTimeout as sleep } from 'timers/promises';

export type FirecrawlModel = 'spark-1-mini' | 'spark-1-pro';
export type FirecrawlSource = 'web' | 'news' | 'images';

interface FirecrawlClientConfig {
  apiKey: string;
  baseUrl: string;
}

export interface FirecrawlSearchRequest {
  query: string;
  limit?: number;
  sources?: FirecrawlSource[];
  tbs?: string;
  location?: string;
  country?: string;
  scrapeOptions?: {
    formats?: string[];
    onlyMainContent?: boolean;
    maxAge?: number;
  };
}

export interface FirecrawlWebResult {
  title?: string;
  description?: string;
  snippet?: string;
  url: string;
  markdown?: string;
  category?: string;
}

export interface FirecrawlImageResult {
  title?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  url?: string;
  position?: number;
}

export interface FirecrawlNewsResult {
  title?: string;
  snippet?: string;
  url?: string;
  date?: string;
  imageUrl?: string;
  category?: string;
}

export interface FirecrawlSearchResponse {
  success: boolean;
  data?: {
    web?: FirecrawlWebResult[];
    images?: FirecrawlImageResult[];
    news?: FirecrawlNewsResult[];
  };
  id?: string;
  warning?: string | null;
  creditsUsed?: number;
}

export interface FirecrawlAgentStartRequest {
  prompt: string;
  urls?: string[];
  schema?: unknown;
  maxCredits?: number;
  strictConstrainToURLs?: boolean;
  model?: FirecrawlModel;
}

export interface FirecrawlAgentStartResponse {
  success: boolean;
  id: string;
}

export type FirecrawlAgentStatus = 'processing' | 'completed' | 'failed' | 'cancelled';

export interface FirecrawlAgentStatusResponse {
  success: boolean;
  status: FirecrawlAgentStatus;
  data?: unknown;
  model?: FirecrawlModel;
  error?: string;
  expiresAt?: string;
  creditsUsed?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extractErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  const candidates = ['error', 'message', 'detail'];
  for (const key of candidates) {
    const value = payload[key];
    if (typeof value === 'string' && value.trim().length > 0) return value;
  }
  return null;
}

export class FirecrawlClient {
  constructor(private readonly config: FirecrawlClientConfig) {}

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetch(`${this.config.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });

    const rawBody = await response.text();
    let payload: unknown = {};
    if (rawBody) {
      try {
        payload = JSON.parse(rawBody);
      } catch {
        payload = { message: rawBody };
      }
    }

    if (!response.ok) {
      const message = extractErrorMessage(payload) || response.statusText || 'Request failed';
      throw new Error(`Firecrawl API error ${response.status}: ${message}`);
    }

    return payload as T;
  }

  search(request: FirecrawlSearchRequest): Promise<FirecrawlSearchResponse> {
    return this.request<FirecrawlSearchResponse>('/search', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  startAgent(request: FirecrawlAgentStartRequest): Promise<FirecrawlAgentStartResponse> {
    return this.request<FirecrawlAgentStartResponse>('/agent', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  getAgentStatus(jobId: string): Promise<FirecrawlAgentStatusResponse> {
    return this.request<FirecrawlAgentStatusResponse>(`/agent/${jobId}`, {
      method: 'GET',
    });
  }

  async waitForAgent(jobId: string, maxPollMs: number, pollIntervalMs: number): Promise<FirecrawlAgentStatusResponse> {
    const startedAt = Date.now();

    for (;;) {
      const result = await this.getAgentStatus(jobId);
      if (result.status !== 'processing') return result;

      const elapsed = Date.now() - startedAt;
      if (elapsed >= maxPollMs) return result;

      await sleep(Math.min(pollIntervalMs, maxPollMs - elapsed));
    }
  }
}
