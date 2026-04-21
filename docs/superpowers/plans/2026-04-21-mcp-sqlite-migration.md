# MCP SQLite Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix thinking-graph and knowledge-graph MCP server startup failures by standardizing on `better-sqlite3`, officializing FTS5, publishing knowledge-graph to npm, and aligning conventions.

**Architecture:** Two independent workstreams with aligned conventions. thinking-graph swaps `sql.js` for `better-sqlite3` and adds FTS5 to its migration. knowledge-graph gets renamed, packaged for npm, and env var expansion. Both converge on the same SQLite PRAGMA set and path resolution pattern.

**Tech Stack:** TypeScript (ES2022), better-sqlite3, FTS5, MCP SDK, npm publishing

---

### Task 1: Update thinking-graph package.json dependencies

**Files:**
- Modify: `packages/thinking-graph/package.json`

- [ ] **Step 1: Replace sql.js with better-sqlite3**

Open `packages/thinking-graph/package.json` and make these changes:

In `dependencies`, remove `sql.js` and add `better-sqlite3`:

```json
"dependencies": {
  "@modelcontextprotocol/sdk": "^1.12.0",
  "better-sqlite3": "^12.8.0",
  "gray-matter": "^4.0.3",
  "uuid": "^10.0.0",
  "zod": "^3.23.0"
}
```

In `devDependencies`, add `@types/better-sqlite3`:

```json
"devDependencies": {
  "@types/better-sqlite3": "^7.6.13",
  "@types/node": "^25.5.0",
  "@types/uuid": "^10.0.0",
  "typescript": "^5.5.0",
  "vitest": "^3.0.0"
}
```

Bump version to `1.13.0`:

```json
"version": "1.13.0",
```

- [ ] **Step 2: Install dependencies**

Run: `cd packages/thinking-graph && npm install`

Expected: `better-sqlite3` installs with native compilation, `sql.js` is removed from `node_modules`.

- [ ] **Step 3: Commit**

```bash
git add packages/thinking-graph/package.json packages/thinking-graph/package-lock.json
git commit -m "chore(thinking-graph): swap sql.js for better-sqlite3, bump to v1.13.0"
```

---

### Task 2: Add FTS5 to thinking-graph migration

**Files:**
- Modify: `packages/thinking-graph/migrations/001-initial.sql`

- [ ] **Step 1: Append FTS5 virtual table and triggers to migration**

Add the following at the end of `packages/thinking-graph/migrations/001-initial.sql`, after the `skill_registry` table:

```sql

-- ─── Full-Text Search ────────────────────────────────────

CREATE VIRTUAL TABLE IF NOT EXISTS nodes_fts USING fts5(
  content,
  content='nodes',
  content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS nodes_ai AFTER INSERT ON nodes BEGIN
  INSERT INTO nodes_fts(rowid, content) VALUES (new.rowid, new.content);
END;

CREATE TRIGGER IF NOT EXISTS nodes_au AFTER UPDATE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, content) VALUES ('delete', old.rowid, old.content);
  INSERT INTO nodes_fts(rowid, content) VALUES (new.rowid, new.content);
END;

CREATE TRIGGER IF NOT EXISTS nodes_ad AFTER DELETE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, content) VALUES ('delete', old.rowid, old.content);
END;
```

- [ ] **Step 2: Commit**

```bash
git add packages/thinking-graph/migrations/001-initial.sql
git commit -m "feat(thinking-graph): add FTS5 virtual table and sync triggers to migration"
```

---

### Task 3: Rewrite thinking-graph SQLiteAdapter for better-sqlite3

**Files:**
- Modify: `packages/thinking-graph/src/storage/sqlite.ts`

- [ ] **Step 1: Write the failing test — verify adapter opens with better-sqlite3**

The existing test file `packages/thinking-graph/__tests__/storage-sqlite.test.ts` already covers insert, query, search, edges, traversal, persistence, and stats. The tests will fail after the rewrite until the adapter compiles — that's the red phase. Run to confirm current failure:

