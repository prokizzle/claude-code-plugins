#!/usr/bin/env node
import { join } from 'path';
import { homedir } from 'os';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ThinkingGraph } from './engine/graph.js';
import { SQLiteAdapter } from './storage/sqlite.js';
import { InMemoryAdapter } from './storage/memory.js';
import { VaultBridge } from './vault/bridge.js';
import { thinkSchema, thinkHandler } from './tools/think.js';
import { relateSchema, relateHandler } from './tools/relate.js';
import { recallSchema, recallHandler } from './tools/recall.js';
import { learnSchema, learnHandler } from './tools/learn.js';
import { exportSchema, exportHandler } from './tools/export.js';
import { researchSchema, researchHandler } from './tools/research.js';
import { recommendSkillsSchema, recommendSkillsHandler } from './tools/recommend-skills.js';
import { routeSkillsSchema, routeSkillsHandler } from './tools/route-skills.js';
import { planSkillsSchema, planSkillsHandler } from './tools/plan-skills.js';
import { executePlanSchema, executePlanHandler } from './tools/execute-plan.js';
import { executeSkillsSchema, executeSkillsHandler } from './tools/execute-skills.js';
// Legacy compat shim removed — use `think` tool directly

function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
}

// ─── Storage setup ───────────────────────────────────────

const memoryOnly = process.env.THINKING_GRAPH_MEMORY_ONLY === 'true';

const storage = memoryOnly
  ? new InMemoryAdapter()
  : new SQLiteAdapter({
      dbPath: expandHome(process.env.THINKING_GRAPH_PROJECT_DB || '.premium/thinking.db'),
    });

// ─── Vault bridge ────────────────────────────────────────

const vaultPath = expandHome(process.env.THINKING_GRAPH_VAULT_PATH || '~/.premium/vault');
const vault = new VaultBridge(vaultPath);

// Derive project slug from env or DB path (e.g. "feeling-mindful-plugins")
const projectSlug = process.env.THINKING_GRAPH_PROJECT_SLUG
  || deriveProjectSlug(process.env.THINKING_GRAPH_PROJECT_DB || '');

function deriveProjectSlug(dbPath: string): string {
  // Try CWD-based slug: last segment of the working directory
  const cwd = process.cwd();
  const segments = cwd.split('/').filter(Boolean);
  if (segments.length > 0) return segments[segments.length - 1];
  return 'default';
}

// ─── Graph engine ────────────────────────────────────────

const graph = new ThinkingGraph(storage);

// ─── MCP Server ──────────────────────────────────────────

const server = new McpServer({
  name: 'thinking-graph',
  version: '1.0.0',
});

// Register new tools
server.tool('think', 'Record a reasoning step with optional typing, relationships, and metadata. Enhanced version of sequential thinking.', thinkSchema.shape, async (input) => thinkHandler(graph, input as any));
server.tool('relate', 'Create a typed, directional relationship between two nodes in the thinking graph.', relateSchema.shape, async (input) => relateHandler(graph, input as any));
server.tool('recall', 'Query the thinking graph and Obsidian vault — search by text, filter by type, traverse relationships, or search across projects.', recallSchema.shape, async (input) => recallHandler(graph, input as any, vault, projectSlug));
server.tool('learn', 'Store durable knowledge — code facts, tech debt, insights, principles. Writes to both SQLite graph and Obsidian vault.', learnSchema.shape, async (input) => learnHandler(graph, input as any, vault, projectSlug));
server.tool('export', 'Export the thinking graph as JSON or a human-readable markdown summary.', exportSchema.shape, async (input) => exportHandler(graph, input as any));
server.tool('research', 'Research a topic using Perplexity/Firecrawl, then ingest findings into the graph and Obsidian vault. Two-phase: call once to get an action plan, then again with findings to store them.', researchSchema.shape, async (input) => researchHandler(graph, input as any, vault, projectSlug));
server.tool('recommend-skills', 'Recommend installed marketplace skills by area, verb, platform, or what they produce/detect. Use during reasoning to find skills that can help with the current task.', recommendSkillsSchema.shape, async (input) => recommendSkillsHandler(graph, input as any));
server.tool('route-skills', 'Shortlist and rank installed skills for a task using routing heuristics based on platform, verb, areas, detections, and graph context.', routeSkillsSchema.shape, async (input) => routeSkillsHandler(graph, input as any));
server.tool('plan-skills', 'Convert a request into an ordered skill execution plan with explicit approval gates before execution. This tool plans but does not execute skills.', planSkillsSchema.shape, async (input) => planSkillsHandler(graph, input as any));
server.tool('execute-plan', 'Start or resume a planned workflow run: persist plan state, create/select a runId, enforce approval gates, and return the next runnable step. If multiple runs exist, use availableRunIds to choose the right one.', executePlanSchema.shape, async (input) => executePlanHandler(graph, input as any));
server.tool('execute-skills', 'Record the outcome of a planned skill step for a specific executionId/runId, including skill_result, decision, and tech_debt nodes linked back to that run.', executeSkillsSchema.shape, async (input) => executeSkillsHandler(graph, input as any, vault, projectSlug));


// ─── Startup ─────────────────────────────────────────────

async function main() {
  await storage.initialize();
  await graph.seed();

  const transport = new StdioServerTransport();
  await server.connect(transport);

  if (!process.env.DISABLE_THOUGHT_LOGGING) {
    console.error('thinking-graph MCP server started');
    console.error(`  Storage: ${memoryOnly ? 'in-memory' : 'SQLite'}`);
    if (!memoryOnly) {
      console.error(`  DB: ${process.env.THINKING_GRAPH_PROJECT_DB || '.premium/thinking.db'}`);
    }
    console.error(`  Vault: ${vault.root}`);
    console.error(`  Project: ${projectSlug}`);
  }
}

main().catch((err) => {
  console.error('Failed to start thinking-graph:', err);
  process.exit(1);
});
