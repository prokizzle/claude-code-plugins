import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES, EDGE_TYPES, GLOBAL_NODE_TYPES } from '../engine/types.js';
import type { NodeType, GraphStats } from '../engine/types.js';

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

interface Suggestion {
  tool: string;
  when: string;
  example: Record<string, unknown>;
}

interface SkillSuggestion {
  tool: string;
  when: string;
  example: Record<string, unknown>;
}

function buildSuggestions(
  type: NodeType,
  thoughtNumber: number,
  relatedCount: number,
  stats: GraphStats,
  matchedSkills?: SkillSuggestion[],
): Suggestion[] {
  const suggestions: Suggestion[] = [];

  // First thought in session — suggest recall + knowledge vault search
  if (thoughtNumber === 1 && stats.totalNodes > 1) {
    suggestions.push({
      tool: 'recall',
      when: 'Check what the thinking graph already knows before reasoning from scratch',
      example: { query: '<topic>', crossProject: true },
    });
    suggestions.push({
      tool: 'kg_search',
      when: 'Search the knowledge vault for semantically related insights, patterns, and facts from past work',
      example: { query: '<topic>', type: 'semantic', limit: 5 },
    });
  }

  // Decision nodes with no relationships — suggest relate
  if (type === 'decision' && relatedCount === 0) {
    suggestions.push({
      tool: 'relate',
      when: 'Connect this decision to what it depends on or what it supersedes',
      example: { sourceId: '<this nodeId>', targetId: '?<search term>', type: 'depends_on' },
    });
  }

  // Assumption nodes — suggest relate and research to verify
  if (type === 'assumption') {
    suggestions.push({
      tool: 'relate',
      when: 'Link this assumption to the decision or design it supports',
      example: { sourceId: '<this nodeId>', targetId: '?<decision>', type: 'supports' },
    });
    suggestions.push({
      tool: 'research',
      when: 'Verify this assumption with external sources before building on it',
      example: { query: '<the assumption to verify>', intent: 'fact_check' },
    });
  }

  // Detection or tech_debt — suggest relate to violated principle
  if (type === 'detection' || type === 'tech_debt') {
    suggestions.push({
      tool: 'relate',
      when: 'Link to the principle this violates (pre-seeded: SRP, DRY, YAGNI, etc.)',
      example: { sourceId: '<this nodeId>', targetId: '?<principle name>', type: 'violates' },
    });
  }

  // Insight, pattern, or principle — suggest learn to persist cross-project
  if (GLOBAL_NODE_TYPES.includes(type)) {
    suggestions.push({
      tool: 'learn',
      when: 'Persist this so it carries across sessions and projects',
      example: { content: '<the insight>', type },
    });
  }

  // Code fact — suggest learn with file metadata
  if (type === 'code_fact') {
    suggestions.push({
      tool: 'learn',
      when: 'Store this code fact with its file location for future recall',
      example: { content: '<fact>', type: 'code_fact', filePath: '<path>', lineRange: [0, 0] },
    });
  }

  // Research node via think — redirect to the full research tool
  if (type === 'research') {
    suggestions.push({
      tool: 'research',
      when: 'Use the research tool instead — it generates an action plan with `parallel-cli` (search/research run/extract) calls and handles ingestion',
      example: { query: '<what to research>', intent: 'explore' },
    });
  }

  // Generic: if the node has no relationships and there are other nodes, nudge relate
  if (relatedCount === 0 && stats.totalNodes > 2 && type === 'thought') {
    suggestions.push({
      tool: 'relate',
      when: 'Connect this thought to related nodes (use "?<search>" to find by content)',
      example: { sourceId: '<this nodeId>', targetId: '?<search term>', type: 'supports' },
    });
  }

  // If the agent is think-only (no relates, early in session), nudge toward the reasoning skill
  if (relatedCount === 0 && thoughtNumber <= 2 && stats.totalEdges === 0 && stats.totalNodes > 1) {
    suggestions.push({
      tool: 'skill',
      when: 'Load the reasoning skill for structured thinking: recall → think → relate → research → decide → learn',
      example: { skill: 'reasoning' },
    });
  }

  // Append matched skills from the registry
  if (matchedSkills && matchedSkills.length > 0) {
    suggestions.push(...matchedSkills);
  }

  return suggestions;
}

