#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ThinkingGraph } from './engine/graph.js';
import { SQLiteAdapter } from './storage/sqlite.js';
import { InMemoryAdapter } from './storage/memory.js';
import { thinkSchema, thinkHandler } from './tools/think.js';
import { relateSchema, relateHandler } from './tools/relate.js';
import { recallSchema, recallHandler } from './tools/recall.js';
import { learnSchema, learnHandler } from './tools/learn.js';
import { exportSchema, exportHandler } from './tools/export.js';
import { researchSchema, researchHandler } from './tools/research.js';
import { recommendSkillsSchema, recommendSkillsHandler } from './tools/recommend-skills.js';
// Legacy compat shim removed — use `think` tool directly

// ─── Storage setup ───────────────────────────────────────

const memoryOnly = process.env.THINKING_GRAPH_MEMORY_ONLY === 'true';

const storage = memoryOnly
  ? new InMemoryAdapter()
  : new SQLiteAdapter({
      dbPath: process.env.THINKING_GRAPH_PROJECT_DB || '.premium/thinking.db',
    });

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
server.tool('recall', 'Query the thinking graph — search by text, filter by type, traverse relationships, or search across projects.', recallSchema.shape, async (input) => recallHandler(graph, input as any));
server.tool('learn', 'Store durable knowledge — code facts, tech debt, insights, principles. Deduplicates similar content.', learnSchema.shape, async (input) => learnHandler(graph, input as any));
server.tool('export', 'Export the thinking graph as JSON or a human-readable markdown summary.', exportSchema.shape, async (input) => exportHandler(graph, input as any));
server.tool('research', 'Research a topic using Perplexity/Firecrawl, then ingest findings into the graph. Two-phase: call once to get an action plan, then again with findings to store them.', researchSchema.shape, async (input) => researchHandler(graph, input as any));
server.tool('recommend-skills', 'Recommend installed marketplace skills by area, verb, platform, or what they produce/detect. Use during reasoning to find skills that can help with the current task.', recommendSkillsSchema.shape, async (input) => recommendSkillsHandler(graph, input as any));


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
  }
}

main().catch((err) => {
  console.error('Failed to start thinking-graph:', err);
  process.exit(1);
});
