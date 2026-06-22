import { z } from 'zod';
import type { ThinkingGraph } from '../engine/graph.js';
import { deriveTitle, type VaultBridge } from '../vault/bridge.js';

const coerceBool = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

const RESEARCH_INTENTS = [
  'fact_check',    // Verify a claim or assumption
  'explore',       // Open-ended exploration of a topic
  'compare',       // Compare options, libraries, approaches
  'how_to',        // Find implementation guidance
  'current_state', // Get current state of something (version, status, etc.)
  'grounded_qa',   // Query a curated knowledge base (NotebookLM notebook) — zero hallucinations
] as const;

// Intents that should preferentially route through a NotebookLM notebook when available.
// These are the cases where a curated, citation-backed source is most valuable.
const GROUNDED_PREFERRED_INTENTS = new Set(['how_to', 'fact_check', 'current_state', 'grounded_qa']);

const findingSchema = z.object({
  content: z.string().describe('What was found'),
  source: z.string().optional().describe('URL or citation'),
  confidence: z.enum(['high', 'medium', 'low']).optional(),
});

export const researchSchema = z.object({
  // Phase 1: initiate research
  query: z.string().describe('What to research'),
  intent: z.enum(RESEARCH_INTENTS).default('explore').describe('Research intent — guides tool selection'),
  context: z.string().optional().describe('Why this research matters to the current task'),
  // Phase 2: ingest findings (provide researchId from phase 1)
  researchId: z.string().optional().describe('Node ID from phase 1 — triggers ingestion mode'),
  findings: z.array(findingSchema).optional().describe('Results to store (phase 2)'),
  // Options
  projectId: z.string().optional(),
  scrapeUrls: z.array(z.string()).optional().describe('Specific URLs to extract with `parallel-cli extract`'),
  recencyFilter: z.enum(['hour', 'day', 'week', 'month', 'year']).optional().describe('How recent results should be'),
  domainFilter: z.array(z.string()).optional().describe('Restrict to these domains'),
  notebookId: z.string().optional().describe('Specific NotebookLM notebook ID to query. If omitted, action plan will list notebooks first so the caller can pick the best match.'),
  skipGrounded: coerceBool.optional().describe('Skip NotebookLM step even when it would normally auto-prepend'),
});

export type ResearchInput = z.infer<typeof researchSchema>;

interface ActionStep {
  tool: string;
  description: string;
  args: Record<string, unknown>;
}

// parallel-cli is a shell CLI (run via Bash), not an MCP. Every research/scrape
// step shells out to `parallel-cli`. Recency filters map to `--after-date`.
const RECENCY_TO_DAYS: Record<string, number> = {
  hour: 1,
  day: 1,
  week: 7,
  month: 30,
  year: 365,
};

