import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import type { Session } from '../engine/types.js';
import type { VaultBridge } from '../vault/bridge.js';
import { learnHandler } from './learn.js';
import {
  findExecutionInstances,
  findStoredPlan,
  parseExecutionId,
  resolveExecutionInstance,
  resolveExecutionProgress,
} from './execute-plan.js';

const metadataSchema = z.record(z.unknown());

const decisionOutputSchema = z.object({
  content: z.string(),
  metadata: metadataSchema.optional(),
});

const techDebtOutputSchema = z.object({
  content: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low']).optional(),
  effort: z.string().optional(),
  impact: z.string().optional(),
  metadata: metadataSchema.optional(),
});

export const executeSkillsSchema = z.object({
  executionId: z.string().optional().describe('Execution ID returned by execute-plan for a specific run. Prefer passing this exact value forward once a run has started.'),
  planId: z.string().optional().describe('Plan ID returned by plan-skills'),
  runId: z.string().optional().describe('Execution instance ID for this plan within the project. Required to disambiguate when execute-plan returned availableRunIds.'),
  stepNumber: z.coerce.number().int().min(1),
  invocation: z.string(),
  plugin: z.string(),
  skill: z.string(),
  purpose: z.string().optional(),
  status: z.enum(['completed', 'failed']).default('completed'),
  resultSummary: z.string().describe('Human-readable summary of what the step produced or why it failed'),
  metadata: metadataSchema.optional(),
  decisions: z.array(decisionOutputSchema).optional(),
  techDebt: z.array(techDebtOutputSchema).optional(),
  sessionId: z.string().optional(),
  projectId: z.string().optional(),
});

export type ExecuteSkillsInput = z.infer<typeof executeSkillsSchema>;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

async function resolveSession(graph: ThinkingGraph, sessionId?: string, projectId?: string): Promise<Session> {
  if (!sessionId) return graph.getCurrentSession();
  return (await graph.storage.getSession(sessionId)) ?? graph.createSession({ id: sessionId, projectId });
}

function parseLearnResponse(result: { content: { text: string }[] }) {
  return JSON.parse(result.content[0].text) as { nodeId: string; duplicateOf: string | null };
}

async function getPriorSkillResults(
  graph: ThinkingGraph,
  _sessionId: string,
  projectId: string | undefined,
  executionId: string,
) {
  const result = await graph.findNodes({ type: 'skill_result', projectId, limit: 1000 });
  return result.items.filter(node => asRecord(node.metadata).executionId === executionId);
}

