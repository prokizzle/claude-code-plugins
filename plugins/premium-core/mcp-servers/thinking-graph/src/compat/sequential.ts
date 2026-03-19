import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';

/**
 * Backward compatibility shim for the original `sequentialthinking` tool.
 * Maps the old API (thought, thoughtNumber, totalThoughts, nextThoughtNeeded)
 * to the new `think` tool, preserving the original response format.
 */

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

export const sequentialSchema = z.object({
  thought: z.string().describe('The current thinking step'),
  thoughtNumber: z.coerce.number().int().min(1).describe('Current thought number'),
  totalThoughts: z.coerce.number().int().min(1).describe('Estimated total thoughts'),
  nextThoughtNeeded: coerceBool.describe('Whether another step is needed'),
  isRevision: coerceBool.optional(),
  revisesThought: z.coerce.number().int().min(1).optional(),
  branchFromThought: z.coerce.number().int().min(1).optional(),
  branchId: z.string().optional(),
  needsMoreThoughts: coerceBool.optional(),
});

export type SequentialInput = z.infer<typeof sequentialSchema>;

export async function compatHandler(graph: ThinkingGraph, input: SequentialInput) {
  const session = await graph.getCurrentSession();

  const node = await graph.addNode({
    type: 'thought',
    content: input.thought,
    sessionId: session.id,
    metadata: {},
    thoughtNumber: input.thoughtNumber,
    totalThoughts: input.totalThoughts,
    branchId: input.branchId,
    isRevision: input.isRevision,
    revisesThought: input.revisesThought,
  });

  await graph.touchSession(session.id);

  const stats = await graph.storage.getStats();

  // Return exactly the same format as the original server
  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        thoughtNumber: node.thoughtNumber,
        totalThoughts: node.totalThoughts,
        nextThoughtNeeded: input.nextThoughtNeeded,
        branches: [],
        thoughtHistoryLength: stats.totalNodes,
      }),
    }],
  };
}