function afterDateFor(recency?: string): string | undefined {
  if (!recency) return undefined;
  const days = RECENCY_TO_DAYS[recency];
  if (!days) return undefined;
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

// Shell-quote a single argument so queries with spaces/quotes stay intact.
function shq(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function searchFlags(input: ResearchInput, recencyDefault?: string): string {
  const flags: string[] = [];
  const afterDate = afterDateFor(input.recencyFilter ?? recencyDefault);
  if (afterDate) flags.push(`--after-date ${afterDate}`);
  if (input.domainFilter?.length) {
    flags.push(`--include-domains ${input.domainFilter.map(shq).join(',')}`);
  }
  return flags.length ? ` ${flags.join(' ')}` : '';
}

// `parallel-cli research run` has no recency/domain flags (unlike `search`), so
// fold those constraints into the prompt text to avoid silently dropping them.
function withResearchConstraints(query: string, input: ResearchInput): string {
  const parts: string[] = [];
  const afterDate = afterDateFor(input.recencyFilter);
  if (afterDate) parts.push(`Only use sources published on or after ${afterDate}.`);
  if (input.domainFilter?.length) {
    parts.push(`Restrict sources to these domains: ${input.domainFilter.join(', ')}.`);
  }
  return parts.length ? `${query} ${parts.join(' ')}` : query;
}

function buildGroundedSteps(input: ResearchInput): ActionStep[] {
  const steps: ActionStep[] = [];
  const query = input.query;

  // If caller specified a notebookId, select it then ask directly.
  if (input.notebookId) {
    steps.push({
      tool: 'mcp__notebooklm__select_notebook',
      description: 'Select the specified NotebookLM notebook',
      args: { id: input.notebookId },
    });
    steps.push({
      tool: 'mcp__notebooklm__ask_question',
      description: 'Ask NotebookLM (grounded, citation-backed)',
      args: { question: query },
    });
    return steps;
  }

  // Otherwise: search the library for the best match, then the agent picks one and asks.
  steps.push({
    tool: 'mcp__notebooklm__search_notebooks',
    description: 'Find a NotebookLM notebook matching this query. Skip remaining NotebookLM steps if no match.',
    args: { query },
  });
  steps.push({
    tool: 'mcp__notebooklm__ask_question',
    description: 'Ask the selected NotebookLM notebook. Only run after search_notebooks returns a match; fall back to the web-grounded steps below if the library has no relevant notebook.',
    args: { question: query },
  });
  return steps;
}

function buildActionPlan(input: ResearchInput): ActionStep[] {
  const steps: ActionStep[] = [];
  const query = input.query;

  // Grounded NotebookLM path (preferred for how_to / fact_check / current_state / grounded_qa).
  const shouldPrependGrounded =
    !input.skipGrounded && GROUNDED_PREFERRED_INTENTS.has(input.intent ?? 'explore');
  if (shouldPrependGrounded) {
    steps.push(...buildGroundedSteps(input));
  }

  // grounded_qa prefers NotebookLM, but must still work when NotebookLM isn't
  // installed or has no matching notebook — append a web-grounded fallback.
  if (input.intent === 'grounded_qa') {
    steps.push({
      tool: 'Bash',
      description:
        'Fallback (use only if NotebookLM is unavailable or returned no matching notebook): cited answer via parallel-cli research run',
      args: {
        command: `parallel-cli research run --text ${shq(withResearchConstraints(query, input))} --processor pro -o .premium/research/research-grounded`,
      },
    });
    return steps;
  }

  // Choose the parallel-cli command based on intent.
  // search → facts/quick; research run → deep multi-source/reasoning.
  switch (input.intent) {
    case 'fact_check':
      steps.push({
        tool: 'Bash',
        description: 'Quick fact check with citations via parallel-cli search',
        args: {
          command: `parallel-cli search ${shq(query)}${searchFlags(input)}`,
        },
      });
      break;

    case 'compare':
      steps.push({
        tool: 'Bash',
        description: 'Step-by-step comparison with web grounding via parallel-cli research run',
        args: {
          command: `parallel-cli research run --text ${shq(withResearchConstraints(query, input))} --text-description ${shq('step-by-step reasoning')} --processor pro -o .premium/research/research-compare`,
        },
      });
      break;

    case 'explore':
      steps.push({
        tool: 'Bash',
        description: 'Deep multi-source research (30s+) via parallel-cli research run',
        args: {
          command: `parallel-cli research run --text ${shq(withResearchConstraints(query, input))} --processor pro -o .premium/research/research-explore`,
        },
      });
      break;

    case 'how_to':
      steps.push({
        tool: 'Bash',
        description: 'Find implementation guidance via parallel-cli search',
        args: {
          command: `parallel-cli search ${shq(query)} --mode advanced${searchFlags(input)}`,
        },
      });
      break;

    case 'current_state':
      steps.push({
        tool: 'Bash',
        description: 'Get current state with recency filter via parallel-cli search',
        args: {
          command: `parallel-cli search ${shq(query)}${searchFlags(input, 'week')}`,
        },
      });
      break;
  }

  // If specific URLs provided, add parallel-cli extract steps
  if (input.scrapeUrls?.length) {
    for (const url of input.scrapeUrls) {
      steps.push({
        tool: 'Bash',
        description: `Extract clean markdown from ${url} via parallel-cli extract`,
        args: {
          command: `parallel-cli extract ${shq(url)}`,
        },
      });
    }
  }

  // For explore/compare, also suggest a parallel-cli search for additional sources
  if (input.intent === 'explore' || input.intent === 'compare') {
    steps.push({
      tool: 'Bash',
      description: 'Search for additional sources via parallel-cli search',
      args: {
        command: `parallel-cli search ${shq(query)} --max-results 5`,
      },
    });
  }

  return steps;
}

export async function researchHandler(
  graph: ThinkingGraph,
  input: ResearchInput,
  vault?: VaultBridge,
  projectSlug?: string,
) {
  // ── Phase 2: ingest findings ──────────────────────────
  if (input.researchId && input.findings?.length) {
    const researchNode = await graph.getNode(input.researchId);
    if (!researchNode) {
      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({ error: `Research node ${input.researchId} not found` }),
        }],
      };
    }

    const session = await graph.getCurrentSession();
    const storedNodes: string[] = [];
    const vaultPaths: string[] = [];

    for (const finding of input.findings) {
      // Check for duplicates
      const existing = await graph.findSimilar(finding.content, 'research', input.projectId);
      if (existing) {
        storedNodes.push(existing.id);
        continue;
      }

      const node = await graph.addNode({
        type: 'research',
        content: finding.content,
        sessionId: session.id,
        projectId: input.projectId,
        metadata: {
          source: finding.source,
          confidence: finding.confidence,
          researchQuery: researchNode.content,
        },
      });

      // Relate finding back to the research query node
      await graph.addEdge({
        sourceId: node.id,
        targetId: input.researchId,
        type: 'supports',
        reasoning: 'Finding from research query',
      });

      storedNodes.push(node.id);

      // Write finding to Obsidian vault
      if (vault && projectSlug) {
        try {
          const title = deriveTitle(finding.content, `Research ${input.intent}`);
          const vaultPath = vault.write({
            title,
            type: 'research',
            content: finding.content,
            projectSlug,
            metadata: {
              nodeId: node.id,
              researchQuery: researchNode.content,
              intent: input.intent,
              ...(finding.source && { source: finding.source }),
              ...(finding.confidence && { confidence: finding.confidence }),
            },
          });
          vaultPaths.push(vaultPath);
        } catch (err) {
          console.error('Vault write failed for research finding:', err);
        }
      }
    }

    return {
      content: [{
        type: 'text' as const,
        text: JSON.stringify({
          phase: 'ingest',
          researchId: input.researchId,
          storedCount: storedNodes.length,
          nodeIds: storedNodes,
          ...(vaultPaths.length > 0 && { vaultPaths }),
          suggestions: [
            {
              tool: 'relate',
              when: 'Connect these findings to the thoughts/decisions they inform',
              example: {
                sourceId: '<thought nodeId>',
                targetId: storedNodes[0] ?? '<finding nodeId>',
                type: 'depends_on',
                reasoning: 'Decision informed by research',
              },
            },
            {
              tool: 'learn',
              when: 'Promote a key finding to a durable insight that persists cross-project',
              example: {
                content: '<key takeaway>',
                type: 'insight',
                relates: [{ type: 'refines', targetId: input.researchId }],
              },
            },
          ],
        }),
      }],
    };
  }

  // ── Phase 1: initiate research ────────────────────────
  const session = await graph.getCurrentSession();

  const node = await graph.addNode({
    type: 'research',
    content: input.query,
    sessionId: session.id,
    projectId: input.projectId,
    metadata: {
      intent: input.intent,
      context: input.context,
      status: 'pending',
    },
  });

  const actionPlan = buildActionPlan(input);

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        phase: 'initiate',
        researchId: node.id,
        query: input.query,
        intent: input.intent,
        prerequisite:
          'parallel-cli must be installed and authenticated. Install: `npm i -g parallel-cli` (or `pipx install parallel-cli`). Auth: run `parallel-cli login` (device OAuth) or set PARALLEL_API_KEY. Verify with `parallel-cli auth`.',
        actionPlan,
        ingestStep: {
          tool: 'research',
          description: 'After executing the action plan, pipe findings back here',
          args: {
            query: input.query,
            researchId: node.id,
            findings: [
              {
                content: '<summarize what you found>',
                source: '<url or citation>',
                confidence: 'high',
              },
            ],
          },
        },
      }),
    }],
  };
}
