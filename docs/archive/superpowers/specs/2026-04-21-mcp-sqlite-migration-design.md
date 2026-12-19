# MCP SQLite Migration Design

Fix thinking-graph and knowledge-graph MCP server startup failures by standardizing on `better-sqlite3`, publishing knowledge-graph to npm, and aligning SQLite conventions.

## Context

Both MCP servers in `packages/` are broken:

- **thinking-graph** crashes on startup with `Error: no such module: fts5`. The published v1.12.0 uses `sql.js` (WASM-compiled SQLite), but existing project databases (`.premium/thinking.db`) contain FTS5 virtual tables and triggers from an earlier `better-sqlite3` era. `sql.js` cannot read FTS5 tables.
- **knowledge-graph** fails with `Vault path not configured`. Two causes: (1) the `${CLAUDE_PLUGIN_ROOT}/../../packages/` path in plugin.json resolves into the plugin cache, where `packages/` does not exist; (2) `~` in env vars is not shell-expanded by the MCP launcher.

## Decisions

1. **Standardize on `better-sqlite3`** — both packages use the same native SQLite binding. Eliminates the FTS5/WAL incompatibility and aligns expertise.
2. **Keep FTS5, make it official** — the FTS5 virtual table and sync triggers are added to thinking-graph's migration file. Existing databases that already have FTS5 continue working. Databases without FTS5 get it on next startup via backfill.
3. **Publish knowledge-graph to npm** — as `@feelingmindful/knowledge-graph`, matching thinking-graph's `npx -y` pattern. Eliminates the broken relative path.
4. **Two independent fixes with aligned conventions** — no shared package, but both follow the same SQLite connection setup, migration convention, and path resolution.

## Workstream 1: thinking-graph `sql.js` → `better-sqlite3`

### package.json

- Remove: `sql.js: ^1.12.0`
- Add: `better-sqlite3: ^12.8.0`
- Add devDep: `@types/better-sqlite3: ^7.6.13`
- Bump version to `1.13.0`

### src/storage/sqlite.ts

Rewrite to use `better-sqlite3` synchronous API:

- Remove async WASM initialization (`initSqlJs`, `getSqlJs` cache)
- Constructor opens DB directly: `new Database(dbPath)`
- Enable WAL: `PRAGMA journal_mode = WAL` (replaces forced DELETE mode)
- Enable busy timeout: `PRAGMA busy_timeout = 5000`
- Enable foreign keys: `PRAGMA foreign_keys = ON`
- Remove all `persist()` calls — `better-sqlite3` writes automatically
- `runSql` → `db.prepare(sql).run(...params)`
- `getSingle` → `db.prepare(sql).get(...params)`
- `getAll` → `db.prepare(sql).all(...params)`
- `initialize()` remains async for `StorageAdapter` interface compat, resolves immediately

### migrations/001-initial.sql

Append FTS5 virtual table and sync triggers:

```sql
-- Full-text search index on node content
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

### FTS5 backfill

After running migrations in `initialize()`, detect if `nodes_fts` is empty but `nodes` has rows:

```sql
SELECT COUNT(*) FROM nodes_fts;  -- if 0
SELECT COUNT(*) FROM nodes;       -- and > 0
INSERT INTO nodes_fts(rowid, content) SELECT rowid, content FROM nodes;
```

This handles databases that had no FTS5 before (e.g., the global `~/.premium/thinking.db`).

### searchContent()

Upgrade from LIKE to FTS5 MATCH:

```typescript
async searchContent(text: string, limit = 20): Promise<Node[]> {
  try {
    // FTS5 MATCH for indexed search
    const rows = this.db.prepare(`
      SELECT n.* FROM nodes n
      WHERE n.rowid IN (SELECT rowid FROM nodes_fts WHERE nodes_fts MATCH ?)
      ORDER BY n.created_at DESC
      LIMIT ?
    `).all(text, limit);
    return rows.map(r => this.rowToNode(r));
  } catch {
    // Fallback for queries that aren't valid FTS5 syntax
    const rows = this.db.prepare(`
      SELECT * FROM nodes WHERE content LIKE ? ORDER BY created_at DESC LIMIT ?
    `).all(`%${text}%`, limit);
    return rows.map(r => this.rowToNode(r));
  }
}
```

### src/index.ts

Add `expandHome()` for all path env vars:

```typescript
import { homedir } from 'os';
import { join } from 'path';