export async function executeSkillsHandler(
  graph: ThinkingGraph,
  input: ExecuteSkillsInput,
  vault?: VaultBridge,
  projectSlug?: string,
) {
  const session = await resolveSession(graph, input.sessionId, input.projectId);
  const parsedExecution = input.executionId ? parseExecutionId(input.executionId) : null;
  const planId = input.planId ?? parsedExecution?.planId;
  const status = input.status ?? 'completed';

  if (input.executionId && !parsedExecution) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: 'Invalid executionId format.' }) }] };
  }

  if (input.planId && parsedExecution && input.planId !== parsedExecution.planId) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: 'planId does not match executionId.' }) }] };
  }

  if (input.runId && parsedExecution && input.runId !== parsedExecution.runId) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: 'runId does not match executionId.' }) }] };
  }

  if (!planId) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: 'executionId or planId is required. When multiple runs exist, pass runId from execute-plan.availableRunIds.' }) }] };
  }

  const storedPlan = await findStoredPlan(graph, session.id, input.projectId, planId);
  if (!storedPlan) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: `No stored plan found for ${planId}. Run execute-plan first.` }) }] };
  }

  let executionId = input.executionId;
  let runId = input.runId ?? parsedExecution?.runId;

  if (executionId) {
    const knownInstances = await findExecutionInstances(graph, input.projectId, planId);
    const matchingInstance = knownInstances.find(instance => instance.executionId === executionId);
    if (!matchingInstance) {
      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({
            status: 'error',
            planId,
            error: `Execution ${executionId} is unknown. Run execute-plan first for this run and reuse its executionId/runId pair.`,
            availableRunIds: knownInstances.map(instance => instance.runId).sort(),
          }),
        }],
      };
    }
    runId = matchingInstance.runId;
  } else {
    const executionInstance = await resolveExecutionInstance(graph, session, input.projectId, storedPlan, input.runId);
    if (!executionInstance.instance) {
      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({
            status: 'error',
            planId,
          error: executionInstance.error,
            availableRunIds: executionInstance.availableRunIds ?? [],
          }),
        }],
      };
    }
    executionId = executionInstance.instance.executionId;
    runId = executionInstance.instance.runId;
  }

  if (!runId) {
    runId = parseExecutionId(executionId)?.runId;
  }

  const progress = await resolveExecutionProgress(graph, session.id, input.projectId, storedPlan, executionId);
  if (!progress.nextStep) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: `Execution ${executionId} is already complete.` }) }] };
  }

  if (progress.blockingGate) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'awaiting_approval',
          executionId,
          planId,
          runId,
          blockedByGate: progress.blockingGate,
          nextStep: progress.nextStep,
          error: `Approval gate ${progress.blockingGate.id} must be approved before step ${progress.nextStep.stepNumber}. Rerun execute-plan with runId ${runId}.`,
        }),
      }],
    };
  }

  if (progress.nextStep.stepNumber !== input.stepNumber) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'error',
          executionId,
          planId,
          runId,
          error: `Step ${input.stepNumber} is out of order. Record step ${progress.nextStep.stepNumber} next.`,
          nextStep: progress.nextStep,
          completedSteps: progress.completedSteps,
        }),
      }],
    };
  }

  if (
    input.invocation !== progress.nextStep.invocation
    || input.plugin !== progress.nextStep.plugin
    || input.skill !== progress.nextStep.skill
  ) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'error',
          executionId,
          planId,
          runId,
          error: `Step ${input.stepNumber} does not match the stored plan entry.`,
          expectedStep: progress.nextStep,
        }),
      }],
    };
  }

  const priorResults = await getPriorSkillResults(graph, session.id, input.projectId, executionId);
  const attempt = priorResults.filter(node => asRecord(node.metadata).stepNumber === input.stepNumber).length + 1;
  const priorStepNode = priorResults
    .filter(node => asRecord(node.metadata).stepNumber === input.stepNumber - 1)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const skillResult = await learnHandler(graph, {
    content: `Step ${input.stepNumber} (${input.invocation}) attempt ${attempt}: ${input.resultSummary}`,
    type: 'skill_result',
    projectId: input.projectId,
    sessionId: session.id,
    metadata: {
      kind: 'skill_execution',
      executionId,
        planId,
        runId,
      stepNumber: input.stepNumber,
      invocation: input.invocation,
      plugin: input.plugin,
      skill: input.skill,
      purpose: input.purpose,
      status,
      attempt,
      ...(input.metadata ?? {}),
    },
  }, vault, projectSlug);
  const skillResultData = parseLearnResponse(skillResult);

  if (priorStepNode) {
    await graph.addEdge({
      sourceId: skillResultData.nodeId,
      targetId: priorStepNode.id,
      type: 'depends_on',
      reasoning: 'Execution order dependency between consecutive steps.',
    });
  }

  const decisionNodeIds: string[] = [];
  for (const decision of input.decisions ?? []) {
    const recorded = await learnHandler(graph, {
      content: decision.content,
      type: 'decision',
      projectId: input.projectId,
      sessionId: session.id,
      metadata: {
        kind: 'skill_output_decision',
        executionId,
        planId,
        runId,
        stepNumber: input.stepNumber,
        invocation: input.invocation,
        sourceSkillResultId: skillResultData.nodeId,
        ...(decision.metadata ?? {}),
      },
    }, vault, projectSlug);
    const recordedData = parseLearnResponse(recorded);
    decisionNodeIds.push(recordedData.nodeId);
    await graph.addEdge({
      sourceId: recordedData.nodeId,
      targetId: skillResultData.nodeId,
      type: 'invoked_by',
      reasoning: 'Decision captured from skill execution output.',
    });
  }

  const techDebtNodeIds: string[] = [];
  for (const debt of input.techDebt ?? []) {
    const recorded = await learnHandler(graph, {
      content: debt.content,
      type: 'tech_debt',
      projectId: input.projectId,
      sessionId: session.id,
      severity: debt.severity,
      effort: debt.effort,
      impact: debt.impact,
      metadata: {
        kind: 'skill_output_tech_debt',
        executionId,
        planId,
        runId,
        stepNumber: input.stepNumber,
        invocation: input.invocation,
        sourceSkillResultId: skillResultData.nodeId,
        ...(debt.metadata ?? {}),
      },
    }, vault, projectSlug);
    const recordedData = parseLearnResponse(recorded);
    techDebtNodeIds.push(recordedData.nodeId);
    await graph.addEdge({
      sourceId: recordedData.nodeId,
      targetId: skillResultData.nodeId,
      type: 'invoked_by',
      reasoning: 'Tech debt captured from skill execution output.',
    });
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        status,
        executionId,
        planId,
        runId,
        skillResultNodeId: skillResultData.nodeId,
        stepNumber: input.stepNumber,
        attempt,
        decisionNodeIds,
        techDebtNodeIds,
        recordedCount: 1 + decisionNodeIds.length + techDebtNodeIds.length,
        nextAction: status === 'failed'
          ? `Fix or rerun ${input.invocation}, then record a successful retry before continuing.`
          : `Rerun execute-plan for ${executionId} to continue with the next step.`,
      }),
    }],
  };
}