import { describe, it, expect, beforeEach } from 'vitest';
import { ThinkingGraph } from '../src/engine/graph';
import { InMemoryAdapter } from '../src/storage/memory';
import { thinkHandler } from '../src/tools/think';
import { relateHandler } from '../src/tools/relate';
import { recallHandler } from '../src/tools/recall';
import { learnHandler } from '../src/tools/learn';
import { exportHandler } from '../src/tools/export';
import { researchHandler } from '../src/tools/research';
import { recommendSkillsHandler } from '../src/tools/recommend-skills';
import { routeSkillsHandler } from '../src/tools/route-skills';
import { planSkillsHandler } from '../src/tools/plan-skills';
import { executePlanHandler } from '../src/tools/execute-plan';
import { executeSkillsHandler } from '../src/tools/execute-skills';

function parseResponse(result: { content: { text: string }[] }) {
  return JSON.parse(result.content[0].text);
}

describe('tool handlers', () => {
  let graph: ThinkingGraph;

  beforeEach(async () => {
    const storage = new InMemoryAdapter();
    await storage.initialize();
    graph = new ThinkingGraph(storage);
    await graph.createSession({ id: 'test-session', projectId: 'test-project' });
  });

  describe('think', () => {
    it('creates a thought node', async () => {
      const result = await thinkHandler(graph, {
        thought: 'We should use MVI architecture',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.nodeId).toBeTruthy();
      expect(data.thoughtNumber).toBe(1);
      expect(data.nextThoughtNeeded).toBe(true);
    });

    it('supports typed nodes', async () => {
      const result = await thinkHandler(graph, {
        thought: 'Chose Stripe for billing',
        type: 'decision',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: false,
        metadata: { reason: 'better docs' },
      });
      const data = parseResponse(result);
      const node = await graph.getNode(data.nodeId);
      expect(node!.type).toBe('decision');
      expect(node!.metadata).toEqual({ reason: 'better docs' });
    });

    it('suggests recall on first thought when graph has data', async () => {
      // Pre-populate graph so there's prior knowledge
      await graph.addNode({ type: 'code_fact', content: 'Existing fact', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'insight', content: 'Existing insight', sessionId: 'test-session', metadata: {} });

      const result = await thinkHandler(graph, {
        thought: 'Starting to analyze the codebase',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeDefined();
      expect(data.suggestions.some((s: any) => s.tool === 'recall')).toBe(true);
    });

    it('suggests relate for unconnected decisions', async () => {
      const result = await thinkHandler(graph, {
        thought: 'We will use GRDB instead of Core Data',
        type: 'decision',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeDefined();
      expect(data.suggestions.some((s: any) => s.tool === 'relate')).toBe(true);
    });

    it('suggests learn for insight nodes', async () => {
      const result = await thinkHandler(graph, {
        thought: 'Actors eliminate the need for manual locking in this pattern',
        type: 'insight',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeDefined();
      expect(data.suggestions.some((s: any) => s.tool === 'learn')).toBe(true);
    });

    it('suggests relate to principles for tech_debt nodes', async () => {
      const result = await thinkHandler(graph, {
        thought: 'PaymentService has cyclomatic complexity 34',
        type: 'tech_debt',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeDefined();
      const relateSuggestion = data.suggestions.find((s: any) => s.tool === 'relate');
      expect(relateSuggestion).toBeDefined();
      expect(relateSuggestion.when).toContain('principle');
    });

    it('suggests reasoning skill when agent is think-only', async () => {
      // First think creates a node; second think with no relates triggers skill suggestion
      await thinkHandler(graph, {
        thought: 'First thought without relates',
        thoughtNumber: 1,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });

      const result = await thinkHandler(graph, {
        thought: 'Second thought still no relates',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeDefined();
      const skillSuggestion = data.suggestions.find((s: any) => s.tool === 'skill');
      expect(skillSuggestion).toBeDefined();
      expect(skillSuggestion.example.skill).toBe('reasoning');
    });

    it('omits suggestions when none apply', async () => {
      // Connected thought with relationships — no suggestions needed
      const first = await thinkHandler(graph, {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
      });
      const firstId = parseResponse(first).nodeId;

      const result = await thinkHandler(graph, {
        thought: 'Second connected thought',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false,
        relates: [{ type: 'supports', targetId: firstId }],
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeUndefined();
    });

    it('creates inline relationships', async () => {
      const first = await thinkHandler(graph, {
        thought: 'First thought',
        thoughtNumber: 1,
        totalThoughts: 2,
        nextThoughtNeeded: true,
      });
      const firstId = parseResponse(first).nodeId;

      const result = await thinkHandler(graph, {
        thought: 'Second thought that supports first',
        thoughtNumber: 2,
        totalThoughts: 2,
        nextThoughtNeeded: false,
        relates: [{ type: 'supports', targetId: firstId }],
      });
      const data = parseResponse(result);
      expect(data.relatedNodes).toBe(1);
    });
  });

  describe('relate', () => {
    it('creates a relationship', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'B', sessionId: 'test-session', metadata: {} });

      const result = await relateHandler(graph, {
        sourceId: a.id,
        targetId: b.id,
        type: 'depends_on',
        reasoning: 'A requires B',
      });
      const data = parseResponse(result);
      expect(data.created).toBe(true);
      expect(data.type).toBe('depends_on');
    });

    it('resolves content search shorthand', async () => {
      await graph.addNode({ type: 'code_fact', content: 'AuthService uses Keychain', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'We should refactor auth', sessionId: 'test-session', metadata: {} });

      const result = await relateHandler(graph, {
        sourceId: b.id,
        targetId: '?AuthService',
        type: 'addresses',
      });
      const data = parseResponse(result);
      expect(data.created).toBe(true);
    });
  });

  describe('recall', () => {
    it('finds nodes by type', async () => {
      await graph.addNode({ type: 'code_fact', content: 'Fact 1', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'decision', content: 'Decision 1', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'code_fact', content: 'Fact 2', sessionId: 'test-session', metadata: {} });

      const result = await recallHandler(graph, { type: 'code_fact' });
      const data = parseResponse(result);
      expect(data.totalCount).toBe(2);
    });

    it('searches by content', async () => {
      await graph.addNode({ type: 'code_fact', content: 'AuthService uses Keychain', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'code_fact', content: 'PaymentService uses Stripe', sessionId: 'test-session', metadata: {} });

      const result = await recallHandler(graph, { query: 'Keychain' });
      const data = parseResponse(result);
      expect(data.totalCount).toBe(1);
    });

    it('traverses related nodes', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'Root', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'thought', content: 'Child', sessionId: 'test-session', metadata: {} });
      await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'depends_on' });

      const result = await recallHandler(graph, { relatedTo: a.id, edgeType: 'depends_on', depth: 1 });
      const data = parseResponse(result);
      expect(data.totalCount).toBe(1);
    });
  });

  describe('learn', () => {
    it('stores a code fact', async () => {
      const result = await learnHandler(graph, {
        content: 'AuthService.swift uses Keychain for token storage',
        type: 'code_fact',
        projectId: 'test-project',
        filePath: 'Sources/Auth/AuthService.swift',
        lineRange: [45, 89],
      });
      const data = parseResponse(result);
      expect(data.nodeId).toBeTruthy();
      expect(data.duplicateOf).toBeNull();

      const node = await graph.getNode(data.nodeId);
      expect(node!.metadata).toEqual({
        filePath: 'Sources/Auth/AuthService.swift',
        lineRange: [45, 89],
      });
    });

    it('deduplicates similar content', async () => {
      const first = await learnHandler(graph, {
        content: 'AuthService uses Keychain for secure token storage',
        type: 'code_fact',
        projectId: 'test-project',
      });
      const firstId = parseResponse(first).nodeId;

      const dup = await learnHandler(graph, {
        content: 'AuthService uses Keychain for secure token storage',
        type: 'code_fact',
        projectId: 'test-project',
      });
      const dupData = parseResponse(dup);
      expect(dupData.duplicateOf).toBe(firstId);
    });

    it('stores tech debt with severity', async () => {
      const result = await learnHandler(graph, {
        content: 'Cyclomatic complexity 34 in PaymentService',
        type: 'tech_debt',
        severity: 'high',
        effort: '4 hours',
        impact: 'Hard to maintain and test',
      });
      const data = parseResponse(result);
      const node = await graph.getNode(data.nodeId);
      expect(node!.metadata).toMatchObject({
        severity: 'high',
        effort: '4 hours',
      });
    });
  });

  describe('export', () => {
    it('exports summary', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'tech_debt', content: 'B', sessionId: 'test-session', metadata: {} });

      const result = await exportHandler(graph, { format: 'summary' });
      expect(result.content[0].text).toContain('# Thinking Graph Summary');
      expect(result.content[0].text).toContain('thought: 1');
    });

    it('exports JSON', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });

      const result = await exportHandler(graph, { format: 'json' });
      const data = JSON.parse(result.content[0].text);
      expect(data.nodeCount).toBe(1);
    });

    it('shows tool utilization in summary', async () => {
      await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'decision', content: 'B', sessionId: 'test-session', metadata: {} });

      const result = await exportHandler(graph, { format: 'summary' });
      const text = result.content[0].text;
      expect(text).toContain('## Tool Utilization');
      expect(text).toContain('think: ✓');
      expect(text).toContain('relate: ✗ unused');
      expect(text).toContain('learn: ✗ unused');
    });

    it('shows underutilization warnings for think-only sessions', async () => {
      await graph.addNode({ type: 'thought', content: 'Thought 1', sessionId: 'test-session', metadata: {} });
      await graph.addNode({ type: 'assumption', content: 'Assumption 1', sessionId: 'test-session', metadata: {} });

      const result = await exportHandler(graph, { format: 'summary' });
      const text = result.content[0].text;
      expect(text).toContain('## Underutilization Warnings');
      expect(text).toContain('Thoughts are unconnected');
      expect(text).toContain('No insights persisted');
      expect(text).toContain('Assumptions recorded but not verified');
    });

    it('omits warnings when tools are well-utilized', async () => {
      const a = await graph.addNode({ type: 'thought', content: 'A', sessionId: 'test-session', metadata: {} });
      const b = await graph.addNode({ type: 'insight', content: 'B', sessionId: 'test-session', metadata: {} });
      await graph.addEdge({ sourceId: a.id, targetId: b.id, type: 'supports' });

      const result = await exportHandler(graph, { format: 'summary' });
      const text = result.content[0].text;
      expect(text).toContain('think: ✓');
      expect(text).toContain('relate: ✓');
      expect(text).toContain('learn: ✓');
      expect(text).not.toContain('## Underutilization Warnings');
    });
  });

  describe('research', () => {
    it('phase 1: creates research node and returns action plan', async () => {
      const result = await researchHandler(graph, {
        query: 'SwiftData vs GRDB performance benchmarks 2026',
        intent: 'compare',
      });
      const data = parseResponse(result);
      expect(data.phase).toBe('initiate');
      expect(data.researchId).toBeTruthy();
      expect(data.actionPlan).toBeDefined();
      expect(data.actionPlan.length).toBeGreaterThan(0);
      expect(data.ingestStep).toBeDefined();
      expect(data.ingestStep.args.researchId).toBe(data.researchId);

      // Verify the node was stored
      const node = await graph.getNode(data.researchId);
      expect(node!.type).toBe('research');
      expect(node!.metadata).toMatchObject({ intent: 'compare', status: 'pending' });
    });

    it('selects parallel-cli research run with reasoning for compare intent', async () => {
      const result = await researchHandler(graph, {
        query: 'React vs Vue in 2026',
        intent: 'compare',
      });
      const data = parseResponse(result);
      const step = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('research run'),
      );
      expect(step.args.command).toContain('parallel-cli research run --text');
      expect(step.args.command).toContain('step-by-step reasoning');
    });

    it('selects parallel-cli search for fact_check intent', async () => {
      const result = await researchHandler(graph, {
        query: 'Does SwiftData support CloudKit sharing?',
        intent: 'fact_check',
      });
      const data = parseResponse(result);
      const step = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('parallel-cli search'),
      );
      expect(step.args.command).toContain('parallel-cli search');
    });

    it('selects parallel-cli research run for explore intent', async () => {
      const result = await researchHandler(graph, {
        query: 'State of on-device ML frameworks',
        intent: 'explore',
      });
      const data = parseResponse(result);
      const step = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('research run'),
      );
      expect(step.args.command).toContain('parallel-cli research run --text');
    });

    it('includes parallel-cli extract steps for provided URLs', async () => {
      const result = await researchHandler(graph, {
        query: 'GRDB documentation',
        intent: 'how_to',
        scrapeUrls: ['https://swiftpackageindex.com/groue/GRDB.swift'],
      });
      const data = parseResponse(result);
      const extractStep = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('parallel-cli extract'),
      );
      expect(extractStep).toBeDefined();
      expect(extractStep.args.command).toContain('https://swiftpackageindex.com/groue/GRDB.swift');
    });

    it('includes parallel-cli search for additional sources on explore/compare intents', async () => {
      const result = await researchHandler(graph, {
        query: 'Actor reentrancy patterns',
        intent: 'explore',
      });
      const data = parseResponse(result);
      const searchStep = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('--max-results 5'),
      );
      expect(searchStep).toBeDefined();
    });

    it('phase 2: ingests findings and relates to research node', async () => {
      // Phase 1
      const initResult = await researchHandler(graph, {
        query: 'Best practices for actor isolation',
        intent: 'how_to',
      });
      const initData = parseResponse(initResult);

      // Phase 2
      const ingestResult = await researchHandler(graph, {
        query: 'Best practices for actor isolation',
        researchId: initData.researchId,
        findings: [
          {
            content: 'Use @MainActor for UI-bound state, custom actors for domain logic',
            source: 'https://swift.org/blog/concurrency',
            confidence: 'high',
          },
          {
            content: 'Avoid actor reentrancy by keeping async calls at boundaries',
            source: 'https://forums.swift.org/t/reentrancy',
            confidence: 'medium',
          },
        ],
      });
      const ingestData = parseResponse(ingestResult);
      expect(ingestData.phase).toBe('ingest');
      expect(ingestData.storedCount).toBe(2);
      expect(ingestData.nodeIds).toHaveLength(2);
      expect(ingestData.suggestions).toBeDefined();

      // Verify nodes were stored with correct metadata
      const finding = await graph.getNode(ingestData.nodeIds[0]);
      expect(finding!.type).toBe('research');
      expect(finding!.metadata).toMatchObject({
        source: 'https://swift.org/blog/concurrency',
        confidence: 'high',
      });

      // Verify edge connects finding to research node
      const edges = await graph.getEdges(ingestData.nodeIds[0], 'outgoing', 'supports');
      expect(edges.length).toBe(1);
      expect(edges[0].targetId).toBe(initData.researchId);
    });

    it('phase 2: errors on invalid researchId', async () => {
      const result = await researchHandler(graph, {
        query: 'test',
        researchId: 'nonexistent-id',
        findings: [{ content: 'test finding' }],
      });
      const data = parseResponse(result);
      expect(data.error).toContain('not found');
    });

    it('auto-prepends NotebookLM steps for how_to intent', async () => {
      const result = await researchHandler(graph, {
        query: 'How do I configure CloudKit sharing in SwiftData?',
        intent: 'how_to',
      });
      const data = parseResponse(result);
      expect(data.actionPlan[0].tool).toBe('mcp__notebooklm__search_notebooks');
      expect(data.actionPlan[1].tool).toBe('mcp__notebooklm__ask_question');
      // parallel-cli web fallback should still come after
      const webStep = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('parallel-cli'),
      );
      expect(webStep).toBeDefined();
    });

    it('auto-prepends NotebookLM for fact_check and current_state', async () => {
      for (const intent of ['fact_check', 'current_state'] as const) {
        const result = await researchHandler(graph, { query: 'test', intent });
        const data = parseResponse(result);
        expect(data.actionPlan[0].tool).toBe('mcp__notebooklm__search_notebooks');
      }
    });

    it('does not prepend NotebookLM for explore or compare intents', async () => {
      for (const intent of ['explore', 'compare'] as const) {
        const result = await researchHandler(graph, { query: 'test', intent });
        const data = parseResponse(result);
        const hasNotebookLM = data.actionPlan.some((s: any) =>
          s.tool.startsWith('mcp__notebooklm__'),
        );
        expect(hasNotebookLM).toBe(false);
      }
    });

    it('selects specific notebook when notebookId provided', async () => {
      const result = await researchHandler(graph, {
        query: 'test',
        intent: 'how_to',
        notebookId: 'nb-123',
      });
      const data = parseResponse(result);
      expect(data.actionPlan[0].tool).toBe('mcp__notebooklm__select_notebook');
      expect(data.actionPlan[0].args.id).toBe('nb-123');
      expect(data.actionPlan[1].tool).toBe('mcp__notebooklm__ask_question');
    });

    it('grounded_qa prefers NotebookLM but appends a parallel-cli fallback', async () => {
      const result = await researchHandler(graph, {
        query: 'What does the style guide say about buttons?',
        intent: 'grounded_qa',
      });
      const data = parseResponse(result);
      // NotebookLM steps come first (preferred grounded source)...
      expect(data.actionPlan[0].tool).toBe('mcp__notebooklm__search_notebooks');
      // ...and a parallel-cli research-run fallback closes the plan so it still
      // works when NotebookLM is absent or has no matching notebook.
      const last = data.actionPlan[data.actionPlan.length - 1];
      expect(last.tool).toBe('Bash');
      expect(last.args.command).toContain('parallel-cli research run');
    });

    it('explore folds recency/domain constraints into the research-run prompt', async () => {
      const result = await researchHandler(graph, {
        query: 'best state management for React',
        intent: 'explore',
        recencyFilter: 'month',
        domainFilter: ['react.dev', 'tanstack.com'],
      });
      const data = parseResponse(result);
      const runStep = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && String(s.args.command).includes('research run'),
      );
      expect(runStep).toBeTruthy();
      expect(runStep.args.command).toContain('on or after');
      expect(runStep.args.command).toContain('react.dev, tanstack.com');
    });

    it('skipGrounded flag disables NotebookLM prepend even on preferred intents', async () => {
      const result = await researchHandler(graph, {
        query: 'test',
        intent: 'how_to',
        skipGrounded: true,
      });
      const data = parseResponse(result);
      const hasNotebookLM = data.actionPlan.some((s: any) =>
        s.tool.startsWith('mcp__notebooklm__'),
      );
      expect(hasNotebookLM).toBe(false);
      expect(data.actionPlan[0].tool).toBe('Bash');
      expect(data.actionPlan[0].args.command).toContain('parallel-cli search');
    });

    it('applies recency and domain filters to action plan', async () => {
      const result = await researchHandler(graph, {
        query: 'iOS 26 new APIs',
        intent: 'current_state',
        recencyFilter: 'month',
        domainFilter: ['developer.apple.com'],
      });
      const data = parseResponse(result);
      const searchStep = data.actionPlan.find(
        (s: any) => s.tool === 'Bash' && s.args.command.includes('parallel-cli search'),
      );
      expect(searchStep.args.command).toContain('--after-date');
      expect(searchStep.args.command).toContain('--include-domains');
      expect(searchStep.args.command).toContain('developer.apple.com');
    });
  });

  describe('recommend-skills', () => {
    beforeEach(async () => {
      // Seed test skills
      await graph.storage.insertSkill({
        id: 'ios-audit', pluginName: 'premium-ios', skillName: 'audit', verb: 'audit',
        invocation: '/premium-ios audit',
        areas: ['accessibility', 'security', 'monetization', 'architecture'],
        detects: ['missing', 'needs-work', 'good'],
        produces: ['detection', 'tech_debt'],
        invokes: ['/premium-core audit'],
        platform: 'ios',
      });
      await graph.storage.insertSkill({
        id: 'ios-refactor', pluginName: 'premium-ios', skillName: 'refactor', verb: 'refactor',
        invocation: '/premium-ios refactor',
        areas: ['architecture', 'design-tokens', 'icons', 'copy'],
        detects: ['needs-work'],
        produces: ['tech_debt', 'code_fact', 'decision'],
        invokes: ['/premium-core humanize'],
        platform: 'ios',
      });
      await graph.storage.insertSkill({
        id: 'web-nextjs', pluginName: 'premium-web', skillName: 'nextjs', verb: 'create',
        invocation: '/premium-web:nextjs create',
        areas: ['frontend', 'fullstack'],
        detects: [],
        produces: ['code_fact', 'decision'],
        invokes: [],
        platform: 'web',
      });
    });

    it('finds skills by area', async () => {
      const result = await recommendSkillsHandler(graph, { area: 'accessibility' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(1);
      expect(data.skills[0].id).toBe('ios-audit');
      expect(data.suggestions).toBeDefined();
    });

    it('finds skills by verb', async () => {
      const result = await recommendSkillsHandler(graph, { verb: 'audit' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(1);
      expect(data.skills[0].skill).toBe('audit');
    });

    it('finds skills by platform', async () => {
      const result = await recommendSkillsHandler(graph, { platform: 'web' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(1);
      expect(data.skills[0].id).toBe('web-nextjs');
    });

    it('finds skills by free-text query', async () => {
      const result = await recommendSkillsHandler(graph, { query: 'security' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(1);
      expect(data.skills[0].id).toBe('ios-audit');
    });

    it('finds skills by produces', async () => {
      const result = await recommendSkillsHandler(graph, { produces: 'detection' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(1);
      expect(data.skills[0].id).toBe('ios-audit');
    });

    it('combines filters', async () => {
      const result = await recommendSkillsHandler(graph, { area: 'architecture', platform: 'ios' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(2); // both ios-audit and ios-refactor cover architecture
    });

    it('returns suggestions with invocation commands', async () => {
      const result = await recommendSkillsHandler(graph, { area: 'accessibility' });
      const data = parseResponse(result);
      const skillSuggestion = data.suggestions.find((s: any) => s.tool === 'skill');
      expect(skillSuggestion).toBeDefined();
      expect(skillSuggestion.example.skill).toBe('premium-ios:audit');
      expect(skillSuggestion.example.invocation).toBe('/premium-ios audit');
    });

    it('suggests learn for skills that produce node types', async () => {
      const result = await recommendSkillsHandler(graph, { area: 'accessibility' });
      const data = parseResponse(result);
      const learnSuggestion = data.suggestions.find((s: any) => s.tool === 'learn');
      expect(learnSuggestion).toBeDefined();
    });

    it('suggests /find-skills when no local skills match', async () => {
      const result = await recommendSkillsHandler(graph, { area: 'blockchain' });
      const data = parseResponse(result);
      expect(data.matchCount).toBe(0);
      expect(data.skills).toEqual([]);
      expect(data.suggestions).toBeDefined();
      const findSuggestion = data.suggestions.find(
        (s: any) => s.tool === 'skill' && s.example.skill === 'find-skills'
      );
      expect(findSuggestion).toBeDefined();
      expect(findSuggestion.when).toContain('marketplace');
      expect(findSuggestion.example.args).toBe('blockchain');
    });
  });

  describe('route-skills', () => {
    beforeEach(async () => {
      await graph.storage.insertSkill({
        id: 'rr-full', pluginName: 'premium-web', skillName: 'react-router', verb: 'full',
        invocation: '/premium-web:react-router full',
        areas: ['frontend', 'routing', 'observability'],
        detects: [],
        produces: [],
        invokes: [
          '/premium-web:react-router research',
          '/premium-web:react-router init',
          '/premium-web:react-router configure',
          '/premium-web:react-router audit',
        ],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-configure', pluginName: 'premium-web', skillName: 'react-router', verb: 'configure',
        invocation: '/premium-web:react-router configure',
        areas: ['frontend', 'auth', 'observability'],
        detects: ['needs-work'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'api-auth', pluginName: 'premium-web', skillName: 'api', verb: 'auth',
        invocation: '/premium-web:api auth',
        areas: ['backend', 'api', 'auth', 'security'],
        detects: ['missing', 'needs-work'],
        produces: ['code_fact', 'decision'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'ios-audit', pluginName: 'premium-ios', skillName: 'audit', verb: 'audit',
        invocation: '/premium-ios audit',
        areas: ['accessibility', 'security'],
        detects: ['missing', 'needs-work', 'good'],
        produces: ['detection', 'tech_debt'],
        invokes: [],
        platform: 'ios',
      });
    });

    it('ranks an end-to-end full workflow highest for a new product request', async () => {
      const result = await routeSkillsHandler(graph, {
        request: 'Launch a new React Router dashboard with auth and observability',
        platform: 'web',
        currentState: 'new',
      });
      const data = parseResponse(result);
      expect(data.candidates[0].invocation).toBe('/premium-web:react-router full');
      expect(data.desiredVerb).toBe('full');
    });

    it('routes to an audit workflow for existing accessibility issues', async () => {
      await graph.addNode({ type: 'detection', content: 'VoiceOver labels are missing', sessionId: 'test-session', metadata: {} });

      const result = await routeSkillsHandler(graph, {
        request: 'Audit accessibility issues in the existing app',
        platform: 'ios',
        currentState: 'existing',
        detectedNeeds: ['needs-work'],
      });
      const data = parseResponse(result);
      expect(data.candidates[0].invocation).toBe('/premium-ios audit');
      expect(data.candidates[0].reasons.some((reason: string) => reason.includes('existing'))).toBe(true);
    });
  });

  describe('plan-skills', () => {
    beforeEach(async () => {
      await graph.storage.insertSkill({
        id: 'rr-research', pluginName: 'premium-web', skillName: 'react-router', verb: 'research',
        invocation: '/premium-web:react-router research',
        areas: ['frontend', 'routing'],
        detects: [],
        produces: ['research'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-init', pluginName: 'premium-web', skillName: 'react-router', verb: 'init',
        invocation: '/premium-web:react-router init',
        areas: ['frontend', 'infra'],
        detects: ['missing'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-configure', pluginName: 'premium-web', skillName: 'react-router', verb: 'configure',
        invocation: '/premium-web:react-router configure',
        areas: ['frontend', 'auth', 'observability'],
        detects: ['needs-work'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-create', pluginName: 'premium-web', skillName: 'react-router', verb: 'create',
        invocation: '/premium-web:react-router create',
        areas: ['frontend', 'design-tokens'],
        detects: ['missing'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-audit', pluginName: 'premium-web', skillName: 'react-router', verb: 'audit',
        invocation: '/premium-web:react-router audit',
        areas: ['frontend', 'observability', 'performance'],
        detects: ['missing', 'needs-work', 'good'],
        produces: ['detection'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-full', pluginName: 'premium-web', skillName: 'react-router', verb: 'full',
        invocation: '/premium-web:react-router full',
        areas: ['frontend', 'routing', 'observability'],
        detects: [],
        produces: [],
        invokes: [
          '/premium-web:react-router research',
          '/premium-web:react-router init',
          '/premium-web:react-router configure',
          '/premium-web:react-router create',
          '/premium-web:react-router audit',
        ],
        platform: 'web',
      });
    });

    it('expands a full workflow into an ordered plan with approval gates', async () => {
      const result = await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      });
      const data = parseResponse(result);

      expect(data.planId).toMatch(/^plan_/);
      expect(data.route.invocation).toBe('/premium-web:react-router full');
      expect(data.plan.map((step: any) => step.invocation)).toEqual([
        '/premium-web:react-router research',
        '/premium-web:react-router init',
        '/premium-web:react-router configure',
        '/premium-web:react-router create',
        '/premium-web:react-router audit',
      ]);
      expect(data.approvalGates.map((gate: any) => gate.id)).toEqual([
        'approve-plan',
        'approve-foundation',
        'approve-architecture',
      ]);
      expect(data.executionReady).toBe(false);
    });

    it('returns a focused single-step plan for a direct audit request', async () => {
      const result = await planSkillsHandler(graph, {
        request: 'Audit the existing React Router app for performance and observability gaps',
        platform: 'web',
        currentState: 'existing',
        goalVerb: 'audit',
      });
      const data = parseResponse(result);

      expect(data.plan).toHaveLength(1);
      expect(data.plan[0].invocation).toBe('/premium-web:react-router audit');
      expect(data.approvalGates[0].id).toBe('approve-plan');
    });
  });

  describe('execute-plan and execute-skills', () => {
    beforeEach(async () => {
      await graph.storage.insertSkill({
        id: 'rr-research', pluginName: 'premium-web', skillName: 'react-router', verb: 'research',
        invocation: '/premium-web:react-router research',
        areas: ['frontend', 'routing'],
        detects: [],
        produces: ['research'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-init', pluginName: 'premium-web', skillName: 'react-router', verb: 'init',
        invocation: '/premium-web:react-router init',
        areas: ['frontend', 'infra'],
        detects: ['missing'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-configure', pluginName: 'premium-web', skillName: 'react-router', verb: 'configure',
        invocation: '/premium-web:react-router configure',
        areas: ['frontend', 'auth', 'observability'],
        detects: ['needs-work'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-create', pluginName: 'premium-web', skillName: 'react-router', verb: 'create',
        invocation: '/premium-web:react-router create',
        areas: ['frontend', 'design-tokens'],
        detects: ['missing'],
        produces: ['code_fact'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-audit', pluginName: 'premium-web', skillName: 'react-router', verb: 'audit',
        invocation: '/premium-web:react-router audit',
        areas: ['frontend', 'observability', 'performance'],
        detects: ['missing', 'needs-work', 'good'],
        produces: ['detection'],
        invokes: [],
        platform: 'web',
      });
      await graph.storage.insertSkill({
        id: 'rr-full', pluginName: 'premium-web', skillName: 'react-router', verb: 'full',
        invocation: '/premium-web:react-router full',
        areas: ['frontend', 'routing', 'observability'],
        detects: [],
        produces: [],
        invokes: [
          '/premium-web:react-router research',
          '/premium-web:react-router init',
          '/premium-web:react-router configure',
          '/premium-web:react-router create',
          '/premium-web:react-router audit',
        ],
        platform: 'web',
      });
    });

    it('stores plan state, pauses at gates, and resumes from a planId-only call', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const initial = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        projectId: 'test-project',
      }));

      expect(initial.status).toBe('awaiting_approval');
      expect(initial.blockedByGate.id).toBe('approve-plan');
      expect(initial.executionId).toBeTruthy();

      const resumed = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        approvedGateIds: ['approve-plan'],
        projectId: 'test-project',
      }));

      expect(resumed.status).toBe('ready_to_execute');
      expect(resumed.nextStep.stepNumber).toBe(1);
      expect(resumed.nextStep.invocation).toBe('/premium-web:react-router research');
    });

    it('records step outputs as skill_result, decision, and tech_debt, then blocks on the next gate', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const ready = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        approvedGateIds: ['approve-plan'],
        projectId: 'test-project',
      }));

      const recorded = parseResponse(await executeSkillsHandler(graph, {
        executionId: ready.executionId,
        planId: planned.planId,
        stepNumber: ready.nextStep.stepNumber,
        invocation: ready.nextStep.invocation,
        plugin: ready.nextStep.plugin,
        skill: ready.nextStep.skill,
        purpose: ready.nextStep.purpose,
        resultSummary: 'Gathered baseline requirements and identified auth direction.',
        decisions: [{ content: 'Use Clerk for hosted auth flows.' }],
        techDebt: [{
          content: 'Observability provider is still undecided.',
          severity: 'medium',
          impact: 'Instrumentation rollout is blocked until provider choice is made.',
        }],
        projectId: 'test-project',
      }));

      expect(recorded.recordedCount).toBe(3);

      const skillResultNode = await graph.getNode(recorded.skillResultNodeId);
      expect(skillResultNode!.type).toBe('skill_result');

      const decisionNode = await graph.getNode(recorded.decisionNodeIds[0]);
      const debtNode = await graph.getNode(recorded.techDebtNodeIds[0]);
      expect(decisionNode!.type).toBe('decision');
      expect(debtNode!.type).toBe('tech_debt');

      const decisionEdges = await graph.getEdges(recorded.decisionNodeIds[0], 'outgoing', 'invoked_by');
      const debtEdges = await graph.getEdges(recorded.techDebtNodeIds[0], 'outgoing', 'invoked_by');
      expect(decisionEdges[0].targetId).toBe(recorded.skillResultNodeId);
      expect(debtEdges[0].targetId).toBe(recorded.skillResultNodeId);

      const blocked = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
      }));

      expect(blocked.status).toBe('awaiting_approval');
      expect(blocked.blockedByGate.id).toBe('approve-foundation');
      expect(blocked.completedSteps).toEqual([1]);
    });

    it('rejects recording steps out of order or before gate approval', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const ready = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        approvedGateIds: ['approve-plan'],
        projectId: 'test-project',
      }));

      const skipped = parseResponse(await executeSkillsHandler(graph, {
        executionId: ready.executionId,
        planId: planned.planId,
        stepNumber: 2,
        invocation: '/premium-web:react-router init',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'establish missing foundation and initial scaffolding',
        resultSummary: 'Tried to skip ahead.',
        projectId: 'test-project',
      }));

      expect(skipped.status).toBe('error');
      expect(skipped.error).toContain('out of order');

      await executeSkillsHandler(graph, {
        executionId: ready.executionId,
        planId: planned.planId,
        stepNumber: 1,
        invocation: '/premium-web:react-router research',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'gather context and sharpen the implementation direction',
        resultSummary: 'Research complete.',
        projectId: 'test-project',
      });

      const blocked = parseResponse(await executeSkillsHandler(graph, {
        executionId: ready.executionId,
        planId: planned.planId,
        stepNumber: 2,
        invocation: '/premium-web:react-router init',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'establish missing foundation and initial scaffolding',
        resultSummary: 'Tried to continue without approving the next gate.',
        projectId: 'test-project',
      }));

      expect(blocked.status).toBe('awaiting_approval');
      expect(blocked.blockedByGate.id).toBe('approve-foundation');
    });

    it('resumes execution across sessions using the same project-scoped execution state', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const firstSessionReady = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        approvedGateIds: ['approve-plan'],
        projectId: 'test-project',
        sessionId: 'test-session',
      }));

      await executeSkillsHandler(graph, {
        executionId: firstSessionReady.executionId,
        planId: planned.planId,
        stepNumber: 1,
        invocation: '/premium-web:react-router research',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'gather context and sharpen the implementation direction',
        resultSummary: 'Research complete in the first session.',
        projectId: 'test-project',
        sessionId: 'test-session',
      });

      await graph.createSession({ id: 'second-session', projectId: 'test-project' });

      const resumed = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
        sessionId: 'second-session',
      }));

      expect(resumed.executionId).toBe(firstSessionReady.executionId);
      expect(resumed.status).toBe('awaiting_approval');
      expect(resumed.completedSteps).toEqual([1]);
      expect(resumed.blockedByGate.id).toBe('approve-foundation');

      const secondSessionReady = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
        sessionId: 'second-session',
        approvedGateIds: ['approve-foundation'],
      }));

      expect(secondSessionReady.status).toBe('ready_to_execute');
      expect(secondSessionReady.nextStep.stepNumber).toBe(2);

      const recorded = parseResponse(await executeSkillsHandler(graph, {
        executionId: secondSessionReady.executionId,
        planId: planned.planId,
        stepNumber: 2,
        invocation: '/premium-web:react-router init',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'establish missing foundation and initial scaffolding',
        resultSummary: 'Init completed in the second session.',
        projectId: 'test-project',
        sessionId: 'second-session',
      }));

      const skillResultNode = await graph.getNode(recorded.skillResultNodeId);
      expect(skillResultNode!.sessionId).toBe('second-session');
    });

    it('separates concurrent runs of the same plan and requires runId when multiple runs exist', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const runA = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        approvedGateIds: ['approve-plan'],
        projectId: 'test-project',
        runId: 'run-a',
      }));

      const runB = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
        approvedGateIds: ['approve-plan'],
        runId: 'run-b',
      }));

      expect(runA.executionId).not.toBe(runB.executionId);
      expect(runA.runId).toBe('run-a');
      expect(runB.runId).toBe('run-b');

      await executeSkillsHandler(graph, {
        executionId: runA.executionId,
        runId: 'run-a',
        planId: planned.planId,
        stepNumber: 1,
        invocation: '/premium-web:react-router research',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'gather context and sharpen the implementation direction',
        resultSummary: 'Research complete for run A.',
        projectId: 'test-project',
      });

      const resumedA = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
        runId: 'run-a',
      }));

      const resumedB = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
        runId: 'run-b',
      }));

      expect(resumedA.completedSteps).toEqual([1]);
      expect(resumedA.blockedByGate.id).toBe('approve-foundation');
      expect(resumedB.completedSteps).toEqual([]);
      expect(resumedB.nextStep.stepNumber).toBe(1);

      const ambiguousPlan = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
      }));

      expect(ambiguousPlan.status).toBe('error');
      expect(ambiguousPlan.error).toContain('Multiple execution instances');
      expect(ambiguousPlan.availableRunIds).toEqual(['run-a', 'run-b']);

      const ambiguousSkill = parseResponse(await executeSkillsHandler(graph, {
        planId: planned.planId,
        stepNumber: 1,
        invocation: '/premium-web:react-router research',
        plugin: 'premium-web',
        skill: 'react-router',
        purpose: 'gather context and sharpen the implementation direction',
        resultSummary: 'This should be rejected as ambiguous.',
        projectId: 'test-project',
      }));

      expect(ambiguousSkill.status).toBe('error');
      expect(ambiguousSkill.error).toContain('Multiple execution instances');
      expect(ambiguousSkill.availableRunIds).toEqual(['run-a', 'run-b']);
    });

    it('keeps legacy run-1 execution state discoverable after creating a new explicit run', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const legacyExecutionId = `execution:test-project:${planned.planId}`;
      await graph.addNode({
        type: 'decision',
        content: 'Legacy approval for run-1',
        sessionId: 'test-session',
        projectId: 'test-project',
        metadata: {
          kind: 'approval_gate',
          executionId: legacyExecutionId,
          planId: planned.planId,
          gateId: 'approve-plan',
          beforeStepNumber: 1,
        },
      });

      const runB = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        approvedGateIds: ['approve-plan'],
        projectId: 'test-project',
        runId: 'run-b',
      }));

      expect(runB.runId).toBe('run-b');

      const legacyRun = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
        runId: 'run-1',
      }));

      expect(legacyRun.executionId).toBe(legacyExecutionId);
      expect(legacyRun.runId).toBe('run-1');
      expect(legacyRun.status).toBe('ready_to_execute');

      const ambiguous = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
      }));

      expect(ambiguous.status).toBe('error');
      expect(ambiguous.availableRunIds).toEqual(['run-1', 'run-b']);
    });

    it('reports completion after all ordered steps are recorded', async () => {
      const planned = parseResponse(await planSkillsHandler(graph, {
        request: 'Launch a new React Router app with auth and observability',
        platform: 'web',
        currentState: 'new',
      }));

      const allGateIds = planned.approvalGates.map((gate: any) => gate.id);
      const ready = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        request: planned.request,
        plan: planned.plan,
        approvalGates: planned.approvalGates,
        approvedGateIds: allGateIds,
        projectId: 'test-project',
      }));

      for (const step of planned.plan) {
        await executeSkillsHandler(graph, {
          executionId: ready.executionId,
          planId: planned.planId,
          stepNumber: step.stepNumber,
          invocation: step.invocation,
          plugin: step.plugin,
          skill: step.skill,
          purpose: step.purpose,
          resultSummary: `${step.invocation} completed successfully.`,
          projectId: 'test-project',
        });
      }

      const completed = parseResponse(await executePlanHandler(graph, {
        planId: planned.planId,
        projectId: 'test-project',
      }));

      expect(completed.status).toBe('completed');
      expect(completed.completedSteps).toEqual([1, 2, 3, 4, 5]);
      expect(completed.nextStep).toBeNull();
    });
  });

  describe('think skill matching', () => {
    beforeEach(async () => {
      // Seed a skill for matching
      await graph.storage.insertSkill({
        id: 'ios-audit', pluginName: 'premium-ios', skillName: 'audit', verb: 'audit',
        invocation: '/premium-ios audit',
        areas: ['accessibility', 'security'],
        detects: ['missing', 'needs-work'],
        produces: ['detection', 'tech_debt'],
        invokes: [],
        platform: 'ios',
      });
    });

    it('suggests matching skills for detection nodes mentioning an area', async () => {
      const result = await thinkHandler(graph, {
        thought: 'VoiceOver labels are missing throughout the app — accessibility is poor',
        type: 'detection',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      expect(data.suggestions).toBeDefined();
      const skillSuggestion = data.suggestions.find(
        (s: any) => s.tool === 'skill' && s.example.skill === 'premium-ios:audit'
      );
      expect(skillSuggestion).toBeDefined();
      expect(skillSuggestion.example.invocation).toBe('/premium-ios audit');
    });

    it('does not suggest skills for thought nodes', async () => {
      const result = await thinkHandler(graph, {
        thought: 'The accessibility of this app needs review',
        type: 'thought',
        thoughtNumber: 2,
        totalThoughts: 3,
        nextThoughtNeeded: true,
      });
      const data = parseResponse(result);
      // Should not have a skill suggestion (only detection/tech_debt/code_fact trigger matching)
      const skillSuggestion = data.suggestions?.find(
        (s: any) => s.tool === 'skill' && s.example?.skill === 'premium-ios:audit'
      );
      expect(skillSuggestion).toBeUndefined();
    });
  });
});
