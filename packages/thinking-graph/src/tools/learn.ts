import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES, EDGE_TYPES } from '../engine/types.js';
import { deriveTitle, type VaultBridge } from '../vault/bridge.js';

export const learnSchema = z.object({
  content: z.string().describe('What was learned'),
  type: z.enum(NODE_TYPES).describe('Node type'),
  projectId: z.string().optional(),
  sessionId: z.string().optional(),
  filePath: z.string().optional().describe('For code_facts'),
  lineRange: z.tuple([z.coerce.number(), z.coerce.number()]).optional().describe('Line range [start, end]'),
  severity: z.enum(['critical', 'high', 'medium', 'low']).optional().describe('For tech_debt'),
  effort: z.string().optional().describe('Estimated fix effort'),
  impact: z.string().optional().describe('What breaks if unfixed'),
  relates: z.array(z.object({
    type: z.enum(EDGE_TYPES),
    targetId: z.string(),
    reasoning: z.string().optional(),
  })).optional(),
  violatedBy: z.array(z.string()).optional().describe('Node IDs violating this'),
  metadata: z.record(z.unknown()).optional(),
});

export type LearnInput = z.infer<typeof learnSchema>;

export async function learnHandler(
  graph: ThinkingGraph,
  input: LearnInput,
  vault?: VaultBridge,
  projectSlug?: string,
) {
  // Banded duplicate detection (normalized-exact → semantic cosine → Jaccard).
  const dup = await graph.findDuplicate(input.content, input.type, input.projectId);
  if (dup && (dup.band === 'exact' || dup.band === 'high')) {
    // High-confidence duplicate: reinforce the existing node (records the merge,
    // preserves the new phrasing) instead of silently dropping the new content.
    await graph.reinforceNode(dup.node.id, input.content);
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          nodeId: dup.node.id,
          type: dup.node.type,
          relatedCount: 0,
          duplicateOf: dup.node.id,
          merged: true,
          band: dup.band,
        }),
      }],
    };
  }

  // Build metadata from structured fields
  const metadata: Record<string, unknown> = { ...input.metadata };
  if (input.filePath) metadata.filePath = input.filePath;
  if (input.lineRange) metadata.lineRange = input.lineRange;
  if (input.severity) metadata.severity = input.severity;
  if (input.effort) metadata.effort = input.effort;
  if (input.impact) metadata.impact = input.impact;

  const session = input.sessionId
    ? ((await graph.storage.getSession(input.sessionId)) ?? await graph.createSession({ id: input.sessionId, projectId: input.projectId }))
    : await graph.getCurrentSession();

  const node = await graph.addNode({
    type: input.type,
    content: input.content,
    sessionId: session.id,
    projectId: input.projectId,
    metadata,
  });

  // Borderline near-duplicate: keep the new node but link it to the near-dup so
  // the relationship is captured rather than creating a silent parallel copy.
  if (dup && dup.band === 'borderline') {
    await graph.addEdge({
      sourceId: node.id,
      targetId: dup.node.id,
      type: 'similar_to',
      reasoning: `Near-duplicate (score ${dup.score.toFixed(2)})`,
    });
  }

  // Create relationships. The auto-created similar_to edge (borderline path
  // above) counts as a relationship produced by this call.
  let relatedCount = dup?.band === 'borderline' ? 1 : 0;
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

  // Create violation edges
  if (input.violatedBy) {
    for (const violatorId of input.violatedBy) {
      await graph.addEdge({
        sourceId: violatorId,
        targetId: node.id,
        type: 'violates',
      });
      relatedCount++;
    }
  }

  // Write to Obsidian vault (project-scoped)
  let vaultPath: string | null = null;
  if (vault && projectSlug) {
    try {
      const title = deriveTitle(input.content, input.type);
      vaultPath = vault.write({
        title,
        type: input.type,
        content: input.content,
        projectSlug,
        metadata: {
          nodeId: node.id,
          ...(input.filePath && { filePath: input.filePath }),
          ...(input.severity && { severity: input.severity }),
          ...(input.effort && { effort: input.effort }),
          ...(input.impact && { impact: input.impact }),
        },
      });
    } catch (err) {
      // Non-fatal — log and continue
      console.error('Vault write failed:', err);
    }
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        nodeId: node.id,
        type: node.type,
        relatedCount,
        duplicateOf: null,
        ...(dup?.band === 'borderline' && { nearDuplicateOf: dup.node.id, band: 'borderline' }),
        ...(vaultPath && { vaultPath }),
      }),
    }],
  };
}
