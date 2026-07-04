import type {
  Node, Edge, Session, SkillRegistryEntry,
  NodeQuery, PaginatedResult, EdgeType, NodeType, ScoredNode,
  ExportOpts, GraphExport, GraphStats,
} from '../engine/types.js';

/** Attribute filters for a hybrid (semantic + lexical) recall. */
export interface HybridSearchOpts {
  query: string;
  type?: NodeType | NodeType[];
  sessionId?: string;
  projectId?: string;
  crossProject?: boolean;
  since?: string;
}

export interface StorageAdapter {
  // Lifecycle
  initialize(): Promise<void>;
  close(): Promise<void>;

  // Nodes
  insertNode(node: Node): Promise<void>;
  updateNode(id: string, fields: Partial<Node>): Promise<void>;
  getNode(id: string): Promise<Node | null>;
  queryNodes(query: NodeQuery): Promise<PaginatedResult<Node>>;
  searchContent(text: string, limit?: number): Promise<Node[]>;
  /**
   * Highest-cosine same-type (and same-project, when given) node for `content`.
   * Optional: adapters without an embedding index omit it (callers fall back to
   * Jaccard similarity). Returns null when no embedding is available or no node
   * matches the filter.
   */
  findNearest?(content: string, opts: { type: NodeType; projectId?: string }): Promise<{ id: string; score: number } | null>;
  /**
   * Ranked hybrid recall fusing semantic (dense vector) and lexical channels
   * with a recency reward. Optional: adapters without an embedding index may
   * omit it (callers fall back to queryNodes substring search).
   */
  searchHybrid?(opts: HybridSearchOpts): Promise<ScoredNode[]>;
  /**
   * Register a listener fired when the adapter mutates ranking inputs outside
   * a caller-visible write — e.g. a background (async) embed landing in the
   * vector index. Lets read-side caches invalidate instead of serving
   * pre-embedding rankings until their TTL. Optional: adapters whose mutations
   * all happen inside insert/update calls omit it.
   */
  onIndexMutation?(listener: () => void): void;

  // Edges
  insertEdge(edge: Edge): Promise<boolean>; // false if duplicate
  getEdgesFrom(nodeId: string, type?: EdgeType): Promise<Edge[]>;
  getEdgesTo(nodeId: string, type?: EdgeType): Promise<Edge[]>;
  traverseEdges(startId: string, type: EdgeType, maxDepth: number): Promise<Node[]>;

  // Sessions
  insertSession(session: Session): Promise<void>;
  getSession(id: string): Promise<Session | null>;
  updateSession(id: string, fields: Partial<Session>): Promise<void>;

  // Skill Registry
  insertSkill(entry: SkillRegistryEntry): Promise<void>;
  querySkills(filter: Partial<SkillRegistryEntry>): Promise<SkillRegistryEntry[]>;

  // Export
  exportAll(opts?: ExportOpts): Promise<GraphExport>;

  // Stats
  getStats(): Promise<GraphStats>;
}
