export const NODE_TYPES = [
  'thought', 'decision', 'insight', 'code_fact', 'assumption',
  'detection', 'tech_debt', 'principle', 'pattern',
  'skill_result', 'research',
] as const;
export type NodeType = (typeof NODE_TYPES)[number];
export function isNodeType(v: string): v is NodeType {
  return NODE_TYPES.includes(v as NodeType);
}

export const EDGE_TYPES = [
  'depends_on', 'contradicts', 'supports', 'refines',
  'supersedes', 'similar_to', 'located_in', 'violates',
  'addresses', 'detected_by', 'invoked_by',
] as const;
export type EdgeType = (typeof EDGE_TYPES)[number];
export function isEdgeType(v: string): v is EdgeType {
  return EDGE_TYPES.includes(v as EdgeType);
}

// Node types that go to the global DB (cross-project)
export const GLOBAL_NODE_TYPES: NodeType[] = ['insight', 'principle', 'pattern'];

export interface Node {
  id: string;
  type: NodeType;
  content: string;
  sessionId: string;
  projectId?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  // Backward compat with sequential-thinking
  thoughtNumber?: number;
  totalThoughts?: number;
  branchId?: string;
  isRevision?: boolean;
  revisesThought?: number;
}

export interface Edge {
  id: string;
  sourceId: string;
  targetId: string;
  type: EdgeType;
  weight: number;
  reasoning?: string;
  createdAt: string;
}

export interface Session {
  id: string;
  projectId?: string;
  projectPath?: string;
  description?: string;
  startedAt: string;
  lastActiveAt: string;
}

export interface SkillRegistryEntry {
  id: string;
  pluginName: string;
  skillName: string;
  verb?: string;
  invocation: string;
  areas: string[];
  detects: string[];
  produces: string[];
  invokes: string[];
  platform?: string;
}

export interface NodeQuery {
  query?: string;
  type?: NodeType | NodeType[];
  sessionId?: string;
  projectId?: string;
  crossProject?: boolean;
  relatedTo?: string;
  edgeType?: EdgeType | EdgeType[];
  direction?: 'outgoing' | 'incoming' | 'both';
  depth?: number;
  since?: string;
  metadata?: Record<string, unknown>;
  limit?: number;
  offset?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  hasMore: boolean;
}

export interface ScoredNode extends Node {
  /** Fused relevance score from hybrid recall (higher is more relevant). */
  score: number;
}

export interface NodeWithEdges extends Node {
  edges: {
    type: EdgeType;
    direction: 'outgoing' | 'incoming';
    targetId: string;
    targetContent: string;
  }[];
}

export interface ExportOpts {
  format: 'json' | 'summary';
  sessionId?: string;
  projectId?: string;
  type?: NodeType | NodeType[];
  includeEdges?: boolean;
  outputPath?: string;
}

export interface GraphExport {
  exportedAt: string;
  nodeCount: number;
  edgeCount: number;
  sessions: Session[];
  nodes: Node[];
  edges: Edge[];
}

export interface GraphStats {
  totalNodes: number;
  totalEdges: number;
  nodesByType: Record<string, number>;
  edgesByType: Record<string, number>;
  techDebtCount: number;
  principleViolations: number;
}

export interface HealthReport {
  projectId: string;
  stats: GraphStats;
  topDebt: Node[];
  violations: { node: Node; principle: Node }[];
  openDecisions: Node[];
  recentActivity: Node[];
}
