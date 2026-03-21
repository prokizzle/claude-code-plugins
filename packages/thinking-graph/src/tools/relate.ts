import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { EDGE_TYPES } from '../engine/types.js';

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

export const relateSchema = z.object({
  sourceId: z.string().describe('Node ID (prefix with "?" for content search)'),
  targetId: z.string().describe('Node ID, content search, or principle name'),
  type: z.enum(EDGE_TYPES).describe('Relationship type'),
  weight: z.coerce.number().min(0).max(1).optional().describe('Confidence 0-1'),
  reasoning: z.string().optional().describe('Why this relationship exists'),
  bidirectional: coerceBool.optional().describe('Create reverse edge too'),
});

export type RelateInput = z.infer<typeof relateSchema>;

async function resolveId(graph: ThinkingGraph, id: string): Promise<string> {
  if (id.startsWith('?')) {
    const query = id.slice(1);
    // Try principle name first (e.g., "?orthogonality")
    const principleId = `principle-${query.toLowerCase().replace(/\s+/g, '-')}`;
    const principle = await graph.getNode(principleId);
    if (principle) return principleId;

    // Fall back to content search
    const results = await graph.searchNodes(query, 1);
    if (results.length > 0) return results[0].id;
    throw new Error(`No node found matching: ${query}`);
  }
  return id;
}

export async function relateHandler(graph: ThinkingGraph, input: RelateInput) {
  const sourceId = await resolveId(graph, input.sourceId);
  const targetId = await resolveId(graph, input.targetId);

  const result = await graph.addEdge({
    sourceId,
    targetId,
    type: input.type,
    weight: input.weight,
    reasoning: input.reasoning,
  });

  if (input.bidirectional) {
    await graph.addEdge({
      sourceId: targetId,
      targetId: sourceId,
      type: input.type,
      weight: input.weight,
      reasoning: input.reasoning,
    });
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        edgeId: result.id,
        sourceId,
        targetId,
        type: input.type,
        created: result.created,
      }),
    }],
  };
}
