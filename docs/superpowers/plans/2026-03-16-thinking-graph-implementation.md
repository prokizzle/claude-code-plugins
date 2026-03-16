# Thinking Graph MCP Server Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a persistent, graph-based MCP server that replaces `sequential-thinking` in `premium-core`, providing 5 tools (think, relate, recall, learn, export) backed by SQLite with full-text search, 11 node types, 11 edge types, built-in design principles, and a skill registry.

**Architecture:** Three-layer TypeScript app — MCP server (thin shell) → Graph Engine (pure TS, reusable) → Storage Adapter (SQLite production, InMemory tests). Bottom-up build: types first, storage second, engine third, tools fourth, MCP shell last.

**Tech Stack:** TypeScript 5.5+, better-sqlite3, Zod, uuid, vitest, @anthropic-ai/mcp SDK.

**Design doc:** `docs/plans/2026-03-16-thinking-graph-design.md`

---

## File Structure

```
plugins/premium-core/mcp-servers/thinking-graph/
├── package.json                          # npm package, 4 deps
├── tsconfig.json                         # TypeScript config
├── vitest.config.ts                      # Test config
├── src/
│   ├── index.ts                          # MCP server shell (~80 lines)
│   ├── tools/
│   │   ├── think.ts                      # think tool: Zod schema + handler
│   │   ├── relate.ts                     # relate tool: Zod schema + handler
│   │   ├── recall.ts                     # recall tool: Zod schema + handler
│   │   ├── learn.ts                      # learn tool: Zod schema + handler
│   │   └── export.ts                     # export tool: Zod schema + handler
│   ├── engine/
│   │   ├── types.ts                      # All interfaces: Node, Edge, Session, etc.
│   │   ├── graph.ts                      # ThinkingGraph class: core operations
│   │   ├── dedup.ts                      # Tokenize + fuzzy content similarity
│   │   └── seed.ts                       # Load principles + skill registry from JSON
│   ├── storage/
│   │   ├── adapter.ts                    # StorageAdapter interface
│   │   ├── sqlite.ts                     # SQLiteAdapter: better-sqlite3 impl
│   │   └── memory.ts                     # InMemoryAdapter: Map-based impl
│   └── compat/
│       └── sequential.ts                 # Maps old sequentialthinking API → think
├── seeds/
│   ├── principles.json                   # 10 built-in design principles
│   └── skill-registry.json              # 32+ marketplace skill entries
├── migrations/
│   └── 001-initial.sql                   # Full schema: sessions, nodes, nodes_fts, edges, skill_registry
└── __tests__/
    ├── types.test.ts                     # Type guard tests
    ├── storage-memory.test.ts            # InMemoryAdapter tests
    ├── storage-sqlite.test.ts            # SQLiteAdapter tests (file-based)
    ├── dedup.test.ts                     # Deduplication tests
    ├── graph.test.ts                     # ThinkingGraph integration tests
    ├── tools.test.ts                     # Tool handler unit tests
    ├── compat.test.ts                    # Backward compatibility tests
    └── fixtures/
        └── sample-graph.json             # Test fixture data
```

---

## Chunk 1: Project Scaffold + Types + Seed Data

### Task 1: Initialize npm package

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/package.json`
- Create: `plugins/premium-core/mcp-servers/thinking-graph/tsconfig.json`
- Create: `plugins/premium-core/mcp-servers/thinking-graph/vitest.config.ts`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "@feeling-mindful/thinking-graph",
  "version": "1.0.0",
  "description": "Persistent graph-based MCP thinking server for the feeling-mindful plugin marketplace",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch",
    "test": "vitest run",
    "test:watch": "vitest",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.12.0",
    "better-sqlite3": "^11.0.0",
    "zod": "^3.23.0",
    "uuid": "^10.0.0"
  },
  "devDependencies": {
    "vitest": "^3.0.0",
    "typescript": "^5.5.0",
    "@types/better-sqlite3": "^7.6.0",
    "@types/uuid": "^10.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "declaration": true,
    "resolveJsonModule": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "__tests__"]
}
```

