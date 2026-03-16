import type {
  Node, Edge, Session, SkillRegistryEntry,
  NodeQuery, PaginatedResult, EdgeType,
  ExportOpts, GraphExport, GraphStats,
} from '../engine/types.js';

export interface StorageAdapter {
  // Lifecycle
  initialize(): Promise<void>;
  close(): Promise<void>;

  // Nodes
  insertNode(node: Node): Promise<void>;
  getNode(id: string): Promise<Node | null>;
  queryNodes(query: NodeQuery): Promise<PaginatedResult<Node>>;
  searchContent(text: string, limit?: number): Promise<Node[]>;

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
