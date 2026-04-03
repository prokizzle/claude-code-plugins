import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { routeSkills } from './skill-routing.js';

export const routeSkillsSchema = z.object({
  request: z.string().describe('Task or problem to route to the best installed skill workflow'),
  platform: z.enum(['ios', 'android', 'web', 'all']).optional().describe('Preferred platform filter'),
  goalVerb: z.string().optional().describe('Desired outcome verb such as audit, create, refactor, configure, research, or full'),
  areas: z.array(z.string()).optional().describe('Explicit areas to weight such as accessibility, auth, observability, or copy'),
  currentState: z.enum(['new', 'existing', 'unknown']).optional().describe('Whether the target is greenfield or an existing project'),
  detectedNeeds: z.array(z.string()).optional().describe('Known states such as missing, needs-work, or good'),
  maxCandidates: z.coerce.number().int().min(1).max(10).optional().describe('Maximum ranked candidates to return'),
});

export type RouteSkillsInput = z.infer<typeof routeSkillsSchema>;

export async function routeSkillsHandler(graph: ThinkingGraph, input: RouteSkillsInput) {
  const routed = await routeSkills(graph, input);

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        request: input.request,
        desiredVerb: routed.desiredVerb,
        inferredAreas: routed.inferredAreas,
        heuristicNotes: routed.heuristicNotes,
        candidates: routed.candidates,
      }),
    }],
  };
}