- [ ] **Step 3: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['__tests__/**/*.test.ts'],
    globals: true,
  },
});
```

- [ ] **Step 4: Install dependencies**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npm install`
Expected: node_modules created, no errors.

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/package.json plugins/premium-core/mcp-servers/thinking-graph/tsconfig.json plugins/premium-core/mcp-servers/thinking-graph/vitest.config.ts plugins/premium-core/mcp-servers/thinking-graph/package-lock.json
git commit -m "feat(thinking-graph): initialize npm package with deps"
```

### Task 2: Define all TypeScript types

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/engine/types.ts`
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/types.test.ts`

- [ ] **Step 1: Write type guard tests**

```typescript
// __tests__/types.test.ts
import { describe, it, expect } from 'vitest';
import {
  NODE_TYPES, EDGE_TYPES, isNodeType, isEdgeType,
  type Node, type Edge, type Session, type SkillRegistryEntry,
  type NodeQuery, type ExportOpts, type GraphStats
} from '../src/engine/types';

describe('types', () => {
  it('validates node types', () => {
    expect(isNodeType('thought')).toBe(true);
    expect(isNodeType('decision')).toBe(true);
    expect(isNodeType('tech_debt')).toBe(true);
    expect(isNodeType('invalid')).toBe(false);
  });

  it('validates edge types', () => {
    expect(isEdgeType('depends_on')).toBe(true);
    expect(isEdgeType('violates')).toBe(true);
    expect(isEdgeType('invalid')).toBe(false);
  });

  it('has 11 node types', () => {
    expect(NODE_TYPES.length).toBe(11);
  });

  it('has 11 edge types', () => {
    expect(EDGE_TYPES.length).toBe(11);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run __tests__/types.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement types**

```typescript
// src/engine/types.ts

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

export interface Node {
  id: string;
  type: NodeType;
  content: string;
  sessionId: string;
  projectId?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  // Backward compat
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run __tests__/types.test.ts`
Expected: PASS — all 4 assertions green.

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/engine/types.ts plugins/premium-core/mcp-servers/thinking-graph/__tests__/types.test.ts
git commit -m "feat(thinking-graph): define all TypeScript types and type guards"
```

### Task 3: Create seed data files

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/seeds/principles.json`
- Create: `plugins/premium-core/mcp-servers/thinking-graph/seeds/skill-registry.json`
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/engine/seed.ts`

- [ ] **Step 1: Create principles.json**

JSON array of 10 principle objects, each with: `id` (e.g., `principle-orthogonality`), `type: "principle"`, `content` (description of the principle), `metadata` (category, detection signals).

Include all 10 from the design doc: Orthogonality, DRY, YAGNI, KISS, Separation of Concerns, Single Responsibility, Dependency Inversion, Open/Closed, Liskov Substitution, Interface Segregation.

- [ ] **Step 2: Create skill-registry.json**

JSON array of 32+ skill registry entries, each with: `id`, `pluginName`, `skillName`, `verb`, `invocation`, `areas`, `detects`, `produces`, `invokes`, `platform`.

Cover all skills from: premium-core (4), premium-ios (7+2 existing), premium-android (7), premium-nextjs (7), premium-astro (7). Plus key marketing-skills: product-marketing-context, onboarding-cro, signup-flow-cro, paywall-upgrade-cro, pricing-strategy, churn-prevention, referral-program, ab-test-setup, launch-strategy, humanizer.

- [ ] **Step 3: Create seed.ts**

```typescript
// src/engine/seed.ts
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { StorageAdapter } from '../storage/adapter';
import type { Node, SkillRegistryEntry } from './types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SEEDS_DIR = join(__dirname, '../../seeds');

export async function seedPrinciples(storage: StorageAdapter): Promise<number> {
  const principles: Omit<Node, 'sessionId' | 'createdAt' | 'updatedAt'>[] =
    JSON.parse(readFileSync(join(SEEDS_DIR, 'principles.json'), 'utf-8'));
  let count = 0;
  for (const p of principles) {
    const existing = await storage.getNode(p.id);
    if (!existing) {
      await storage.insertNode({
        ...p,
        sessionId: 'seed',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Node);
      count++;
    }
  }
  return count;
}

export async function seedSkillRegistry(storage: StorageAdapter): Promise<number> {
  const skills: SkillRegistryEntry[] =
    JSON.parse(readFileSync(join(SEEDS_DIR, 'skill-registry.json'), 'utf-8'));
  let count = 0;
  for (const s of skills) {
    const existing = await storage.querySkills({ id: s.id });
    if (existing.length === 0) {
      await storage.insertSkill(s);
      count++;
    }
  }
  return count;
}

export async function seedAll(storage: StorageAdapter): Promise<{ principles: number; skills: number }> {
  const principles = await seedPrinciples(storage);
  const skills = await seedSkillRegistry(storage);
  return { principles, skills };
}
```

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/seeds/ plugins/premium-core/mcp-servers/thinking-graph/src/engine/seed.ts
git commit -m "feat(thinking-graph): add seed data for principles and skill registry"
```

### Task 4: Create SQL migration

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/migrations/001-initial.sql`

- [ ] **Step 1: Write the full schema**

Include all tables from the design doc: `sessions`, `nodes`, `nodes_fts` (FTS5), FTS sync triggers, `edges` (with unique constraint), `skill_registry`. All indexes.

- [ ] **Step 2: Verify SQL syntax**

Run: `sqlite3 /tmp/test-thinking.db < plugins/premium-core/mcp-servers/thinking-graph/migrations/001-initial.sql && echo "OK" && rm /tmp/test-thinking.db`
Expected: OK, no errors.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/migrations/
git commit -m "feat(thinking-graph): add initial SQLite schema migration"
```

---

## Chunk 2: Storage Layer

### Task 5: Implement StorageAdapter interface

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/storage/adapter.ts`

- [ ] **Step 1: Write the interface**

Define `StorageAdapter` interface with all methods from the design doc: `initialize()`, `close()`, node CRUD (`insertNode`, `getNode`, `queryNodes`, `searchContent`), edge CRUD (`insertEdge`, `getEdgesFrom`, `getEdgesTo`, `traverseEdges`), session CRUD, skill registry CRUD, `exportAll()`, `getStats()`.

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/storage/adapter.ts
git commit -m "feat(thinking-graph): define StorageAdapter interface"
```

### Task 6: Implement InMemoryAdapter

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/storage/memory.ts`
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/storage-memory.test.ts`

- [ ] **Step 1: Write storage tests**

Test the full StorageAdapter contract using InMemoryAdapter:
- Insert and get a node
- Insert and get an edge
- Query nodes by type
- Query nodes by project
- Search content (substring match for in-memory)
- Insert and query sessions
- Insert and query skills
- Get stats
- Traverse edges (1-depth and 2-depth)
- Export all
- Unique edge constraint (no duplicate source+target+type)

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run __tests__/storage-memory.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement InMemoryAdapter**

Map-based implementation. `nodes: Map<string, Node>`, `edges: Map<string, Edge>`, `sessions: Map<string, Session>`, `skills: Map<string, SkillRegistryEntry>`. Content search via `Array.filter` with `includes`. Edge traversal via BFS with depth limit.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run __tests__/storage-memory.test.ts`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/storage/memory.ts plugins/premium-core/mcp-servers/thinking-graph/__tests__/storage-memory.test.ts
git commit -m "feat(thinking-graph): implement InMemoryAdapter with tests"
```

### Task 7: Implement SQLiteAdapter

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/storage/sqlite.ts`
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/storage-sqlite.test.ts`

- [ ] **Step 1: Write SQLite-specific tests**

Same contract tests as InMemoryAdapter, plus:
- FTS5 full-text search (ranking, partial match)
- Recursive CTE traversal (3-depth chain)
- Persistence: write, close, reopen, verify data still there
- Dual-database routing: principles go to global DB, thoughts go to project DB
- Migration runs on initialize

Use temp files (`/tmp/test-thinking-*.db`) cleaned up in afterEach.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run __tests__/storage-sqlite.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement SQLiteAdapter**

Uses `better-sqlite3`. Two Database instances (project + global). On `initialize()`: create directories if needed, run migration SQL, enable WAL mode. Route reads/writes based on node type (global types → global DB, everything else → project DB).

Key methods:
- `searchContent()`: uses `nodes_fts MATCH` with `rank` ordering
- `traverseEdges()`: uses recursive CTE with depth limit
- `queryNodes()`: builds SQL dynamically from NodeQuery fields
- `insertEdge()`: uses `INSERT OR IGNORE` for unique constraint

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run __tests__/storage-sqlite.test.ts`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/storage/sqlite.ts plugins/premium-core/mcp-servers/thinking-graph/__tests__/storage-sqlite.test.ts
git commit -m "feat(thinking-graph): implement SQLiteAdapter with FTS5 and recursive CTE"
```

---

## Chunk 3: Graph Engine

### Task 8: Implement deduplication

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/engine/dedup.ts`
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/dedup.test.ts`

- [ ] **Step 1: Write dedup tests**

```typescript
import { describe, it, expect } from 'vitest';
import { tokenize, similarity } from '../src/engine/dedup';

describe('dedup', () => {
  it('tokenizes content into lowercase words', () => {
    expect(tokenize('AuthService uses Keychain')).toEqual(['authservice', 'uses', 'keychain']);
  });

  it('returns 1.0 for identical content', () => {
    expect(similarity('hello world', 'hello world')).toBe(1.0);
  });

  it('returns 0.0 for completely different content', () => {
    expect(similarity('hello world', 'foo bar baz')).toBe(0.0);
  });

  it('returns ~0.67 for 2/3 overlap', () => {
    const sim = similarity('hello world foo', 'hello world bar');
    expect(sim).toBeCloseTo(0.67, 1);
  });

  it('handles empty strings', () => {
    expect(similarity('', '')).toBe(1.0);
    expect(similarity('hello', '')).toBe(0.0);
  });
});
```

- [ ] **Step 2: Run tests, verify fail**

- [ ] **Step 3: Implement dedup**

```typescript
// src/engine/dedup.ts
export function tokenize(content: string): string[] {
  return content.toLowerCase().split(/\W+/).filter(Boolean);
}

export function similarity(a: string, b: string): number {
  const tokensA = new Set(tokenize(a));
  const tokensB = new Set(tokenize(b));
  if (tokensA.size === 0 && tokensB.size === 0) return 1.0;
  if (tokensA.size === 0 || tokensB.size === 0) return 0.0;
  const intersection = [...tokensA].filter(t => tokensB.has(t)).length;
  const union = new Set([...tokensA, ...tokensB]).size;
  return intersection / union; // Jaccard similarity
}
```

- [ ] **Step 4: Run tests, verify pass**

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/engine/dedup.ts plugins/premium-core/mcp-servers/thinking-graph/__tests__/dedup.test.ts
git commit -m "feat(thinking-graph): add content deduplication with Jaccard similarity"
```

### Task 9: Implement ThinkingGraph class

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/engine/graph.ts`
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/graph.test.ts`

- [ ] **Step 1: Write graph integration tests**

Use InMemoryAdapter (fast). Test:
- `addNode()` creates a node and returns it with UUID
- `findNodes()` filters by type, project, session
- `searchNodes()` full-text search returns relevant results
- `findSimilar()` returns existing node if >0.9 similarity
- `findSimilar()` returns null if no match
- `addEdge()` creates relationship between two nodes
- `getEdges()` retrieves edges from/to a node
- `traverse()` follows edges to specified depth
- `findContradictions()` returns pairs connected by `contradicts` edges
- `findViolations()` returns nodes connected to principles via `violates`
- `createSession()` and `getCurrentSession()`
- `getSkillForDebt()` looks up which skill addresses a tech_debt node
- `seed()` loads principles and skill registry
- `exportGraph()` returns full graph data
- `exportSummary()` returns markdown stats

- [ ] **Step 2: Run tests, verify fail**

- [ ] **Step 3: Implement ThinkingGraph**

The class wraps StorageAdapter with higher-level operations:
- `addNode()`: generate UUID, set timestamps, insert via storage
- `findNodes()`: delegate to `storage.queryNodes()`
- `searchNodes()`: delegate to `storage.searchContent()`
- `findSimilar()`: get candidates by type+project, run `similarity()` check
- `addEdge()`: generate UUID, insert via storage
- `traverse()`: delegate to `storage.traverseEdges()`
- `findContradictions()`: query edges where type='contradicts'
- `findViolations()`: query edges where type='violates', join to principle nodes
- `getSkillForDebt()`: look up skill_registry entries whose `areas` match the debt's metadata
- `seed()`: call `seedAll()` from seed.ts
- `getProjectHealth()`: aggregate stats, top debt, violations, recent activity
- `exportGraph()`/`exportSummary()`: format output

- [ ] **Step 4: Run tests, verify pass**

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/engine/graph.ts plugins/premium-core/mcp-servers/thinking-graph/__tests__/graph.test.ts
git commit -m "feat(thinking-graph): implement ThinkingGraph engine with all operations"
```

---

## Chunk 4: Tool Handlers + Backward Compat

### Task 10: Implement think tool

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/tools/think.ts`

- [ ] **Step 1: Write the tool handler**

Define Zod schema matching the design doc input (all fields from original `sequentialthinking` + new fields: `type`, `sessionId`, `projectId`, `relates[]`, `metadata`). Handler creates node via `graph.addNode()`, then creates edges for any `relates[]` entries via `graph.addEdge()`. Returns response matching design doc output.

- [ ] **Step 2: Commit**

### Task 11: Implement relate tool

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/tools/relate.ts`

- [ ] **Step 1: Write the tool handler**

Zod schema: `sourceId`, `targetId`, `type`, `weight`, `reasoning`, `bidirectional`. Handler resolves content-search shorthand (`?` prefix → call `graph.searchNodes()` and use first result). Creates edge via `graph.addEdge()`. If `bidirectional`, creates reverse edge too.

- [ ] **Step 2: Commit**

### Task 12: Implement recall tool

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/tools/recall.ts`

- [ ] **Step 1: Write the tool handler**

Zod schema: all fields from design doc NodeQuery. Handler calls `graph.findNodes()` or `graph.searchNodes()` depending on whether `query` is provided. If `relatedTo` is set, uses `graph.traverse()`. Attaches 1-depth edge previews to each result node. Returns paginated result.

- [ ] **Step 2: Commit**

### Task 13: Implement learn tool

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/tools/learn.ts`

- [ ] **Step 1: Write the tool handler**

Zod schema: `content`, `type`, `projectId`, `filePath`, `lineRange`, `severity`, `effort`, `impact`, `relates[]`, `violatedBy[]`, `metadata`. Handler first checks `graph.findSimilar()` — if match found, return `duplicateOf`. Otherwise create node via `graph.addNode()`, then create edges for `relates[]` and `violatedBy[]`. Populate metadata from filePath/lineRange/severity/effort/impact.

- [ ] **Step 2: Commit**

### Task 14: Implement export tool

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/tools/export.ts`

- [ ] **Step 1: Write the tool handler**

Zod schema: `format`, `sessionId`, `projectId`, `type`, `includeEdges`, `outputPath`. For `json` format: call `graph.exportGraph()`. For `summary` format: call `graph.exportSummary()` which builds markdown stats. If `outputPath` is set, write to file.

- [ ] **Step 2: Commit**

### Task 15: Implement backward compat shim

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/compat/sequential.ts`
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/compat.test.ts`

- [ ] **Step 1: Write compat tests**

Test that calling with the original sequential-thinking input format (only `thought`, `thoughtNumber`, `totalThoughts`, `nextThoughtNeeded`, `isRevision`, `revisesThought`, `branchFromThought`, `branchId`, `needsMoreThoughts`) produces the same output format as the original server: `{ thoughtNumber, totalThoughts, nextThoughtNeeded, branches, thoughtHistoryLength }`.

- [ ] **Step 2: Run tests, verify fail**

- [ ] **Step 3: Implement shim**

```typescript
// src/compat/sequential.ts
import type { ThinkingGraph } from '../engine/graph';

export async function compatHandler(graph: ThinkingGraph, input: Record<string, unknown>) {
  const node = await graph.addNode({
    type: 'thought',
    content: input.thought as string,
    sessionId: (await graph.getCurrentSession()).id,
    metadata: {},
    thoughtNumber: input.thoughtNumber as number,
    totalThoughts: input.totalThoughts as number,
    branchId: input.branchId as string | undefined,
    isRevision: input.isRevision as boolean | undefined,
    revisesThought: input.revisesThought as number | undefined,
  });

  const session = await graph.getCurrentSession();
  const stats = await graph.storage.getStats();

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        thoughtNumber: node.thoughtNumber,
        totalThoughts: node.totalThoughts,
        nextThoughtNeeded: input.nextThoughtNeeded,
        branches: [], // populated from session branches if needed
        thoughtHistoryLength: stats.totalNodes,
      }),
    }],
  };
}
```

- [ ] **Step 4: Run tests, verify pass**

- [ ] **Step 5: Commit all tools**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/tools/ plugins/premium-core/mcp-servers/thinking-graph/src/compat/ plugins/premium-core/mcp-servers/thinking-graph/__tests__/compat.test.ts
git commit -m "feat(thinking-graph): implement all 5 tool handlers + backward compat shim"
```