Run: `cd packages/thinking-graph && npx vitest run __tests__/storage-sqlite.test.ts 2>&1 | tail -20`

Expected: FAIL — `sql.js` is no longer installed.

- [ ] **Step 2: Rewrite sqlite.ts**

Replace the entire contents of `packages/thinking-graph/src/storage/sqlite.ts` with:

```typescript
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
```

- [ ] **Step 3: Run tests to verify they pass**

Run: `cd packages/thinking-graph && npx vitest run __tests__/storage-sqlite.test.ts`

Expected: All 9 tests PASS, including "searches with FTS" which now uses FTS5 MATCH.

- [ ] **Step 4: Commit**

```bash
git add packages/thinking-graph/src/storage/sqlite.ts
git commit -m "feat(thinking-graph): rewrite SQLiteAdapter for better-sqlite3 with FTS5"
```

---

### Task 4: Add expandHome to thinking-graph entry point

**Files:**
- Modify: `packages/thinking-graph/src/index.ts`

- [ ] **Step 1: Add expandHome utility and apply to all path env vars**

In `packages/thinking-graph/src/index.ts`, add the `expandHome` function after the existing imports:

```typescript
import { homedir } from 'os';

function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
}
```

Then update the three places that read path env vars:

Replace:
```typescript
const storage = memoryOnly
  ? new InMemoryAdapter()
  : new SQLiteAdapter({
      dbPath: process.env.THINKING_GRAPH_PROJECT_DB || '.premium/thinking.db',
    });
```

With:
```typescript
const storage = memoryOnly
  ? new InMemoryAdapter()
  : new SQLiteAdapter({
      dbPath: expandHome(process.env.THINKING_GRAPH_PROJECT_DB || '.premium/thinking.db'),
    });
```

Replace:
```typescript
const vaultPath = process.env.THINKING_GRAPH_VAULT_PATH || '~/.premium/vault';
```

With:
```typescript
const vaultPath = expandHome(process.env.THINKING_GRAPH_VAULT_PATH || '~/.premium/vault');
```

- [ ] **Step 2: Verify build compiles**

