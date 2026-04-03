import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { buildPlanId, buildSkillPlan } from './skill-routing.js';

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

export const planSkillsSchema = z.object({
  request: z.string().describe('Task or problem to convert into an ordered skill execution plan'),
  platform: z.enum(['ios', 'android', 'web', 'all']).optional().describe('Preferred platform filter'),
  goalVerb: z.string().optional().describe('Desired outcome verb such as audit, create, refactor, configure, research, or full'),
  areas: z.array(z.string()).optional().describe('Explicit areas to weight such as accessibility, auth, observability, or copy'),
  currentState: z.enum(['new', 'existing', 'unknown']).optional().describe('Whether the target is greenfield or an existing project'),
  detectedNeeds: z.array(z.string()).optional().describe('Known states such as missing, needs-work, or good'),
  selectedInvocation: z.string().optional().describe('Force a specific routed invocation when you want the plan built from a chosen candidate'),
  requireApproval: coerceBool.optional().describe('Whether to insert approval gates before execution (default true)'),
  maxCandidates: z.coerce.number().int().min(1).max(10).optional().describe('Maximum ranked candidates to consider during routing'),
});

export type PlanSkillsInput = z.infer<typeof planSkillsSchema>;

export async function planSkillsHandler(graph: ThinkingGraph, input: PlanSkillsInput) {
  const planned = await buildSkillPlan(graph, input);
  const planId = planned.plan.length > 0
    ? buildPlanId({ request: input.request, plan: planned.plan, approvalGates: planned.approvalGates })
    : null;

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        planId,
        request: input.request,
        desiredVerb: planned.desiredVerb,
        inferredAreas: planned.inferredAreas,
        heuristicNotes: planned.heuristicNotes,
        route: planned.route,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        fallbacks: planned.fallbacks,
        executionReady: planned.approvalGates.length === 0,
        nextAction: planned.approvalGates.length > 0
          ? `Request approval for ${planned.approvalGates[0].id} before executing step ${planned.approvalGates[0].beforeStepNumber}.`
          : 'Execution may proceed.',
      }),
    }],
  };
}