### Task 16: Write tool handler unit tests

**Files:**
- Test: `plugins/premium-core/mcp-servers/thinking-graph/__tests__/tools.test.ts`

- [ ] **Step 1: Write comprehensive tool tests**

Test each tool handler with InMemoryAdapter-backed ThinkingGraph:
- `think`: creates node, returns nodeId, supports relates[], backward compat fields work
- `relate`: creates edge, content search shorthand works, bidirectional works, duplicate returns `created: false`
- `recall`: query by text, by type, by project, by relatedTo, pagination, cross-project
- `learn`: creates node, dedup returns existing nodeId, metadata populated from filePath/severity
- `export`: json format returns full graph, summary format returns markdown

- [ ] **Step 2: Run all tests**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npx vitest run`
Expected: All PASS.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/__tests__/tools.test.ts
git commit -m "test(thinking-graph): add comprehensive tool handler tests"
```

---

## Chunk 5: MCP Server Shell + Plugin Integration

### Task 17: Implement MCP server entry point

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/src/index.ts`

- [ ] **Step 1: Write the MCP server shell**

Register all 6 tools (5 new + `sequentialthinking` compat) via `McpServer`. Read env vars for DB paths. Create SQLiteAdapter or InMemoryAdapter based on `THINKING_GRAPH_MEMORY_ONLY`. Instantiate `ThinkingGraph`. Call `graph.seed()` on startup.

- [ ] **Step 2: Build**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npm run build`
Expected: `dist/` directory created, no TypeScript errors.

