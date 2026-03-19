import { z } from 'zod';
import { writeFileSync } from 'fs';
import type { ThinkingGraph } from '../engine/graph.js';
import { NODE_TYPES } from '../engine/types.js';

export const exportSchema = z.object({
  format: z.enum(['json', 'summary']).describe('Output format'),
  sessionId: z.string().optional(),
  projectId: z.string().optional(),
  type: z.union([z.enum(NODE_TYPES), z.array(z.enum(NODE_TYPES))]).optional(),
  includeEdges: z.preprocess(
    (v) => (v === 'true' ? true : v === 'false' ? false : v),
    z.boolean(),
  ).optional().default(true),
  outputPath: z.string().optional().describe('Write to file'),
});

export type ExportInput = z.infer<typeof exportSchema>;

export async function exportHandler(graph: ThinkingGraph, input: ExportInput) {
  if (input.format === 'summary') {
    const summary = await graph.exportSummary({
      format: 'summary',
      sessionId: input.sessionId,
      projectId: input.projectId,
      type: input.type,
    });

    if (input.outputPath) {
      writeFileSync(input.outputPath, summary, 'utf-8');
    }

    return {
      content: [{ type: 'text' as const, text: summary }],
    };
  }

  // JSON format
  const data = await graph.exportGraph({
    format: 'json',
    sessionId: input.sessionId,
    projectId: input.projectId,
    type: input.type,
    includeEdges: input.includeEdges,
  });

  const json = JSON.stringify(data, null, 2);

  if (input.outputPath) {
    writeFileSync(input.outputPath, json, 'utf-8');
  }

  return {
    content: [{ type: 'text' as const, text: json }],
  };
}
