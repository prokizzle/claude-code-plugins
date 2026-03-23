import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES, EDGE_TYPES, GLOBAL_NODE_TYPES } from '../engine/types.js';

export const learnSchema = z.object({
  content: z.string().describe('What was learned'),
  type: z.enum(NODE_TYPES).describe('Node type'),
  projectId: z.string().optional(),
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

export async function learnHandler(graph: ThinkingGraph, input: LearnInput) {
  // Check for duplicate
  const existing = await graph.findSimilar(input.content, input.type, input.projectId);
  if (existing) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          nodeId: existing.id,
          type: existing.type,
          relatedCount: 0,
          duplicateOf: existing.id,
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

  const session = await graph.getCurrentSession();

  const node = await graph.addNode({
    type: input.type,
    content: input.content,
    sessionId: session.id,
    projectId: input.projectId,
    metadata,
  });

  // Create relationships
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

  // Suggest writing to the knowledge-graph vault for durable, cross-project knowledge
  const suggestions: { tool: string; when: string; example: Record<string, unknown> }[] = [];

  if (GLOBAL_NODE_TYPES.includes(input.type)) {
    suggestions.push({
      tool: 'kg_create_node',
      when: 'Persist this to the knowledge vault for semantic search, community detection, and cross-project discovery',
      example: {
        title: input.content.slice(0, 60).replace(/[^a-zA-Z0-9 ]/g, ''),
        directory: input.type === 'insight' ? 'Insights' : input.type === 'pattern' ? 'Patterns' : 'Principles',
        content: input.content,
        frontmatter: {
          type: input.type,
          tags: [input.type],
          ...(input.projectId && { project: input.projectId }),
        },
      },
    });
  }

  if (input.type === 'code_fact' && input.filePath) {
    suggestions.push({
      tool: 'kg_create_node',
      when: 'Persist this code fact to the knowledge vault for future recall across projects',
      example: {
        title: input.content.slice(0, 60).replace(/[^a-zA-Z0-9 ]/g, ''),
        directory: 'Code Facts',
        content: input.content,
        frontmatter: {
          type: 'code_fact',
          filePath: input.filePath,
          tags: ['code-fact'],
        },
      },
    });
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        nodeId: node.id,
        type: node.type,
        relatedCount,
        duplicateOf: null,
        ...(suggestions.length > 0 && { suggestions }),
      }),
    }],
  };
}