Run: `cd packages/thinking-graph && npx tsc --noEmit`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add packages/thinking-graph/src/index.ts
git commit -m "fix(thinking-graph): expand tilde in path env vars at startup"
```

---

### Task 5: Run full thinking-graph test suite and verify locally

**Files:**
- No new files

- [ ] **Step 1: Run all tests**

Run: `cd packages/thinking-graph && npx vitest run`

Expected: All tests pass.

- [ ] **Step 2: Test with existing project DB (FTS5 already present)**

Run:
```bash
cd /path/to/feeling-mindful-plugins
THINKING_GRAPH_PROJECT_DB=.premium/thinking.db npx tsx packages/thinking-graph/src/index.ts 2>&1 | head -10
```

Expected: Server starts with `thinking-graph MCP server started` — no FTS5 error.

Press Ctrl+C to stop.

- [ ] **Step 3: Test with global DB (no FTS5 — triggers backfill)**

Run:
```bash
THINKING_GRAPH_PROJECT_DB=~/.premium/thinking.db npx tsx packages/thinking-graph/src/index.ts 2>&1 | head -10
```

Expected: Server starts. Verify backfill ran:

```bash
sqlite3 ~/.premium/thinking.db "SELECT COUNT(*) FROM nodes_fts"
```

Expected: Count > 0 (matching the number of nodes in the DB).

Press Ctrl+C to stop.

- [ ] **Step 4: Build dist for publishing**

Run: `cd packages/thinking-graph && npm run build`

Expected: `dist/` directory populated with compiled JS and declarations.

- [ ] **Step 5: Commit any fixes, then publish**

Run: `cd packages/thinking-graph && npm publish`

Expected: `@feelingmindful/thinking-graph@1.13.0` published to npm.

---

### Task 6: Update knowledge-graph package.json for npm publishing

**Files:**
- Modify: `packages/knowledge-graph/package.json`

- [ ] **Step 1: Update package.json fields**

In `packages/knowledge-graph/package.json`, make these changes:

Change `name`:
```json
"name": "@feelingmindful/knowledge-graph",
```

Change `version`:
```json
"version": "0.2.0",
```

Add after `"version"`:
```json
"description": "Obsidian vault knowledge graph MCP server with semantic search, community detection, and wiki-link traversal",
```

Add `bin`:
```json
"bin": {
  "knowledge-graph": "dist/mcp/index.js"
},
```

Add `files`:
```json
"files": [
  "dist"
],
```

Add `publishConfig`:
```json
"publishConfig": {
  "access": "public",
  "registry": "https://registry.npmjs.org"
},
```

Add `repository`:
```json
"repository": {
  "type": "git",
  "url": "https://github.com/feeling-mindful/feeling-mindful-plugins.git",
  "directory": "packages/knowledge-graph"
},
```

Add `prepublishOnly` to `scripts`:
```json
"scripts": {
  "build": "tsc",
  "prepublishOnly": "npm run build",
  "test": "vitest run",
  "test:watch": "vitest",
  "cli": "tsx src/cli/index.ts"
},
```

- [ ] **Step 2: Commit**

```bash
git add packages/knowledge-graph/package.json
git commit -m "chore(knowledge-graph): prepare package.json for npm publishing as @feelingmindful/knowledge-graph"
```

---

### Task 7: Add shebang and expandHome to knowledge-graph

**Files:**
- Modify: `packages/knowledge-graph/src/mcp/index.ts`
- Modify: `packages/knowledge-graph/src/lib/config.ts`

- [ ] **Step 1: Write the failing test — tilde expansion**

Add a test to `packages/knowledge-graph/test/config.test.ts`:

```typescript
it('expands tilde in vault path', () => {
  process.env.KG_VAULT_PATH = '~/.premium/vault';
  delete process.env.KG_DATA_DIR;
  const config = resolveConfig({});
  expect(config.vaultPath).not.toContain('~');
  expect(config.vaultPath).toContain('/.premium/vault');
});

