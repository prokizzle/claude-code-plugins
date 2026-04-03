import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import type { Node, Session } from '../engine/types.js';
import { buildPlanId, type ApprovalGate, type SkillPlanStep } from './skill-routing.js';

export const skillPlanStepSchema = z.object({
  stepNumber: z.coerce.number().int().min(1),
  invocation: z.string(),
  plugin: z.string(),
  skill: z.string(),
  verb: z.string().optional(),
  purpose: z.string(),
  approvalGateIds: z.array(z.string()),
});

export const approvalGateSchema = z.object({
  id: z.string(),
  title: z.string(),
  beforeStepNumber: z.coerce.number().int().min(1),
  reason: z.string(),
  prompt: z.string(),
});

export const executePlanSchema = z.object({
  planId: z.string().optional().describe('Stable ID returned by plan-skills'),
  runId: z.string().optional().describe('Execution instance ID for this plan within the project. Provide a stable runId when starting parallel runs, and reuse a value from availableRunIds when resuming an ambiguous execution.'),
  request: z.string().optional().describe('Original request used to create the plan'),
  plan: z.array(skillPlanStepSchema).optional().describe('Ordered plan to execute; required the first time unless the plan was already stored'),
  approvalGates: z.array(approvalGateSchema).optional().default([]),
  approvedGateIds: z.array(z.string()).optional().describe('Gate IDs newly approved on this call for the selected run'),
  sessionId: z.string().optional(),
  projectId: z.string().optional(),
});

export type ExecutePlanInput = z.infer<typeof executePlanSchema>;

export interface StoredPlan {
  nodeId: string;
  planId: string;
  request?: string;
  plan: SkillPlanStep[];
  approvalGates: ApprovalGate[];
}

export interface ExecutionProgress {
  approvedGateIds: Set<string>;
  stepResults: Map<number, Node>;
  completedSteps: number[];
  failedStep: { stepNumber: number; node: Node } | null;
  nextStep: SkillPlanStep | null;
  blockingGate: ApprovalGate | null;
}