- [ ] **Step 3: Smoke test**

Run: `echo '{"jsonrpc":"2.0","method":"tools/list","id":1}' | THINKING_GRAPH_MEMORY_ONLY=true node plugins/premium-core/mcp-servers/thinking-graph/dist/index.js`
Expected: JSON response listing 6 tools (think, relate, recall, learn, export, sequentialthinking).

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/src/index.ts
git commit -m "feat(thinking-graph): implement MCP server entry point with all tools"
```

### Task 18: Update premium-core plugin.json

**Files:**
- Modify: `plugins/premium-core/.claude-plugin/plugin.json`

- [ ] **Step 1: Replace sequential-thinking with thinking-graph**

Change `mcpServers` from:
```json
"sequential-thinking": {
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"]
}
```

To:
```json
"thinking-graph": {
  "command": "node",
  "args": ["${CLAUDE_PLUGIN_ROOT}/mcp-servers/thinking-graph/dist/index.js"],
  "env": {
    "THINKING_GRAPH_PROJECT_DB": ".premium/thinking.db",
    "THINKING_GRAPH_GLOBAL_DB": "~/.premium/thinking.db"
  }
}
```

- [ ] **Step 2: Add setup.sh to premium-core**

Create `plugins/premium-core/setup.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/mcp-servers/thinking-graph"
npm install
npm run build
echo "thinking-graph MCP server built successfully"
```

Make executable: `chmod +x plugins/premium-core/setup.sh`

- [ ] **Step 3: Build and verify**

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npm install && npm run build`
Expected: Builds clean.