function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
}
```

Apply to `THINKING_GRAPH_PROJECT_DB`, `THINKING_GRAPH_GLOBAL_DB`, and `THINKING_GRAPH_VAULT_PATH`.

### Publish

Build, test, publish `@feelingmindful/thinking-graph@1.13.0` to npm.

## Workstream 2: knowledge-graph npm publishing

### package.json

- Rename: `name` → `@feelingmindful/knowledge-graph`
- Add `publishConfig: { access: "public", registry: "https://registry.npmjs.org" }`
- Add `bin: { "knowledge-graph": "dist/mcp/index.js" }`
- Add `files: ["dist"]`
- Bump version to `0.2.0`

### src/mcp/index.ts

- Add shebang: `#!/usr/bin/env node`

### src/lib/config.ts

Add `expandHome()` to resolve `~` in `KG_VAULT_PATH` and `KG_DATA_DIR`:

```typescript
import { homedir } from 'os';
import { join } from 'path';

function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
}

export function resolveConfig(overrides: ConfigOverrides): KGConfig {
  const vaultPath = overrides.vaultPath
    ?? process.env.KG_VAULT_PATH;

  if (!vaultPath) {
    throw new Error('Vault path not configured. Set KG_VAULT_PATH or pass --vault-path.');
  }

  // ... existing logic, but wrap paths in expandHome()
  return {
    vaultPath: expandHome(vaultPath),
    dataDir: expandHome(dataDir),
    dbPath: join(expandHome(dataDir), 'kg.db'),
  };
}
```

### Verify SQLite conventions

Check that `src/lib/store.ts` applies:
- `PRAGMA journal_mode = WAL`
- `PRAGMA foreign_keys = ON`
- `PRAGMA busy_timeout = 5000`

Add any that are missing.

### Publish

Build, test, publish `@feelingmindful/knowledge-graph@0.2.0` to npm.

## Workstream 3: plugin.json + CLAUDE.md

### plugin.json (premium-core)

Update the knowledge-graph entry:

```json
"knowledge-graph": {
  "command": "npx",
  "args": ["-y", "@feelingmindful/knowledge-graph@latest"],
  "env": {
    "KG_VAULT_PATH": "~/.premium/vault"
  }
}
```

No changes needed for thinking-graph entry — it already uses `npx -y @feelingmindful/thinking-graph@latest`. The `@latest` tag will pick up v1.13.0 after publish.

### CLAUDE.md

Add a `## MCP Packages` section:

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

## Testing

### thinking-graph

1. Delete `.premium/thinking.db` and start fresh — verify FTS5 tables created
2. Copy existing `.premium/thinking.db` (with FTS5) — verify it opens without error
3. Copy `~/.premium/thinking.db` (without FTS5) — verify backfill populates `nodes_fts`
4. Call `searchContent()` — verify FTS5 MATCH works and LIKE fallback handles special characters
5. Run full tool suite: `think`, `recall`, `learn`, `relate`, `export`

### knowledge-graph

1. Set `KG_VAULT_PATH=~/.premium/vault` — verify tilde expansion works
2. Run via `npx -y @feelingmindful/knowledge-graph@latest` — verify npm bin works
3. Call `kg_index`, `kg_search`, `kg_node` — verify core tools work
4. Verify from a fresh `npx` cache (simulate marketplace user)

### Integration

1. Reload plugins in Claude Code — both MCPs start without error
2. Invoke `/premium-core:reasoning` — thinking-graph tools respond
3. Invoke `kg_search` — knowledge-graph tools respond

## Out of Scope

- Shared SQLite utility package — premature; revisit if a third MCP package appears
- Vector search in thinking-graph — knowledge-graph handles semantic search
- Schema versioning system — current idempotent migrations are sufficient at this scale
