import { readFileSync, appendFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Node, Edge, Session, SkillRegistryEntry } from '../engine/types.js';
import { InMemoryAdapter } from './memory.js';
import { embedText } from './embedding.js';
import { VectorIndex } from './vector-index.js';
import { migrateSqliteToJsonl } from './migrate-sqlite.js';

export interface JSONLAdapterOpts {
  dir: string;
}

export class JSONLAdapter extends InMemoryAdapter {
  private readonly nodesPath: string;
  private readonly edgesPath: string;
  private readonly sessionsPath: string;
  private readonly skillsPath: string;
  private readonly embeddingsPath: string;
  private readonly vectorIndex = new VectorIndex();

  constructor(opts: JSONLAdapterOpts) {
    super();
    this.nodesPath = join(opts.dir, 'nodes.jsonl');
    this.edgesPath = join(opts.dir, 'edges.jsonl');
    this.sessionsPath = join(opts.dir, 'sessions.jsonl');
    this.skillsPath = join(opts.dir, 'skills.jsonl');
    this.embeddingsPath = join(opts.dir, 'embeddings.ndjson');
  }

  async initialize(): Promise<void> {
    mkdirSync(join(this.nodesPath, '..'), { recursive: true });

    await this.maybeRunSqliteMigration();

    for (const line of readLines(this.nodesPath)) {
      await super.insertNode(JSON.parse(line) as Node);
    }

    for (const line of readLines(this.edgesPath)) {
      await super.insertEdge(JSON.parse(line) as Edge);
    }

    // Sessions: last line wins for each id (handles updateSession appends)
    const sessionMap = new Map<string, Session>();
    for (const line of readLines(this.sessionsPath)) {
      const s = JSON.parse(line) as Session;
      sessionMap.set(s.id, s);
    }
    for (const s of sessionMap.values()) {
      await super.insertSession(s);
    }

    // Skills: deduplicated by id
    const skillMap = new Map<string, SkillRegistryEntry>();
    for (const line of readLines(this.skillsPath)) {
      const sk = JSON.parse(line) as SkillRegistryEntry;
      skillMap.set(sk.id, sk);
    }
    for (const sk of skillMap.values()) {
      await super.insertSkill(sk);
    }

    this.vectorIndex.load(this.embeddingsPath);
  }

  async close(): Promise<void> {}

  private async maybeRunSqliteMigration(): Promise<void> {
    const dbPath = process.env.THINKING_GRAPH_PROJECT_DB;
    if (!dbPath) return;
    if (!existsSync(dbPath)) return;
    // Only migrate if JSONL store is empty (first run after upgrade)
    if (existsSync(this.nodesPath)) return;

    console.error(`[thinking-graph] Migrating SQLite data from ${dbPath} to JSONL...`);
    try {
      const counts = await migrateSqliteToJsonl({
        dbPath,
        nodesPath: this.nodesPath,
        edgesPath: this.edgesPath,
        sessionsPath: this.sessionsPath,
        skillsPath: this.skillsPath,
      });
      console.error(`[thinking-graph] Migration complete: ${counts.nodes} nodes, ${counts.edges} edges, ${counts.sessions} sessions, ${counts.skills} skills`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[thinking-graph] SQLite migration skipped: ${msg}`);
    }
  }

  // ─── Nodes ─────────────────────────────────────────────

  async insertNode(node: Node): Promise<void> {
    await super.insertNode(node);
    appendLine(this.nodesPath, node);
    const vec = await embedText(node.content);
    if (vec) this.vectorIndex.append(this.embeddingsPath, node.id, vec);
  }

  override async searchContent(query: string): Promise<Node[]> {
    const vec = await embedText(query);
    if (!vec) return super.searchContent(query);

    const matches = this.vectorIndex.search(vec, 20).filter(m => m.score >= 0.5);
    if (matches.length === 0) return super.searchContent(query);

    const nodes: Node[] = [];
    for (const { id } of matches) {
      const node = await super.getNode(id);
      if (node) nodes.push(node);
    }
    return nodes;
  }

  // ─── Edges ─────────────────────────────────────────────

  async insertEdge(edge: Edge): Promise<boolean> {
    const created = await super.insertEdge(edge);
    if (created) appendLine(this.edgesPath, edge);
    return created;
  }

  // ─── Sessions ──────────────────────────────────────────

  async insertSession(session: Session): Promise<void> {
    await super.insertSession(session);
    appendLine(this.sessionsPath, session);
  }

  async updateSession(id: string, fields: Partial<Session>): Promise<void> {
    await super.updateSession(id, fields);
    const updated = await super.getSession(id);
    if (updated) appendLine(this.sessionsPath, updated);
  }

  // ─── Skill Registry ───────────────────────────────────

  async insertSkill(entry: SkillRegistryEntry): Promise<void> {
    // Idempotent: skip if already in memory (loaded from file or previously seeded)
    const existing = await this.querySkills({ id: entry.id });
    if (existing.length > 0) return;
    await super.insertSkill(entry);
    appendLine(this.skillsPath, entry);
  }
}

// ─── Helpers ───────────────────────────────────────────

function readLines(path: string): string[] {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf-8')
    .split('\n')
    .filter(line => line.trim().length > 0);
}

function appendLine(path: string, value: unknown): void {
  appendFileSync(path, JSON.stringify(value) + '\n', 'utf-8');
}
