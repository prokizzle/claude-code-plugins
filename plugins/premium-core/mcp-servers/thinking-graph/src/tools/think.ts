import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES, EDGE_TYPES } from '../engine/types.js';

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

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
      }),
    }],
  };
}