export interface StoredExecutionInstance {
  nodeId: string;
  executionId: string;
  planId: string;
  runId: string;
  legacy?: boolean;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function normalizeProjectScope(projectId: string | undefined): string {
  return projectId && projectId.trim().length > 0 ? projectId : 'global';
}

function normalizeRunId(runId: string | undefined): string {
  return runId && runId.trim().length > 0 ? runId.trim() : 'run-1';
}

function parseStoredPlan(node: Node): StoredPlan | null {
  const metadata = asRecord(node.metadata);
  if (metadata.kind !== 'execution_plan' || typeof metadata.planId !== 'string') return null;
  if (!Array.isArray(metadata.plan) || !Array.isArray(metadata.approvalGates)) return null;
  return {
    nodeId: node.id,
    planId: metadata.planId,
    request: typeof metadata.request === 'string' ? metadata.request : undefined,
    plan: metadata.plan as SkillPlanStep[],
    approvalGates: metadata.approvalGates as ApprovalGate[],
  };
}

async function resolveSession(graph: ThinkingGraph, sessionId?: string, projectId?: string): Promise<Session> {
  if (!sessionId) return graph.getCurrentSession();
  return (await graph.storage.getSession(sessionId)) ?? graph.createSession({ id: sessionId, projectId });
}

function parseStoredExecutionInstance(node: Node): StoredExecutionInstance | null {
  const metadata = asRecord(node.metadata);
  if (metadata.kind !== 'execution_instance') return null;
  if (typeof metadata.executionId !== 'string' || typeof metadata.planId !== 'string' || typeof metadata.runId !== 'string') {
    return null;
  }
  return {
    nodeId: node.id,
    executionId: metadata.executionId,
    planId: metadata.planId,
    runId: metadata.runId,
  };
}

export function parseExecutionId(executionId: string): { projectScope: string; planId: string; runId: string } | null {
  const prefix = 'execution:';
  if (!executionId.startsWith(prefix)) return null;

  const remainder = executionId.slice(prefix.length);
  const parts = remainder.split(':');
  if (parts.length === 2) {
    return {
      projectScope: parts[0],
      planId: parts[1],
      runId: 'run-1',
    };
  }

  if (parts.length >= 3) {
    return {
      projectScope: parts[0],
      planId: parts[1],
      runId: parts.slice(2).join(':'),
    };
  }

  return null;
}

export async function findStoredPlan(
  graph: ThinkingGraph,
  _sessionId: string,
  projectId: string | undefined,
  planId: string,
): Promise<StoredPlan | null> {
  const result = await graph.findNodes({ type: 'decision', projectId, limit: 500 });
  for (const node of result.items) {
    const stored = parseStoredPlan(node);
    if (stored?.planId === planId) return stored;
  }
  return null;
}

async function ensurePlanStored(
  graph: ThinkingGraph,
  session: Session,
  projectId: string | undefined,
  storedPlan: StoredPlan,
): Promise<StoredPlan> {
  const existing = await findStoredPlan(graph, session.id, projectId, storedPlan.planId);
  if (existing) return existing;
  const node = await graph.addNode({
    type: 'decision',
    content: storedPlan.request
      ? `Execution plan selected for ${storedPlan.request}`
      : `Execution plan ${storedPlan.planId}`,
    sessionId: session.id,
    projectId,
    metadata: {
      kind: 'execution_plan',
      planId: storedPlan.planId,
      request: storedPlan.request,
      plan: storedPlan.plan,
      approvalGates: storedPlan.approvalGates,
    },
  });
  return { ...storedPlan, nodeId: node.id };
}

export function buildExecutionId(planId: string, projectId?: string): string {
  return `execution:${normalizeProjectScope(projectId)}:${planId}:${normalizeRunId(undefined)}`;
}

export function buildExecutionInstanceId(planId: string, projectId: string | undefined, runId?: string): string {
  return `execution:${normalizeProjectScope(projectId)}:${planId}:${normalizeRunId(runId)}`;
}

function buildLegacyExecutionId(planId: string, projectId?: string): string {
  return `execution:${normalizeProjectScope(projectId)}:${planId}`;
}

export async function findExecutionInstances(
  graph: ThinkingGraph,
  projectId: string | undefined,
  planId: string,
): Promise<StoredExecutionInstance[]> {
  const result = await graph.findNodes({ type: 'decision', projectId, limit: 1000 });
  const instances = result.items
    .map(parseStoredExecutionInstance)
    .filter((instance): instance is StoredExecutionInstance => Boolean(instance && instance.planId === planId));

  const legacyExecutionId = buildLegacyExecutionId(planId, projectId);
  const [approvedGateIds, stepResults] = await Promise.all([
    getApprovedGateIds(graph, '', projectId, legacyExecutionId),
    getExecutionResults(graph, '', projectId, legacyExecutionId),
  ]);

  if (approvedGateIds.size > 0 || stepResults.size > 0) {
    const hasExplicitRunOne = instances.some(instance => instance.runId === 'run-1');
    if (!hasExplicitRunOne) {
      instances.push({
        nodeId: '',
        executionId: legacyExecutionId,
        planId,
        runId: 'run-1',
        legacy: true,
      });
    }
  }

  return instances.sort((a, b) => a.runId.localeCompare(b.runId));
}

async function ensureExecutionInstanceStored(
  graph: ThinkingGraph,
  session: Session,
  projectId: string | undefined,
  storedPlan: StoredPlan,
  runId: string,
): Promise<StoredExecutionInstance> {
  const existing = (await findExecutionInstances(graph, projectId, storedPlan.planId))
    .find(instance => instance.runId === runId);
  if (existing) return existing;

  const executionId = buildExecutionInstanceId(storedPlan.planId, projectId, runId);
  const node = await graph.addNode({
    type: 'decision',
    content: `Execution instance ${runId} for ${storedPlan.planId}`,
    sessionId: session.id,
    projectId,
    metadata: {
      kind: 'execution_instance',
      executionId,
      planId: storedPlan.planId,
      runId,
    },
  });
  await graph.addEdge({
    sourceId: node.id,
    targetId: storedPlan.nodeId,
    type: 'supports',
    reasoning: 'Execution instance created for this stored plan.',
  });

  return {
    nodeId: node.id,
    executionId,
    planId: storedPlan.planId,
    runId,
  };
}

export async function resolveExecutionInstance(
  graph: ThinkingGraph,
  session: Session,
  projectId: string | undefined,
  storedPlan: StoredPlan,
  requestedRunId?: string,
): Promise<{ instance?: StoredExecutionInstance; error?: string; availableRunIds?: string[] }> {
  const instances = await findExecutionInstances(graph, projectId, storedPlan.planId);

  if (requestedRunId) {
    const runId = normalizeRunId(requestedRunId);
    const existing = instances.find(instance => instance.runId === runId);
    if (existing) return { instance: existing };
    return { instance: await ensureExecutionInstanceStored(graph, session, projectId, storedPlan, runId) };
  }

  if (instances.length === 0) {
    return { instance: await ensureExecutionInstanceStored(graph, session, projectId, storedPlan, 'run-1') };
  }

  if (instances.length === 1) {
    return { instance: instances[0] };
  }

  return {
    error: `Multiple execution instances exist for ${storedPlan.planId}. Specify runId to continue and reuse one of availableRunIds when resuming.`,
    availableRunIds: instances.map(instance => instance.runId).sort(),
  };
}

export async function getApprovedGateIds(
  graph: ThinkingGraph,
  _sessionId: string,
  projectId: string | undefined,
  executionId: string,
): Promise<Set<string>> {
  const result = await graph.findNodes({ type: 'decision', projectId, limit: 500 });
  const approved = new Set<string>();
  for (const node of result.items) {
    const metadata = asRecord(node.metadata);
    if (metadata.kind === 'approval_gate' && metadata.executionId === executionId && typeof metadata.gateId === 'string') {
      approved.add(metadata.gateId);
    }
  }
  return approved;
}

async function recordApprovals(
  graph: ThinkingGraph,
  session: Session,
  projectId: string | undefined,
  executionId: string,
  plan: StoredPlan,
  gateIds: string[],
): Promise<void> {
  if (gateIds.length === 0) return;
  const existing = await getApprovedGateIds(graph, session.id, projectId, executionId);
  for (const gateId of gateIds) {
    if (existing.has(gateId)) continue;
    const gate = plan.approvalGates.find(candidate => candidate.id === gateId);
    if (!gate) continue;
    const approval = await graph.addNode({
      type: 'decision',
      content: `Approved gate ${gate.title} before step ${gate.beforeStepNumber}`,
      sessionId: session.id,
      projectId,
      metadata: {
        kind: 'approval_gate',
        executionId,
        planId: plan.planId,
        gateId: gate.id,
        beforeStepNumber: gate.beforeStepNumber,
      },
    });
    await graph.addEdge({
      sourceId: approval.id,
      targetId: plan.nodeId,
      type: 'supports',
      reasoning: 'Approval recorded for this execution plan.',
    });
  }
}

export async function getExecutionResults(
  graph: ThinkingGraph,
  _sessionId: string,
  projectId: string | undefined,
  executionId: string,
): Promise<Map<number, Node>> {
  const result = await graph.findNodes({ type: 'skill_result', projectId, limit: 1000 });
  const relevant = result.items
    .filter(node => asRecord(node.metadata).executionId === executionId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const latestByStep = new Map<number, Node>();
  for (const node of relevant) {
    const stepNumber = asRecord(node.metadata).stepNumber;
    if (typeof stepNumber === 'number' && !latestByStep.has(stepNumber)) latestByStep.set(stepNumber, node);
  }
  return latestByStep;
}

export async function resolveExecutionProgress(
  graph: ThinkingGraph,
  sessionId: string,
  projectId: string | undefined,
  storedPlan: StoredPlan,
  executionId: string,
): Promise<ExecutionProgress> {
  const approvedGateIds = await getApprovedGateIds(graph, sessionId, projectId, executionId);
  const stepResults = await getExecutionResults(graph, sessionId, projectId, executionId);
  const completedSteps = [...stepResults.entries()]
    .filter(([, node]) => asRecord(node.metadata).status === 'completed')
    .map(([stepNumber]) => stepNumber)
    .sort((a, b) => a - b);
  const failedEntry = [...stepResults.entries()]
    .find(([, node]) => asRecord(node.metadata).status === 'failed');
  const failedStep = failedEntry
    ? { stepNumber: failedEntry[0], node: failedEntry[1] }
    : null;
  const nextStep = storedPlan.plan.find(step => !completedSteps.includes(step.stepNumber)) ?? null;
  const blockingGate = nextStep
    ? storedPlan.approvalGates.find(gate => gate.beforeStepNumber === nextStep.stepNumber && !approvedGateIds.has(gate.id)) ?? null
    : null;

  return {
    approvedGateIds,
    stepResults,
    completedSteps,
    failedStep,
    nextStep,
    blockingGate,
  };
}

export async function executePlanHandler(graph: ThinkingGraph, input: ExecutePlanInput) {
  const session = await resolveSession(graph, input.sessionId, input.projectId);
  const explicitPlanId = input.planId ?? (input.plan ? buildPlanId({
    request: input.request,
    plan: input.plan as SkillPlanStep[],
    approvalGates: (input.approvalGates ?? []) as ApprovalGate[],
  }) : undefined);

  if (!explicitPlanId) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: 'planId or plan is required' }) }] };
  }

  const suppliedPlan = input.plan
    ? {
        nodeId: '',
        planId: explicitPlanId,
        request: input.request,
        plan: input.plan as SkillPlanStep[],
        approvalGates: (input.approvalGates ?? []) as ApprovalGate[],
      }
    : await findStoredPlan(graph, session.id, input.projectId, explicitPlanId);

  if (!suppliedPlan) {
    return { content: [{ type: 'text' as const, text: JSON.stringify({ status: 'error', error: `No stored plan found for ${explicitPlanId}. Provide the plan structure.` }) }] };
  }

  const storedPlan = await ensurePlanStored(graph, session, input.projectId, suppliedPlan);
  const executionInstance = await resolveExecutionInstance(graph, session, input.projectId, storedPlan, input.runId);
  if (!executionInstance.instance) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'error',
          planId: storedPlan.planId,
          error: executionInstance.error,
          availableRunIds: executionInstance.availableRunIds ?? [],
        }),
      }],
    };
  }
  const { executionId, runId } = executionInstance.instance;

  await recordApprovals(graph, session, input.projectId, executionId, storedPlan, input.approvedGateIds ?? []);

  const progress = await resolveExecutionProgress(graph, session.id, input.projectId, storedPlan, executionId);

  if (progress.failedStep) {
    const { stepNumber, node } = progress.failedStep;
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'failed',
          planId: storedPlan.planId,
          executionId,
          runId,
          approvedGateIds: [...progress.approvedGateIds],
          completedSteps: progress.completedSteps,
          failedStep: {
            stepNumber,
            invocation: asRecord(node.metadata).invocation,
            summary: node.content,
          },
          nextAction: `Investigate step ${stepNumber} and record a successful retry with execute-skills before continuing.`,
        }),
      }],
    };
  }

  if (!progress.nextStep) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'completed',
          planId: storedPlan.planId,
          executionId,
          runId,
          approvedGateIds: [...progress.approvedGateIds],
          completedSteps: progress.completedSteps,
          nextStep: null,
          nextAction: 'Execution is complete.',
        }),
      }],
    };
  }

  if (progress.blockingGate) {
    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          status: 'awaiting_approval',
          planId: storedPlan.planId,
          executionId,
          runId,
          approvedGateIds: [...progress.approvedGateIds],
          completedSteps: progress.completedSteps,
          blockedByGate: progress.blockingGate,
          nextStep: progress.nextStep,
          nextAction: `Approve ${progress.blockingGate.id} and rerun execute-plan with runId ${runId} to continue at step ${progress.nextStep.stepNumber}.`,
        }),
      }],
    };
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        status: 'ready_to_execute',
        planId: storedPlan.planId,
        executionId,
        runId,
          approvedGateIds: [...progress.approvedGateIds],
          completedSteps: progress.completedSteps,
          nextStep: progress.nextStep,
        executeSkillCall: {
          tool: 'execute-skills',
          args: {
            executionId,
            planId: storedPlan.planId,
            runId,
              stepNumber: progress.nextStep.stepNumber,
              invocation: progress.nextStep.invocation,
              plugin: progress.nextStep.plugin,
              skill: progress.nextStep.skill,
              purpose: progress.nextStep.purpose,
            resultSummary: '<summarize what the step produced>',
            status: 'completed',
            decisions: [{ content: '<decision extracted from the skill output>' }],
            techDebt: [{ content: '<tech debt or follow-up surfaced by the step>' }],
          },
        },
          nextAction: `Invoke ${progress.nextStep.invocation}, then record the result with execute-skills using executionId ${executionId} (runId ${runId}).`,
      }),
    }],
  };
}