Run: `cd plugins/premium-core/mcp-servers/thinking-graph && npm test`
Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/.claude-plugin/plugin.json plugins/premium-core/setup.sh plugins/premium-core/mcp-servers/thinking-graph/dist/
git commit -m "feat(premium-core): replace sequential-thinking with thinking-graph MCP server"
```

### Task 19: Add .gitignore for thinking-graph

**Files:**
- Create: `plugins/premium-core/mcp-servers/thinking-graph/.gitignore`

- [ ] **Step 1: Write .gitignore**

```
node_modules/
dist/
*.db
```

Note: `dist/` is in .gitignore because it's built from source. The `setup.sh` handles `npm install && npm run build`.

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/mcp-servers/thinking-graph/.gitignore
git commit -m "chore(thinking-graph): add .gitignore for node_modules, dist, db files"
```

### Task 20: Final validation

- [ ] **Step 1: Run full test suite**

```bash
cd plugins/premium-core/mcp-servers/thinking-graph && npm test
```

Expected: All tests pass (types, storage-memory, storage-sqlite, dedup, graph, tools, compat).

- [ ] **Step 2: Verify build**

```bash
cd plugins/premium-core/mcp-servers/thinking-graph && npm run build
```

Expected: No TypeScript errors.

- [ ] **Step 3: Verify plugin.json is valid**

```bash
cat plugins/premium-core/.claude-plugin/plugin.json | jq .
```

Expected: Valid JSON with `thinking-graph` in mcpServers.

- [ ] **Step 4: Verify setup.sh works end-to-end**

```bash
bash plugins/premium-core/setup.sh
```

Expected: "thinking-graph MCP server built successfully"

- [ ] **Step 5: Run the server in memory-only mode to verify startup**

```bash
THINKING_GRAPH_MEMORY_ONLY=true timeout 5 node plugins/premium-core/mcp-servers/thinking-graph/dist/index.js 2>&1 || true
```

Expected: Server starts (may timeout after 5s waiting for stdin, that's fine).

- [ ] **Step 6: Final commit**

```bash
git add -A plugins/premium-core/mcp-servers/thinking-graph/
git commit -m "feat(thinking-graph): complete MCP server with tests and build pipeline"
```