it('expands tilde in data dir', () => {
  process.env.KG_VAULT_PATH = '/tmp/vault';
  process.env.KG_DATA_DIR = '~/custom-data';
  const config = resolveConfig({});
  expect(config.dataDir).not.toContain('~');
  expect(config.dataDir).toContain('/custom-data');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/knowledge-graph && npx vitest run test/config.test.ts`

Expected: FAIL — `config.vaultPath` still contains `~`.

- [ ] **Step 3: Add expandHome to config.ts**

Replace the entire contents of `packages/knowledge-graph/src/lib/config.ts` with:

```typescript
import { homedir } from 'os';
import { join } from 'path';

export interface KGConfig {
  vaultPath: string;
  dataDir: string;
  dbPath: string;
}

export interface ConfigOverrides {
  vaultPath?: string;
  dataDir?: string;
}

function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
}

export function resolveConfig(overrides: ConfigOverrides): KGConfig {
  const vaultPath = overrides.vaultPath
    ?? process.env.KG_VAULT_PATH;

  if (!vaultPath) {
    throw new Error(
      'Vault path not configured. Set KG_VAULT_PATH or pass --vault-path.'
    );
  }

  const xdgData = process.env.XDG_DATA_HOME
    ?? join(homedir(), '.local', 'share');

  const dataDir = overrides.dataDir
    ?? process.env.KG_DATA_DIR
    ?? join(xdgData, 'knowledge-graph');

  return {
    vaultPath: expandHome(vaultPath),
    dataDir: expandHome(dataDir),
    dbPath: join(expandHome(dataDir), 'kg.db'),
  };
}
```

- [ ] **Step 4: Add shebang to mcp/index.ts**

Add as the very first line of `packages/knowledge-graph/src/mcp/index.ts`:

```typescript
#!/usr/bin/env node
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd packages/knowledge-graph && npx vitest run test/config.test.ts`

Expected: All tests PASS, including the two new tilde expansion tests.

- [ ] **Step 6: Commit**

```bash
git add packages/knowledge-graph/src/lib/config.ts packages/knowledge-graph/src/mcp/index.ts packages/knowledge-graph/test/config.test.ts
git commit -m "feat(knowledge-graph): add tilde expansion and shebang for npm bin"
```

---

### Task 8: Add missing SQLite PRAGMAs to knowledge-graph Store

**Files:**
- Modify: `packages/knowledge-graph/src/lib/store.ts`

- [ ] **Step 1: Write the failing test — verify PRAGMAs are set**

Add a test to `packages/knowledge-graph/test/store.test.ts`. First check what's already there to find the right insertion point:

```typescript
it('sets foreign_keys and busy_timeout PRAGMAs', () => {
  const fk = store.db.pragma('foreign_keys') as Array<{ foreign_keys: number }>;
  expect(fk[0].foreign_keys).toBe(1);
  const bt = store.db.pragma('busy_timeout') as Array<{ busy_timeout: number }>;
  expect(bt[0].busy_timeout).toBe(5000);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/knowledge-graph && npx vitest run test/store.test.ts -t "sets foreign_keys"`

Expected: FAIL — `foreign_keys` is 0 and `busy_timeout` is 0.

- [ ] **Step 3: Add missing PRAGMAs to Store constructor**

In `packages/knowledge-graph/src/lib/store.ts`, in the constructor, add after `this.db.pragma('journal_mode = WAL')`:

```typescript
this.db.pragma('foreign_keys = ON');
this.db.pragma('busy_timeout = 5000');
```

The constructor should now read:

```typescript
constructor(dbPath: string) {
  this.db = new Database(dbPath);
  this.db.pragma('journal_mode = WAL');
  this.db.pragma('foreign_keys = ON');
  this.db.pragma('busy_timeout = 5000');
  sqliteVec.load(this.db);
  this.createSchema();
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd packages/knowledge-graph && npx vitest run test/store.test.ts`

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/knowledge-graph/src/lib/store.ts packages/knowledge-graph/test/store.test.ts
git commit -m "fix(knowledge-graph): add foreign_keys and busy_timeout PRAGMAs"
```

---

### Task 9: Build, test, and publish knowledge-graph

**Files:**
- No new files

- [ ] **Step 1: Run full test suite**

Run: `cd packages/knowledge-graph && npx vitest run`

Expected: All tests pass.

- [ ] **Step 2: Test MCP server locally with tilde expansion**

Run:
```bash
KG_VAULT_PATH=~/.premium/vault npx tsx packages/knowledge-graph/src/mcp/index.ts 2>&1 | head -5
```

Expected: Server starts without error (no output on stdout — MCP uses stdio). Press Ctrl+C.

- [ ] **Step 3: Build and publish**

Run:
```bash
cd packages/knowledge-graph && npm run build && npm publish
```

Expected: `@feelingmindful/knowledge-graph@0.2.0` published to npm.

- [ ] **Step 4: Test via npx (simulate marketplace user)**

Run:
```bash
KG_VAULT_PATH=~/.premium/vault npx -y @feelingmindful/knowledge-graph@0.2.0 2>&1 | head -5
```

Expected: Server starts. Press Ctrl+C.

---

### Task 10: Update plugin.json and CLAUDE.md

**Files:**
- Modify: `plugins/premium-core/.claude-plugin/plugin.json`
- Modify: `CLAUDE.md`

- [ ] **Step 1: Update knowledge-graph entry in plugin.json**

In `plugins/premium-core/.claude-plugin/plugin.json`, replace the `knowledge-graph` MCP server entry:

```json
"knowledge-graph": {
  "command": "npx",
  "args": [
    "-y",
    "@feelingmindful/knowledge-graph@latest"
  ],
  "env": {
    "KG_VAULT_PATH": "~/.premium/vault"
  }
}
```

This replaces the broken `tsx` + `${CLAUDE_PLUGIN_ROOT}/../../packages/` path.

- [ ] **Step 2: Add MCP Packages section to CLAUDE.md**

Add before the `## Validation` section in `CLAUDE.md`:

```markdown
## MCP Packages

Two MCP servers live in `packages/` and publish to the `@feelingmindful/` npm scope:

- `packages/thinking-graph` → `@feelingmindful/thinking-graph` — persistent reasoning graph
- `packages/knowledge-graph` → `@feelingmindful/knowledge-graph` — Obsidian vault knowledge graph

### Conventions

Both packages follow these conventions:

- **SQLite:** `better-sqlite3` with WAL mode, foreign keys, busy timeout (5000ms)
- **Migrations:** `migrations/*.sql`, applied in lexicographic order, idempotent (`IF NOT EXISTS`)
- **Path resolution:** All path env vars are expanded via `expandHome()` at startup (`~` → `homedir()`)
- **npm bin:** Entry point is the MCP server (`dist/index.js` or `dist/mcp/index.js`)
- **plugin.json:** Launched via `npx -y @feelingmindful/<name>@latest`
- **Local testing:** `npx tsx packages/<name>/src/index.ts` (or `src/mcp/index.ts`)
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/.claude-plugin/plugin.json CLAUDE.md
git commit -m "fix(premium-core): update knowledge-graph to npx, document MCP conventions"
```

---

### Task 11: Integration verification

**Files:**
- No files changed

- [ ] **Step 1: Clear npx cache to simulate fresh install**

Run:
```bash
npx clear-npx-cache 2>/dev/null; rm -rf ~/.npm/_npx/*thinking-graph* ~/.npm/_npx/*knowledge-graph*
```

- [ ] **Step 2: Test thinking-graph via npx**

Run:
```bash
THINKING_GRAPH_PROJECT_DB=.premium/thinking.db THINKING_GRAPH_VAULT_PATH=~/.premium/vault npx -y @feelingmindful/thinking-graph@1.13.0 2>&1 | head -10
```

Expected: `thinking-graph MCP server started` with correct DB and vault paths. Press Ctrl+C.

- [ ] **Step 3: Test knowledge-graph via npx**

Run:
```bash
KG_VAULT_PATH=~/.premium/vault npx -y @feelingmindful/knowledge-graph@0.2.0 2>&1 | head -5
```

Expected: Server starts without error. Press Ctrl+C.

- [ ] **Step 4: Reload plugins in Claude Code**

Run `/reload-plugins` in Claude Code.

Expected: Both `thinking-graph` and `knowledge-graph` MCP servers connect without error.

- [ ] **Step 5: Smoke test thinking-graph tools**

In Claude Code, invoke the reasoning skill or directly call a thinking-graph tool:
- `think({ thought: "Test thought", type: "thought", thoughtNumber: 1, totalThoughts: 1, nextThoughtNeeded: false })`

Expected: Returns a node with an ID.

- [ ] **Step 6: Smoke test knowledge-graph tools**

In Claude Code, call:
- `kg_search({ query: "test", fulltext: true, limit: 5 })`

Expected: Returns search results (or empty array if vault not yet indexed).

- [ ] **Step 7: Bump premium-core version and commit**

In `plugins/premium-core/.claude-plugin/plugin.json`, bump the version:

```json
"version": "2.10.0",
```

```bash
git add plugins/premium-core/.claude-plugin/plugin.json
git commit -m "chore(premium-core): bump to v2.10.0 for MCP server fixes"
```
