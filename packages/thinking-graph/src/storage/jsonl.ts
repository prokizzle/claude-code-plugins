import { readFileSync, appendFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Node, Edge, Session, SkillRegistryEntry, ScoredNode, NodeType } from '../engine/types.js';
import { InMemoryAdapter } from './memory.js';
import type { HybridSearchOpts } from './adapter.js';
import { embedText } from './embedding.js';
import { fuseHybrid } from '../engine/fusion.js';
import { tokenize } from '../engine/dedup.js';
import { config } from '../config.js';
import { VectorIndex } from './vector-index.js';
import { migrateSqliteToJsonl } from './migrate-sqlite.js';

// Hybrid recall tuning. Dense (semantic) is weighted above lexical so that
// semantically-related nodes with no shared tokens still surface; lexical keeps
// exact-term matches competitive. Channel weights are env-overridable via
// config. DENSE_TOP_K caps the number of dense candidates kept (the cosine scan
// itself is O(N) over the filtered set). DENSE_MIN_COSINE drops near-orthogonal
// candidates so unrelated nodes are not pulled in (calibrated for bge-small).
const DENSE_TOP_K = 50;
const DENSE_MIN_COSINE = 0.25;
const DENSE_WEIGHT = config.denseWeight;
const LEXICAL_WEIGHT = config.lexicalWeight;

// updateNode (used by node reinforcement on every duplicate learn) appends a new
// line per write, so a hot-duplicate node accumulates dead lines. On reload, if
// nodes.jsonl has grown well beyond the live node count, rewrite it from the
// in-memory survivors to bound both disk size and replay cost.
const COMPACTION_MIN_LINES = 200;
const COMPACTION_FACTOR = 3;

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

    let rawNodeLines = 0;
    for (const line of readLines(this.nodesPath)) {
      await super.insertNode(JSON.parse(line) as Node);
      rawNodeLines++;
    }
    await this.compactNodesIfBloated(rawNodeLines);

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

  /**
   * Rewrite nodes.jsonl from the in-memory survivors when append churn (from
   * updateNode/reinforcement) has bloated it well past the live node count.
   * Last-line-wins reload makes the dropped lines redundant; this just reclaims
   * the space and keeps startup replay bounded.
   */
  private async compactNodesIfBloated(rawLineCount: number): Promise<void> {
    if (rawLineCount <= COMPACTION_MIN_LINES) return;
    const nodes = (await this.queryNodes({ limit: Number.MAX_SAFE_INTEGER })).items;
    if (rawLineCount <= COMPACTION_FACTOR * Math.max(1, nodes.length)) return;
    const body = nodes.map(n => JSON.stringify(n)).join('\n');
    writeFileSync(this.nodesPath, body ? body + '\n' : '', 'utf-8');
  }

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

  async updateNode(id: string, fields: Partial<Node>): Promise<void> {
    await super.updateNode(id, fields);
    // Persist the new version; on reload the last line for an id wins.
    const updated = await super.getNode(id);
    if (!updated) return;
    appendLine(this.nodesPath, updated);
    // Re-embed when content changed so the vector index does not go stale for
    // findNearest / hybrid recall. (Reinforcement updates metadata only, so this
    // is skipped on the hot duplicate-learn path.)
    if (fields.content !== undefined) {
      const vec = await embedText(updated.content);
      if (vec) this.vectorIndex.append(this.embeddingsPath, id, vec);
    }
  }

  async findNearest(
    content: string,
    opts: { type: NodeType; projectId?: string },
  ): Promise<{ id: string; score: number } | null> {
    const vec = await embedText(content);
    if (!vec) return null;
    const candidates = this.filterNodes({ type: opts.type, projectId: opts.projectId });
    if (candidates.length === 0) return null;
    const allow = new Set(candidates.map(n => n.id));
    const [top] = this.vectorIndex.search(vec, 1, allow);
    return top ? { id: top.id, score: top.score } : null;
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

  override async searchHybrid(opts: HybridSearchOpts): Promise<ScoredNode[]> {
    const { nodes, lexical } = await this.lexicalCandidates(opts);
    if (nodes.size === 0) return [];

    const lexicalOnly = (): Promise<ScoredNode[]> =>
      Promise.resolve(fuseHybrid({ nodes, channels: [{ scores: lexical, weight: 1 }] }));

    // A query that tokenizes to nothing (punctuation/whitespace only) has no
    // lexical or semantic intent — skip the embed call and the dense channel.
    if (tokenize(opts.query).length === 0) return lexicalOnly();

    const qVec = await embedText(opts.query);
    if (!qVec) {
      // Embeddings disabled or model failed to load: degrade to lexical-only.
      // (A cold-but-loadable model blocks until ready, then returns a vector.)
      return lexicalOnly();
    }

    // Filter BEFORE ranking (allow-set) so a scoped recall sees the top-K of
    // in-filter survivors, not the global top-K intersected with the filter.
    const dense = new Map<string, number>();
    for (const m of this.vectorIndex.search(qVec, DENSE_TOP_K, new Set(nodes.keys()))) {
      if (m.score >= DENSE_MIN_COSINE) dense.set(m.id, m.score);
    }

    return fuseHybrid({
      nodes,
      channels: [
        { scores: dense, weight: DENSE_WEIGHT },
        { scores: lexical, weight: LEXICAL_WEIGHT },
      ],
    });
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
