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

// Async embedding (opt-in). When THINKING_GRAPH_ASYNC_EMBED=true, insertNode
// returns right after the durable JSONL append and embeds in the background, so
// a burst of writes is not blocked on model inference. Any vector missing after
// a crash is re-embedded on the next initialize() (self-healing). Default off
// preserves synchronous embed-on-write (and keeps read-your-writes semantics).
const ASYNC_EMBED = process.env.THINKING_GRAPH_ASYNC_EMBED === 'true';

// When embeddings are disabled, embedText always returns null, so there is
// nothing to defer or self-heal.
const EMBEDDINGS_ENABLED = process.env.THINKING_GRAPH_EMBEDDINGS !== 'false';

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
  private embedQueue: Array<{ id: string; content: string; gen: number }> = [];
  private draining = false;
  private drainPromise: Promise<void> | null = null;
  // Per-id embed generation, claimed at write time. The latest write for an id
  // wins, so a stale deferred embed can't clobber a newer inline updateNode.
  private readonly embedGen = new Map<string, number>();
  // Read-side cache listeners, fired when a background embed lands (the one
  // ranking mutation that happens outside a caller-visible write).
  private indexMutationListeners: Array<() => void> = [];

  onIndexMutation(listener: () => void): void {
    this.indexMutationListeners = [...this.indexMutationListeners, listener];
  }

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

    // Self-heal: re-embed any node whose vector never landed (e.g. a crash
    // before the async queue drained). No-op in sync mode / fully-embedded
    // stores, and skipped entirely when embeddings are disabled (nothing to do).
    if (ASYNC_EMBED && EMBEDDINGS_ENABLED) {
      const all = (await this.queryNodes({ limit: Number.MAX_SAFE_INTEGER })).items;
      for (const n of all) {
        if (!this.vectorIndex.has(n.id)) this.enqueueEmbed(n.id, n.content);
      }
    }
  }

  async close(): Promise<void> {
    await this.flushEmbeds();
  }

  // ─── Embedding (sync inline, or async background queue) ────────────────

  /** Claim the next embed generation for an id (call at write time). */
  private claimGen(id: string): number {
    const gen = (this.embedGen.get(id) ?? 0) + 1;
    this.embedGen.set(id, gen);
    return gen;
  }

  private async embedAndStore(id: string, content: string, gen: number): Promise<void> {
    const vec = await embedText(content);
    // Only write if this is still the latest write for the id — a stale deferred
    // embed must not clobber a newer inline updateNode re-embed.
    if (vec && this.embedGen.get(id) === gen) {
      this.vectorIndex.append(this.embeddingsPath, id, vec);
      // A throwing listener must not fail the write path (sync mode) or
      // mislabel a landed embed as failed (async mode).
      for (const listener of this.indexMutationListeners) {
        try {
          listener();
        } catch (err) {
          console.error('[thinking-graph] index-mutation listener failed:', err);
        }
      }
    }
  }

  private enqueueEmbed(id: string, content: string): void {
    // Claim the generation now (write order), not when the drain later runs.
    this.embedQueue.push({ id, content, gen: this.claimGen(id) });
    this.startDrain();
  }

  private startDrain(): void {
    if (this.draining) return;
    this.draining = true;
    this.drainPromise = this.drainEmbedQueue().finally(() => {
      this.draining = false;
      // Restart if anything was enqueued during the drain or in the tiny window
      // before this handler ran — otherwise the item would sit undrained and
      // flushEmbeds() could spin. The finally body is synchronous, so this
      // check and the enqueue cannot interleave.
      if (this.embedQueue.length > 0) this.startDrain();
    });
  }

  private async drainEmbedQueue(): Promise<void> {
    // Take the current batch by swapping the array (O(1)) instead of shift()
    // (O(n) each). Items enqueued during the batch land in the fresh array and
    // are picked up by the next loop iteration.
    while (this.embedQueue.length > 0) {
      const batch = this.embedQueue;
      this.embedQueue = [];
      for (const { id, content, gen } of batch) {
        // Skip if a newer write already superseded this one (generation moved on).
        if (this.embedGen.get(id) !== gen) continue;
        // Never let a single failed embed reject the un-awaited drain promise
        // (would surface as an unhandledRejection) or abort the rest of the batch.
        try {
          await this.embedAndStore(id, content, gen);
        } catch (err) {
          console.error('[thinking-graph] background embed failed:', err);
        }
      }
    }
  }

  /** Await all pending background embeddings (tests + graceful shutdown). */
  async flushEmbeds(): Promise<void> {
    while (this.draining || this.embedQueue.length > 0) {
      if (this.drainPromise) await this.drainPromise;
      else await Promise.resolve();
    }
  }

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
    // Durable write is done; embed inline (default) or defer to the background
    // queue so the write returns without waiting on model inference. Nothing to
    // do when embeddings are disabled.
    if (!EMBEDDINGS_ENABLED) return;
    if (ASYNC_EMBED) this.enqueueEmbed(node.id, node.content);
    else await this.embedAndStore(node.id, node.content, this.claimGen(node.id));
  }

  async updateNode(id: string, fields: Partial<Node>): Promise<void> {
    await super.updateNode(id, fields);
    // Persist the new version; on reload the last line for an id wins.
    const updated = await super.getNode(id);
    if (!updated) return;
    appendLine(this.nodesPath, updated);
    // Re-embed when content changed so the vector index does not go stale for
    // findNearest / hybrid recall. (Reinforcement updates metadata only, so this
    // is skipped on the hot duplicate-learn path.) Kept inline even in async mode
    // — content updates are rare, and an inline write wins the drain's has() skip.
    if (fields.content !== undefined && EMBEDDINGS_ENABLED) {
      await this.embedAndStore(id, updated.content, this.claimGen(id));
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
