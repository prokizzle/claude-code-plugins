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
      expect(skillSuggestion.example.skill).toBe('premium-core:reasoning');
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

    it('selects perplexity_reason for compare intent', async () => {
      const result = await researchHandler(graph, {
        query: 'React vs Vue in 2026',
        intent: 'compare',
      });
      const data = parseResponse(result);
      const perplexityStep = data.actionPlan.find((s: any) => s.tool.includes('perplexity'));
      expect(perplexityStep.tool).toBe('mcp__perplexity__perplexity_reason');
    });

    it('selects perplexity_ask for fact_check intent', async () => {
      const result = await researchHandler(graph, {
        query: 'Does SwiftData support CloudKit sharing?',
        intent: 'fact_check',
      });
      const data = parseResponse(result);
      const perplexityStep = data.actionPlan.find((s: any) => s.tool.includes('perplexity'));
      expect(perplexityStep.tool).toBe('mcp__perplexity__perplexity_ask');
    });

    it('selects perplexity_research for explore intent', async () => {
      const result = await researchHandler(graph, {
        query: 'State of on-device ML frameworks',
        intent: 'explore',
      });
      const data = parseResponse(result);
      const perplexityStep = data.actionPlan.find((s: any) => s.tool.includes('perplexity'));
      expect(perplexityStep.tool).toBe('mcp__perplexity__perplexity_research');
    });

    it('includes firecrawl scrape steps for provided URLs', async () => {
      const result = await researchHandler(graph, {
        query: 'GRDB documentation',
        intent: 'how_to',
        scrapeUrls: ['https://swiftpackageindex.com/groue/GRDB.swift'],
      });
      const data = parseResponse(result);
      const scrapeStep = data.actionPlan.find((s: any) => s.tool.includes('firecrawl_scrape'));
      expect(scrapeStep).toBeDefined();
      expect(scrapeStep.args.url).toBe('https://swiftpackageindex.com/groue/GRDB.swift');
    });

    it('includes firecrawl search for explore/compare intents', async () => {
      const result = await researchHandler(graph, {
        query: 'Actor reentrancy patterns',
        intent: 'explore',
      });
      const data = parseResponse(result);
      const searchStep = data.actionPlan.find((s: any) => s.tool.includes('firecrawl_search'));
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

    it('applies recency and domain filters to action plan', async () => {
      const result = await researchHandler(graph, {
        query: 'iOS 26 new APIs',
        intent: 'current_state',
        recencyFilter: 'month',
        domainFilter: ['developer.apple.com'],
      });
      const data = parseResponse(result);
      const step = data.actionPlan[0];
      expect(step.args.search_recency_filter).toBe('month');
      expect(step.args.search_domain_filter).toEqual(['developer.apple.com']);
    });
  });

  describe('recommend-skills', () => {
    beforeEach(async () => {
      // Seed test skills
      await graph.storage.insertSkill({
        id: 'ios-audit', pluginName: 'premium-ios', skillName: 'audit', verb: 'audit',
        invocation: '/premium-ios:audit',
        areas: ['accessibility', 'security', 'monetization', 'architecture'],
        detects: ['missing', 'needs-work', 'good'],
        produces: ['detection', 'tech_debt'],
        invokes: ['premium-core:audit'],
        platform: 'ios',
      });
      await graph.storage.insertSkill({
        id: 'ios-refactor', pluginName: 'premium-ios', skillName: 'refactor', verb: 'refactor',
        invocation: '/premium-ios:refactor',
        areas: ['architecture', 'design-tokens', 'icons', 'copy'],
        detects: ['needs-work'],
        produces: ['tech_debt', 'code_fact', 'decision'],
        invokes: ['premium-core:humanize'],
        platform: 'ios',
      });
      await graph.storage.insertSkill({
        id: 'web-nextjs', pluginName: 'premium-web', skillName: 'nextjs', verb: 'create',
        invocation: '/premium-web:nextjs',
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

  describe('think skill matching', () => {
    beforeEach(async () => {
      // Seed a skill for matching
      await graph.storage.insertSkill({
        id: 'ios-audit', pluginName: 'premium-ios', skillName: 'audit', verb: 'audit',
        invocation: '/premium-ios:audit',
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
