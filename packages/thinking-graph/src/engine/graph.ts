import { v4 as uuid } from 'uuid';
import type { StorageAdapter, HybridSearchOpts } from '../storage/adapter.js';
import { similarity } from './dedup.js';
import { seedAll } from './seed.js';
import type {
  Node, Edge, Session, NodeType, EdgeType,
  NodeQuery, PaginatedResult, NodeWithEdges,
  ExportOpts, GraphExport, GraphStats, HealthReport,
  SkillRegistryEntry,
} from './types.js';

export class ThinkingGraph {
  public storage: StorageAdapter;
  private currentSessionId: string | null = null;

  constructor(storage: StorageAdapter) {
    this.storage = storage;
  }

  // ─── Node operations ─────────────────────────────────

  async addNode(input: Omit<Node, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Node> {
    const now = new Date().toISOString();
    const node: Node = {
      id: input.id ?? uuid(),
      type: input.type,
      content: input.content,
      sessionId: input.sessionId,
      projectId: input.projectId,
      metadata: input.metadata ?? {},
      createdAt: now,
      updatedAt: now,
      thoughtNumber: input.thoughtNumber,
      totalThoughts: input.totalThoughts,
      branchId: input.branchId,
      isRevision: input.isRevision,
      revisesThought: input.revisesThought,
    };

    // Auto-adjust totalThoughts if thoughtNumber exceeds it
    if (node.thoughtNumber && node.totalThoughts && node.thoughtNumber > node.totalThoughts) {
      node.totalThoughts = node.thoughtNumber;
    }

    await this.storage.insertNode(node);
    return node;
  }

  async getNode(id: string): Promise<Node | null> {
    return this.storage.getNode(id);
  }

  async findNodes(query: NodeQuery): Promise<PaginatedResult<Node>> {
    return this.storage.queryNodes(query);
  }

  async searchNodes(text: string, limit = 20): Promise<Node[]> {
    return this.storage.searchContent(text, limit);
  }

  /**
   * Ranked hybrid recall: fuses semantic (dense vector) + lexical channels with
   * a recency reward. Falls back to substring queryNodes when the storage
   * adapter has no hybrid index. Items are ScoredNode (carry a `score`).
   */
  async recallHybrid(
    opts: HybridSearchOpts & { limit?: number; offset?: number },
  ): Promise<PaginatedResult<Node>> {
    if (!this.storage.searchHybrid) {
      return this.findNodes({
        query: opts.query,
        type: opts.type,
        sessionId: opts.sessionId,
        projectId: opts.projectId,
        crossProject: opts.crossProject,
        since: opts.since,
        limit: opts.limit,
        offset: opts.offset,
      });
    }

    const scored = await this.storage.searchHybrid(opts);
    const offset = opts.offset ?? 0;
    const limit = opts.limit ?? 20;
    return {
      items: scored.slice(offset, offset + limit),
      totalCount: scored.length,
      hasMore: offset + limit < scored.length,
    };
  }

  async findSimilar(content: string, type: NodeType, projectId?: string, threshold = 0.9): Promise<Node | null> {
    // Get candidates of the same type
    const candidates = await this.storage.queryNodes({
      type,
      projectId,
      limit: 100,
    });

    for (const node of candidates.items) {
      if (similarity(content, node.content) >= threshold) {
        return node;
      }
    }
    return null;
  }

  // ─── Edge operations ─────────────────────────────────

  async addEdge(input: Omit<Edge, 'id' | 'createdAt' | 'weight'> & { id?: string; weight?: number }): Promise<Edge & { created: boolean }> {
    const edge: Edge = {
      id: input.id ?? uuid(),
      sourceId: input.sourceId,
      targetId: input.targetId,
      type: input.type,
      weight: input.weight ?? 1.0,
      reasoning: input.reasoning,
      createdAt: new Date().toISOString(),
    };

    const created = await this.storage.insertEdge(edge);
    return { ...edge, created };
  }

  async getEdges(nodeId: string, direction: 'outgoing' | 'incoming' | 'both' = 'both', type?: EdgeType): Promise<Edge[]> {
    const results: Edge[] = [];
    if (direction === 'outgoing' || direction === 'both') {
      results.push(...await this.storage.getEdgesFrom(nodeId, type));
    }
    if (direction === 'incoming' || direction === 'both') {
      results.push(...await this.storage.getEdgesTo(nodeId, type));
    }
    return results;
  }

  async traverse(startId: string, edgeType: EdgeType, depth = 1): Promise<Node[]> {
    return this.storage.traverseEdges(startId, edgeType, depth);
  }

  async findContradictions(sessionId?: string): Promise<{ a: Node; b: Node; reasoning?: string }[]> {
    const query: NodeQuery = sessionId ? { sessionId } : {};
    const allNodes = await this.storage.queryNodes({ ...query, limit: 1000 });
    const results: { a: Node; b: Node; reasoning?: string }[] = [];

    for (const node of allNodes.items) {
      const edges = await this.storage.getEdgesFrom(node.id, 'contradicts');
      for (const edge of edges) {
        const target = await this.storage.getNode(edge.targetId);
        if (target) {
          results.push({ a: node, b: target, reasoning: edge.reasoning });
        }
      }
    }
    return results;
  }

  async findViolations(projectId?: string): Promise<{ node: Node; principle: Node }[]> {
    const query: NodeQuery = projectId ? { projectId } : {};
    const allNodes = await this.storage.queryNodes({ ...query, limit: 1000 });
    const results: { node: Node; principle: Node }[] = [];

    for (const node of allNodes.items) {
      const edges = await this.storage.getEdgesFrom(node.id, 'violates');
      for (const edge of edges) {
        const principle = await this.storage.getNode(edge.targetId);
        if (principle && principle.type === 'principle') {
          results.push({ node, principle });
        }
      }
    }
    return results;
  }

  // ─── Node with edges (for recall responses) ──────────

  async getNodeWithEdges(nodeId: string): Promise<NodeWithEdges | null> {
    const node = await this.storage.getNode(nodeId);
    if (!node) return null;

    const outgoing = await this.storage.getEdgesFrom(nodeId);
    const incoming = await this.storage.getEdgesTo(nodeId);

    const edges: NodeWithEdges['edges'] = [];

    for (const e of outgoing) {
      const target = await this.storage.getNode(e.targetId);
      edges.push({
        type: e.type,
        direction: 'outgoing',
        targetId: e.targetId,
        targetContent: target?.content.slice(0, 100) ?? '',
      });
    }

    for (const e of incoming) {
      const source = await this.storage.getNode(e.sourceId);
      edges.push({
        type: e.type,
        direction: 'incoming',
        targetId: e.sourceId,
        targetContent: source?.content.slice(0, 100) ?? '',
      });
    }

    return { ...node, edges };
  }

  // ─── Session operations ──────────────────────────────

  async createSession(opts?: Partial<Session>): Promise<Session> {
    const now = new Date().toISOString();
    const session: Session = {
      id: opts?.id ?? uuid(),
      projectId: opts?.projectId,
      projectPath: opts?.projectPath,
      description: opts?.description,
      startedAt: now,
      lastActiveAt: now,
    };
    await this.storage.insertSession(session);
    this.currentSessionId = session.id;
    return session;
  }

  async getCurrentSession(): Promise<Session> {
    if (this.currentSessionId) {
      const session = await this.storage.getSession(this.currentSessionId);
      if (session) return session;
    }
    // Create a new session
    return this.createSession();
  }

  async touchSession(id: string): Promise<void> {
    await this.storage.updateSession(id, { lastActiveAt: new Date().toISOString() });
  }

  // ─── Skill registry ──────────────────────────────────

  async getSkillForDebt(debtNode: Node): Promise<SkillRegistryEntry | null> {
    // Look at the debt's metadata for area, then find a skill that addresses that area
    const area = (debtNode.metadata as Record<string, string>)?.area;
    if (!area) return null;

    const skills = await this.storage.querySkills({});
    for (const skill of skills) {
      if (skill.areas.includes(area) && skill.detects?.includes('needs-work')) {
        return skill;
      }
    }
    return null;
  }

  async getSkillsForArea(area: string, platform?: string): Promise<SkillRegistryEntry[]> {
    const allSkills = await this.storage.querySkills(platform ? { platform } : {});
    return allSkills.filter(s => s.areas.includes(area));
  }

  // ─── Analysis ─────────────────────────────────────────

  async getProjectHealth(projectId: string): Promise<HealthReport> {
    const stats = await this.storage.getStats();

    const debtResult = await this.storage.queryNodes({ type: 'tech_debt', projectId, limit: 10 });
    const violations = await this.findViolations(projectId);
    const decisions = await this.storage.queryNodes({ type: 'decision', projectId, limit: 10 });
    const recent = await this.storage.queryNodes({ projectId, limit: 10 });

    return {
      projectId,
      stats,
      topDebt: debtResult.items,
      violations,
      openDecisions: decisions.items,
      recentActivity: recent.items,
    };
  }

  async getTechDebtSummary(projectId: string): Promise<{ total: number; bySeverity: Record<string, number> }> {
    const result = await this.storage.queryNodes({ type: 'tech_debt', projectId, limit: 1000 });
    const bySeverity: Record<string, number> = {};
    for (const node of result.items) {
      const sev = (node.metadata as Record<string, string>)?.severity ?? 'unknown';
      bySeverity[sev] = (bySeverity[sev] ?? 0) + 1;
    }
    return { total: result.totalCount, bySeverity };
  }

  async getDecisionLog(projectId?: string): Promise<Node[]> {
    const result = await this.storage.queryNodes({ type: 'decision', projectId, limit: 100 });
    return result.items;
  }

  // ─── Export ───────────────────────────────────────────

  async exportGraph(opts?: ExportOpts): Promise<GraphExport> {
    return this.storage.exportAll(opts);
  }

  async exportSummary(opts?: ExportOpts): Promise<string> {
    const stats = await this.storage.getStats();
    const lines: string[] = [
      '# Thinking Graph Summary',
      '',
      `**Nodes:** ${stats.totalNodes}`,
      `**Edges:** ${stats.totalEdges}`,
      '',
      '## Nodes by Type',
    ];

    for (const [type, count] of Object.entries(stats.nodesByType).sort((a, b) => b[1] - a[1])) {
      lines.push(`- ${type}: ${count}`);
    }

    lines.push('', '## Edges by Type');
    for (const [type, count] of Object.entries(stats.edgesByType).sort((a, b) => b[1] - a[1])) {
      lines.push(`- ${type}: ${count}`);
    }

    if (stats.techDebtCount > 0) {
      lines.push('', `## Tech Debt: ${stats.techDebtCount} items`);
    }
    if (stats.principleViolations > 0) {
      lines.push(`## Principle Violations: ${stats.principleViolations}`);
    }

    // Session utilization — show which tool capabilities were exercised
    const nodeTypes = stats.nodesByType;
    const edgeTypes = stats.edgesByType;
    const totalEdges = stats.totalEdges;

    // Count user-created nodes (exclude pre-seeded principles and skill_result)
    const thinkUsed = (nodeTypes.thought ?? 0) + (nodeTypes.decision ?? 0) +
      (nodeTypes.assumption ?? 0) + (nodeTypes.detection ?? 0) +
      (nodeTypes.tech_debt ?? 0) + (nodeTypes.code_fact ?? 0) > 0;
    const relateUsed = totalEdges > 0;
    const learnUsed = (nodeTypes.insight ?? 0) + (nodeTypes.pattern ?? 0) > 0;
    const researchUsed = (nodeTypes.research ?? 0) > 0;

    const tools = [
      { name: 'think', used: thinkUsed, purpose: 'record reasoning steps' },
      { name: 'relate', used: relateUsed, purpose: 'connect nodes with typed edges' },
      { name: 'recall', used: null, purpose: 'query prior knowledge (not trackable)' },
      { name: 'learn', used: learnUsed, purpose: 'persist insights cross-project' },
      { name: 'research', used: researchUsed, purpose: 'web research via parallel-cli' },
    ];

    lines.push('', '## Tool Utilization');
    for (const t of tools) {
      if (t.used === null) {
        lines.push(`- ${t.name}: ~ (${t.purpose})`);
      } else {
        lines.push(`- ${t.name}: ${t.used ? '✓' : '✗ unused'} (${t.purpose})`);
      }
    }

    // Flag underutilization
    const warnings: string[] = [];
    if (thinkUsed && !relateUsed) {
      warnings.push('Thoughts are unconnected — use `relate` to link dependencies, contradictions, and supporting evidence');
    }
    if (thinkUsed && !learnUsed) {
      warnings.push('No insights persisted — use `learn` to save conclusions that should carry to future sessions');
    }
    if ((nodeTypes.assumption ?? 0) > 0 && !researchUsed) {
      warnings.push('Assumptions recorded but not verified — use `research` to fact-check before building on them');
    }

    if (warnings.length > 0) {
      lines.push('', '## Underutilization Warnings');
      for (const w of warnings) {
        lines.push(`- ⚠ ${w}`);
      }
    }

    return lines.join('\n');
  }

  // ─── Seeding ──────────────────────────────────────────

  async seed(): Promise<{ principles: number; skills: number }> {
    return seedAll(this.storage);
  }
}
