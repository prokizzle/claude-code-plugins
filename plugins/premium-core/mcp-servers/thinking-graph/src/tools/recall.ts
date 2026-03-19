import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES, EDGE_TYPES } from '../engine/types.js';

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

export const recallSchema = z.object({
  query: z.string().optional().describe('Full-text search'),
  type: z.union([z.enum(NODE_TYPES), z.array(z.enum(NODE_TYPES))]).optional(),
  sessionId: z.string().optional(),
  projectId: z.string().optional(),
  crossProject: coerceBool.optional().describe('Search across all projects'),
  relatedTo: z.string().optional().describe('Find nodes connected to this ID'),
  edgeType: z.union([z.enum(EDGE_TYPES), z.array(z.enum(EDGE_TYPES))]).optional(),
  direction: z.enum(['outgoing', 'incoming', 'both']).optional(),
  depth: z.coerce.number().int().min(1).optional().describe('Traversal depth'),
  since: z.string().optional().describe('ISO timestamp'),
  metadata: z.record(z.unknown()).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type RecallInput = z.infer<typeof recallSchema>;

export async function recallHandler(graph: ThinkingGraph, input: RecallInput) {
  // If relatedTo is specified, use graph traversal
  if (input.relatedTo) {
    const edgeType = input.edgeType
      ? (Array.isArray(input.edgeType) ? input.edgeType[0] : input.edgeType)
      : 'depends_on';
    const depth = input.depth ?? 1;
    const nodes = await graph.traverse(input.relatedTo, edgeType, depth);

    // Enrich with edge previews
    const enriched = await Promise.all(
      nodes.slice(0, input.limit ?? 20).map(n => graph.getNodeWithEdges(n.id)),
    );

    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          nodes: enriched.filter(Boolean),
          totalCount: nodes.length,
          hasMore: nodes.length > (input.limit ?? 20),
        }),
      }],
    };
  }

  // Standard query
  const result = await graph.findNodes({
    query: input.query,
    type: input.type,
    sessionId: input.sessionId,
    projectId: input.projectId,
    crossProject: input.crossProject,
    since: input.since,
    metadata: input.metadata,
    limit: input.limit,
    offset: input.offset,
  });

  // Enrich each node with 1-depth edge preview
  const enriched = await Promise.all(
    result.items.map(n => graph.getNodeWithEdges(n.id)),
  );

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        nodes: enriched.filter(Boolean),
        totalCount: result.totalCount,
        hasMore: result.hasMore,
      }),
    }],
  };
}