export const thinkSchema = z.object({
  thought: z.string().describe('The reasoning content'),
  type: z.enum(NODE_TYPES).default('thought').describe('Node type'),
  thoughtNumber: z.coerce.number().int().min(1).describe('Current thought number'),
  totalThoughts: z.coerce.number().int().min(1).describe('Estimated total thoughts'),
  nextThoughtNeeded: coerceBool.describe('Whether another step is needed'),
  sessionId: z.string().optional().describe('Session ID (auto-generated if omitted)'),
  projectId: z.string().optional().describe('Project ID (detected from cwd if omitted)'),
  relates: z.array(z.object({
    type: z.enum(EDGE_TYPES),
    targetId: z.string().describe('Node ID or "previous"'),
    reasoning: z.string().optional(),
  })).optional().describe('Inline relationships'),
  metadata: z.record(z.unknown()).optional().describe('Flexible metadata'),
  // Backward compat
  isRevision: coerceBool.optional(),
  revisesThought: z.coerce.number().int().min(1).optional(),
  branchFromThought: z.coerce.number().int().min(1).optional(),
  branchId: z.string().optional(),
  needsMoreThoughts: coerceBool.optional(),
});

export type ThinkInput = z.infer<typeof thinkSchema>;

export async function thinkHandler(graph: ThinkingGraph, input: ThinkInput) {
  const session = input.sessionId
    ? (await graph.storage.getSession(input.sessionId)) ?? await graph.createSession({ id: input.sessionId })
    : await graph.getCurrentSession();

  const node = await graph.addNode({
    type: input.type,
    content: input.thought,
    sessionId: session.id,
    projectId: input.projectId,
    metadata: input.metadata ?? {},
    thoughtNumber: input.thoughtNumber,
    totalThoughts: input.totalThoughts,
    branchId: input.branchId,
    isRevision: input.isRevision,
    revisesThought: input.revisesThought,
  });

  await graph.touchSession(session.id);

  // Create inline relationships
  let relatedCount = 0;
  if (input.relates) {
    for (const rel of input.relates) {
      await graph.addEdge({
        sourceId: node.id,
        targetId: rel.targetId,
        type: rel.type,
        reasoning: rel.reasoning,
      });
      relatedCount++;
    }
  }

  const stats = await graph.storage.getStats();

  // Query skill registry for relevant skills when detection/tech_debt nodes are created
  let matchedSkills: SkillSuggestion[] | undefined;
  const nodeType = input.type ?? 'thought';
  if (nodeType === 'detection' || nodeType === 'tech_debt' || nodeType === 'code_fact') {
    const allSkills = await graph.storage.querySkills({});
    const content = input.thought.toLowerCase();

    // Match skills whose areas overlap with the thought content
    const matches = allSkills.filter(s =>
      s.areas.some(area => content.includes(area.toLowerCase())) ||
      (s.verb && content.includes(s.verb.toLowerCase()))
    );

    if (matches.length > 0) {
      matchedSkills = matches.slice(0, 2).map(s => ({
        tool: 'skill',
        when: `Run \`${s.invocation}\`${s.areas.length > 0 ? ` (covers: ${s.areas.join(', ')})` : ''}`,
        example: { skill: `${s.pluginName}:${s.skillName}`, invocation: s.invocation },
      }));
    }
  }

  const suggestions = buildSuggestions(
    nodeType,
    input.thoughtNumber,
    relatedCount,
    stats,
    matchedSkills,
  );

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        nodeId: node.id,
        thoughtNumber: node.thoughtNumber,
        totalThoughts: node.totalThoughts,
        nextThoughtNeeded: input.nextThoughtNeeded,
        branches: [],
        thoughtHistoryLength: stats.totalNodes,
        relatedNodes: relatedCount,
        ...(suggestions.length > 0 && { suggestions }),
      }),
    }],
  };
}
