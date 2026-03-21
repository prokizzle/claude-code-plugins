import type {
  Node, Edge, Session, SkillRegistryEntry,
  NodeQuery, PaginatedResult, EdgeType,
  ExportOpts, GraphExport, GraphStats,
} from '../engine/types.js';
import type { StorageAdapter } from './adapter.js';

export class InMemoryAdapter implements StorageAdapter {
  private nodes = new Map<string, Node>();
  private edges = new Map<string, Edge>();
  private sessions = new Map<string, Session>();
  private skills = new Map<string, SkillRegistryEntry>();

  async initialize(): Promise<void> {}
  async close(): Promise<void> {}

  // ─── Nodes ─────────────────────────────────────────────

  async insertNode(node: Node): Promise<void> {
    this.nodes.set(node.id, { ...node });
  }

  async getNode(id: string): Promise<Node | null> {
    return this.nodes.get(id) ?? null;
  }

  async queryNodes(query: NodeQuery): Promise<PaginatedResult<Node>> {
    let results = [...this.nodes.values()];

    if (query.type) {
      const types = Array.isArray(query.type) ? query.type : [query.type];
      results = results.filter(n => types.includes(n.type));
    }
    if (query.sessionId) {
      results = results.filter(n => n.sessionId === query.sessionId);
    }
    if (query.projectId && !query.crossProject) {
      results = results.filter(n => n.projectId === query.projectId);
    }
    if (query.since) {
      results = results.filter(n => n.createdAt >= query.since!);
    }
    if (query.query) {
      const q = query.query.toLowerCase();
      results = results.filter(n => n.content.toLowerCase().includes(q));
    }

    // Sort by createdAt desc
    results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const totalCount = results.length;
    const offset = query.offset ?? 0;
    const limit = query.limit ?? 20;
    const items = results.slice(offset, offset + limit);

    return { items, totalCount, hasMore: offset + limit < totalCount };
  }

  async searchContent(text: string, limit = 20): Promise<Node[]> {
    const q = text.toLowerCase();
    return [...this.nodes.values()]
      .filter(n => n.content.toLowerCase().includes(q))
      .slice(0, limit);
  }

  // ─── Edges ─────────────────────────────────────────────

  async insertEdge(edge: Edge): Promise<boolean> {
    // Check for duplicate (same source, target, type)
    for (const e of this.edges.values()) {
      if (e.sourceId === edge.sourceId && e.targetId === edge.targetId && e.type === edge.type) {
        return false;
      }
    }
    this.edges.set(edge.id, { ...edge });
    return true;
  }

  async getEdgesFrom(nodeId: string, type?: EdgeType): Promise<Edge[]> {
    return [...this.edges.values()].filter(
      e => e.sourceId === nodeId && (!type || e.type === type),
    );
  }

  async getEdgesTo(nodeId: string, type?: EdgeType): Promise<Edge[]> {
    return [...this.edges.values()].filter(
      e => e.targetId === nodeId && (!type || e.type === type),
    );
  }

  async traverseEdges(startId: string, type: EdgeType, maxDepth: number): Promise<Node[]> {
    const visited = new Set<string>();
    const result: Node[] = [];
    let frontier = [startId];

    for (let depth = 0; depth < maxDepth && frontier.length > 0; depth++) {
      const nextFrontier: string[] = [];
      for (const id of frontier) {
        if (visited.has(id)) continue;
        visited.add(id);
        const edges = await this.getEdgesFrom(id, type);
        for (const edge of edges) {
          if (!visited.has(edge.targetId)) {
            const node = await this.getNode(edge.targetId);
            if (node) {
              result.push(node);
              nextFrontier.push(edge.targetId);
            }
          }
        }
      }
      frontier = nextFrontier;
    }
    return result;
  }

  // ─── Sessions ──────────────────────────────────────────

  async insertSession(session: Session): Promise<void> {
    this.sessions.set(session.id, { ...session });
  }

  async getSession(id: string): Promise<Session | null> {
    return this.sessions.get(id) ?? null;
  }

  async updateSession(id: string, fields: Partial<Session>): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      this.sessions.set(id, { ...session, ...fields });
    }
  }

  // ─── Skill Registry ───────────────────────────────────

  async insertSkill(entry: SkillRegistryEntry): Promise<void> {
    this.skills.set(entry.id, { ...entry });
  }

  async querySkills(filter: Partial<SkillRegistryEntry>): Promise<SkillRegistryEntry[]> {
    return [...this.skills.values()].filter(s => {
      if (filter.id && s.id !== filter.id) return false;
      if (filter.pluginName && s.pluginName !== filter.pluginName) return false;
      if (filter.skillName && s.skillName !== filter.skillName) return false;
      if (filter.verb && s.verb !== filter.verb) return false;
      if (filter.platform && s.platform !== filter.platform && s.platform !== 'all') return false;
      return true;
    });
  }

  // ─── Export ────────────────────────────────────────────

  async exportAll(opts?: ExportOpts): Promise<GraphExport> {
    let nodes = [...this.nodes.values()];
    let edges = [...this.edges.values()];

    if (opts?.sessionId) {
      nodes = nodes.filter(n => n.sessionId === opts.sessionId);
    }
    if (opts?.projectId) {
      nodes = nodes.filter(n => n.projectId === opts.projectId);
    }
    if (opts?.type) {
      const types = Array.isArray(opts.type) ? opts.type : [opts.type];
      nodes = nodes.filter(n => types.includes(n.type));
    }

    const nodeIds = new Set(nodes.map(n => n.id));
    if (opts?.includeEdges !== false) {
      edges = edges.filter(e => nodeIds.has(e.sourceId) || nodeIds.has(e.targetId));
    } else {
      edges = [];
    }

    return {
      exportedAt: new Date().toISOString(),
      nodeCount: nodes.length,
      edgeCount: edges.length,
      sessions: [...this.sessions.values()],
      nodes,
      edges,
    };
  }

  // ─── Stats ─────────────────────────────────────────────

  async getStats(): Promise<GraphStats> {
    const nodesByType: Record<string, number> = {};
    for (const n of this.nodes.values()) {
      nodesByType[n.type] = (nodesByType[n.type] ?? 0) + 1;
    }

    const edgesByType: Record<string, number> = {};
    for (const e of this.edges.values()) {
      edgesByType[e.type] = (edgesByType[e.type] ?? 0) + 1;
    }

    return {
      totalNodes: this.nodes.size,
      totalEdges: this.edges.size,
      nodesByType,
      edgesByType,
      techDebtCount: nodesByType['tech_debt'] ?? 0,
      principleViolations: edgesByType['violates'] ?? 0,
    };
  }
}
