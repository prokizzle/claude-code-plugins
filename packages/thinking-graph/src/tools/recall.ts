import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES, EDGE_TYPES } from '../engine/types.js';
import type { ScoredNode } from '../engine/types.js';
import type { VaultBridge, VaultSearchResult } from '../vault/bridge.js';

// Hybrid (semantic + lexical + recency) recall is on by default; set
// THINKING_GRAPH_HYBRID_RECALL=false to force the legacy substring path.
const HYBRID_RECALL_ENABLED = process.env.THINKING_GRAPH_HYBRID_RECALL !== 'false';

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

export async function recallHandler(
  graph: ThinkingGraph,
  input: RecallInput,
  vault?: VaultBridge,
  projectSlug?: string,
) {
  // If relatedTo is specified, use graph traversal (no vault merge needed)
  if (input.relatedTo) {
    const edgeType = input.edgeType
      ? (Array.isArray(input.edgeType) ? input.edgeType[0] : input.edgeType)
      : 'depends_on';
    const depth = input.depth ?? 1;
    const nodes = await graph.traverse(input.relatedTo, edgeType, depth);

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

  // Standard query. Use ranked hybrid recall (semantic + lexical + recency)
  // when there's a text query and no metadata filter (hybrid does not filter on
  // metadata — fall back to the substring path to preserve that semantics).
  const useHybrid = HYBRID_RECALL_ENABLED && !!input.query && !input.metadata;
  const result = useHybrid
    ? await graph.recallHybrid({
        query: input.query!,
        type: input.type,
        sessionId: input.sessionId,
        projectId: input.projectId,
        crossProject: input.crossProject,
        since: input.since,
        limit: input.limit,
        offset: input.offset,
      })
    : await graph.findNodes({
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

  // Enrich with edges; carry the fused score through when present (hybrid path).
  const enriched = await Promise.all(
    result.items.map(async n => {
      const withEdges = await graph.getNodeWithEdges(n.id);
      if (!withEdges) return null;
      const score = (n as Partial<ScoredNode>).score;
      return score === undefined ? withEdges : { ...withEdges, score };
    }),
  );

  // Also search Obsidian vault if query text is provided
  let vaultResults: VaultSearchResult[] = [];
  if (vault && projectSlug && input.query) {
    const typeFilter = input.type
      ? (Array.isArray(input.type) ? input.type[0] : input.type)
      : undefined;
    vaultResults = vault.search(input.query, projectSlug, {
      limit: input.limit ?? 20,
      type: typeFilter,
    });
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        nodes: enriched.filter(Boolean),
        totalCount: result.totalCount,
        hasMore: result.hasMore,
        ...(vaultResults.length > 0 && {
          vault: vaultResults,
          vaultCount: vaultResults.length,
        }),
      }),
    }],
  };
}
