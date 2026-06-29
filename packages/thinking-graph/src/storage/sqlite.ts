import Database from 'better-sqlite3';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import type {
  Node, Edge, Session, SkillRegistryEntry,
  NodeQuery, PaginatedResult, EdgeType,
  ExportOpts, GraphExport, GraphStats,
} from '../engine/types.js';
import type { StorageAdapter } from './adapter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATION_PATH = join(__dirname, '../../migrations/001-initial.sql');

export interface SQLiteAdapterOpts {
  dbPath: string;
}

export class SQLiteAdapter implements StorageAdapter {
  private db!: Database.Database;
  private readonly dbPath: string;

  constructor(opts: SQLiteAdapterOpts) {
    this.dbPath = opts.dbPath;
  }

  async initialize(): Promise<void> {
    const dir = dirname(this.dbPath);
    mkdirSync(dir, { recursive: true });

    this.db = new Database(this.dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('busy_timeout = 5000');

    // Run migration (multi-statement)
    const sql = readFileSync(MIGRATION_PATH, 'utf-8');
    this.db.exec(sql);

    // Backfill FTS5 if nodes exist but index is empty
    this.backfillFts();
  }

  async close(): Promise<void> {
    this.db.close();
  }

  private backfillFts(): void {
    const ftsCount = (this.db.prepare('SELECT COUNT(*) as cnt FROM nodes_fts').get() as { cnt: number }).cnt;
    const nodeCount = (this.db.prepare('SELECT COUNT(*) as cnt FROM nodes').get() as { cnt: number }).cnt;
    if (ftsCount === 0 && nodeCount > 0) {
      this.db.exec('INSERT INTO nodes_fts(rowid, content) SELECT rowid, content FROM nodes');
    }
  }

  // ─── Helpers ──────────────────────────────────────────

  private run(sql: string, params: unknown[] = []): void {
    this.db.prepare(sql).run(...params);
  }

  private get(sql: string, params: unknown[] = []): Record<string, unknown> | undefined {
    return this.db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
  }

  private all(sql: string, params: unknown[] = []): Record<string, unknown>[] {
    return this.db.prepare(sql).all(...params) as Record<string, unknown>[];
  }

  // ─── Nodes ─────────────────────────────────────────────

  async insertNode(node: Node): Promise<void> {
    this.run(`
      INSERT INTO nodes (id, type, content, session_id, project_id, metadata,
        created_at, updated_at, thought_number, total_thoughts, branch_id,
        is_revision, revises_thought)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      node.id, node.type, node.content, node.sessionId, node.projectId ?? null,
      JSON.stringify(node.metadata), node.createdAt, node.updatedAt,
      node.thoughtNumber ?? null, node.totalThoughts ?? null,
      node.branchId ?? null, node.isRevision ? 1 : 0,
      node.revisesThought ?? null,
    ]);
  }

  // Supports only mutable content fields: content, metadata, updatedAt.
  // (reinforceNode, the only runtime caller, updates just metadata + updatedAt;
  // content is included for a general updateNode.) Other Node fields are
  // intentionally not mutable here — this adapter is migration-only, and node
  // identity/lineage fields (sessionId, projectId, thought*) are set once at
  // insert. Extend the mapping if a real updateNode caller needs more.
  async updateNode(id: string, fields: Partial<Node>): Promise<void> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (fields.content !== undefined) {
      sets.push('content = ?');
      params.push(fields.content);
    }
    if (fields.metadata !== undefined) {
      sets.push('metadata = ?');
      params.push(JSON.stringify(fields.metadata));
    }
    if (fields.updatedAt !== undefined) {
      sets.push('updated_at = ?');
      params.push(fields.updatedAt);
    }

    if (sets.length > 0) {
      params.push(id);
      this.run(`UPDATE nodes SET ${sets.join(', ')} WHERE id = ?`, params);
    }
  }

  async getNode(id: string): Promise<Node | null> {
    const row = this.get('SELECT * FROM nodes WHERE id = ?', [id]);
    return row ? this.rowToNode(row) : null;
  }

  async queryNodes(query: NodeQuery): Promise<PaginatedResult<Node>> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (query.type) {
      const types = Array.isArray(query.type) ? query.type : [query.type];
      conditions.push(`type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }
    if (query.sessionId) {
      conditions.push('session_id = ?');
      params.push(query.sessionId);
    }
    if (query.projectId && !query.crossProject) {
      conditions.push('project_id = ?');
      params.push(query.projectId);
    }
    if (query.since) {
      conditions.push('created_at >= ?');
      params.push(query.since);
    }
    if (query.query) {
      conditions.push('content LIKE ?');
      params.push(`%${query.query}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = this.get(`SELECT COUNT(*) as cnt FROM nodes ${where}`, params) as { cnt: number };
    const totalCount = countRow.cnt;

    const limit = query.limit ?? 20;
    const offset = query.offset ?? 0;

    const rows = this.all(
      `SELECT * FROM nodes ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    return {
      items: rows.map(r => this.rowToNode(r)),
      totalCount,
      hasMore: offset + limit < totalCount,
    };
  }

  async searchContent(text: string, limit = 20): Promise<Node[]> {
    try {
      const rows = this.all(`
        SELECT n.* FROM nodes n
        WHERE n.rowid IN (SELECT rowid FROM nodes_fts WHERE nodes_fts MATCH ?)
        ORDER BY n.created_at DESC
        LIMIT ?
      `, [text, limit]);
      return rows.map(r => this.rowToNode(r));
    } catch {
      // Fallback for queries that aren't valid FTS5 syntax
      const rows = this.all(`
        SELECT * FROM nodes WHERE content LIKE ? ORDER BY created_at DESC LIMIT ?
      `, [`%${text}%`, limit]);
      return rows.map(r => this.rowToNode(r));
    }
  }

  // ─── Edges ─────────────────────────────────────────────

  async insertEdge(edge: Edge): Promise<boolean> {
    try {
      this.run(`
        INSERT INTO edges (id, source_id, target_id, type, weight, reasoning, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        edge.id, edge.sourceId, edge.targetId, edge.type,
        edge.weight, edge.reasoning ?? null, edge.createdAt,
      ]);
      return true;
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE constraint')) {
        return false;
      }
      throw err;
    }
  }

  async getEdgesFrom(nodeId: string, type?: EdgeType): Promise<Edge[]> {
    const sql = type
      ? 'SELECT * FROM edges WHERE source_id = ? AND type = ?'
      : 'SELECT * FROM edges WHERE source_id = ?';
    const params = type ? [nodeId, type] : [nodeId];
    return this.all(sql, params).map(r => this.rowToEdge(r));
  }

  async getEdgesTo(nodeId: string, type?: EdgeType): Promise<Edge[]> {
    const sql = type
      ? 'SELECT * FROM edges WHERE target_id = ? AND type = ?'
      : 'SELECT * FROM edges WHERE target_id = ?';
    const params = type ? [nodeId, type] : [nodeId];
    return this.all(sql, params).map(r => this.rowToEdge(r));
  }

  async traverseEdges(startId: string, type: EdgeType, maxDepth: number): Promise<Node[]> {
    const rows = this.all(`
      WITH RECURSIVE chain(id, depth) AS (
        SELECT target_id, 1
        FROM edges
        WHERE source_id = ? AND type = ?
        UNION ALL
        SELECT e.target_id, c.depth + 1
        FROM edges e
        JOIN chain c ON e.source_id = c.id
        WHERE e.type = ? AND c.depth < ?
      )
      SELECT DISTINCT n.* FROM nodes n
      JOIN chain c ON n.id = c.id
      ORDER BY c.depth
    `, [startId, type, type, maxDepth]);

    return rows.map(r => this.rowToNode(r));
  }

  // ─── Sessions ──────────────────────────────────────────

  async insertSession(session: Session): Promise<void> {
    this.run(`
      INSERT INTO sessions (id, project_id, project_path, description, started_at, last_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      session.id, session.projectId ?? null, session.projectPath ?? null,
      session.description ?? null, session.startedAt, session.lastActiveAt,
    ]);
  }

  async getSession(id: string): Promise<Session | null> {
    const row = this.get('SELECT * FROM sessions WHERE id = ?', [id]);
    return row ? this.rowToSession(row) : null;
  }

  async updateSession(id: string, fields: Partial<Session>): Promise<void> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (fields.lastActiveAt !== undefined) {
      sets.push('last_active = ?');
      params.push(fields.lastActiveAt);
    }
    if (fields.description !== undefined) {
      sets.push('description = ?');
      params.push(fields.description);
    }

    if (sets.length > 0) {
      params.push(id);
      this.run(`UPDATE sessions SET ${sets.join(', ')} WHERE id = ?`, params);
    }
  }

  // ─── Skill Registry ───────────────────────────────────

  async insertSkill(entry: SkillRegistryEntry): Promise<void> {
    this.run(`
      INSERT OR IGNORE INTO skill_registry
        (id, plugin_name, skill_name, verb, invocation, areas, detects, produces, invokes, platform)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      entry.id, entry.pluginName, entry.skillName, entry.verb ?? null,
      entry.invocation, JSON.stringify(entry.areas), JSON.stringify(entry.detects),
      JSON.stringify(entry.produces), JSON.stringify(entry.invokes), entry.platform ?? null,
    ]);
  }

  async querySkills(filter: Partial<SkillRegistryEntry>): Promise<SkillRegistryEntry[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.id) { conditions.push('id = ?'); params.push(filter.id); }
    if (filter.pluginName) { conditions.push('plugin_name = ?'); params.push(filter.pluginName); }
    if (filter.skillName) { conditions.push('skill_name = ?'); params.push(filter.skillName); }
    if (filter.verb) { conditions.push('verb = ?'); params.push(filter.verb); }
    if (filter.platform) {
      conditions.push("(platform = ? OR platform = 'all')");
      params.push(filter.platform);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.all(`SELECT * FROM skill_registry ${where}`, params);

    return rows.map(r => ({
      id: r.id as string,
      pluginName: r.plugin_name as string,
      skillName: r.skill_name as string,
      verb: r.verb as string | undefined,
      invocation: r.invocation as string,
      areas: JSON.parse(r.areas as string),
      detects: JSON.parse(r.detects as string),
      produces: JSON.parse(r.produces as string),
      invokes: JSON.parse(r.invokes as string),
      platform: r.platform as string | undefined,
    }));
  }

  // ─── Export ────────────────────────────────────────────

  async exportAll(opts?: ExportOpts): Promise<GraphExport> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (opts?.sessionId) { conditions.push('session_id = ?'); params.push(opts.sessionId); }
    if (opts?.projectId) { conditions.push('project_id = ?'); params.push(opts.projectId); }
    if (opts?.type) {
      const types = Array.isArray(opts.type) ? opts.type : [opts.type];
      conditions.push(`type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const nodeRows = this.all(`SELECT * FROM nodes ${where}`, params);
    const nodes = nodeRows.map(r => this.rowToNode(r));

    let edges: Edge[] = [];
    if (opts?.includeEdges !== false) {
      const nodeIds = nodes.map(n => n.id);
      if (nodeIds.length > 0) {
        const placeholders = nodeIds.map(() => '?').join(',');
        const edgeRows = this.all(
          `SELECT * FROM edges WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})`,
          [...nodeIds, ...nodeIds],
        );
        edges = edgeRows.map(r => this.rowToEdge(r));
      }
    }

    const sessionRows = this.all('SELECT * FROM sessions');

    return {
      exportedAt: new Date().toISOString(),
      nodeCount: nodes.length,
      edgeCount: edges.length,
      sessions: sessionRows.map(r => this.rowToSession(r)),
      nodes,
      edges,
    };
  }

  // ─── Stats ─────────────────────────────────────────────

  async getStats(): Promise<GraphStats> {
    const nodesByType: Record<string, number> = {};
    const ntRows = this.all('SELECT type, COUNT(*) as cnt FROM nodes GROUP BY type');
    for (const r of ntRows) nodesByType[r.type as string] = r.cnt as number;

    const edgesByType: Record<string, number> = {};
    const etRows = this.all('SELECT type, COUNT(*) as cnt FROM edges GROUP BY type');
    for (const r of etRows) edgesByType[r.type as string] = r.cnt as number;

    const totalNodes = (this.get('SELECT COUNT(*) as cnt FROM nodes') as { cnt: number }).cnt;
    const totalEdges = (this.get('SELECT COUNT(*) as cnt FROM edges') as { cnt: number }).cnt;

    return {
      totalNodes,
      totalEdges,
      nodesByType,
      edgesByType,
      techDebtCount: nodesByType['tech_debt'] ?? 0,
      principleViolations: edgesByType['violates'] ?? 0,
    };
  }

  // ─── Row mappers ───────────────────────────────────────

  private rowToNode(row: Record<string, unknown>): Node {
    return {
      id: row.id as string,
      type: row.type as Node['type'],
      content: row.content as string,
      sessionId: row.session_id as string,
      projectId: row.project_id as string | undefined,
      metadata: JSON.parse((row.metadata as string) || '{}'),
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      thoughtNumber: row.thought_number as number | undefined,
      totalThoughts: row.total_thoughts as number | undefined,
      branchId: row.branch_id as string | undefined,
      isRevision: (row.is_revision as number) === 1,
      revisesThought: row.revises_thought as number | undefined,
    };
  }

  private rowToEdge(row: Record<string, unknown>): Edge {
    return {
      id: row.id as string,
      sourceId: row.source_id as string,
      targetId: row.target_id as string,
      type: row.type as Edge['type'],
      weight: row.weight as number,
      reasoning: row.reasoning as string | undefined,
      createdAt: row.created_at as string,
    };
  }

  private rowToSession(row: Record<string, unknown>): Session {
    return {
      id: row.id as string,
      projectId: row.project_id as string | undefined,
      projectPath: row.project_path as string | undefined,
      description: row.description as string | undefined,
      startedAt: row.started_at as string,
      lastActiveAt: row.last_active as string,
    };
  }
}
