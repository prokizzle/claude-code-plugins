# Thinking Graph MCP Server Design

## Overview

Fork and replace `@modelcontextprotocol/server-sequential-thinking` with a persistent, graph-based intelligence layer for the entire plugin marketplace. The thinking graph is the **brain of the plugins** — it stores reasoning, decisions, code investigations, tech debt, design principles, and cross-project insights in a queryable graph with typed relationships.

**Why:** The current sequential-thinking server is 230 lines, stores thoughts in an in-memory array, has no persistence, no relationships between thoughts, no code knowledge caching, and no cross-session memory. Every conversation starts from zero. Skills re-investigate the same code paths. Decisions are forgotten. Patterns aren't recognized across projects.

**What changes:** A new MCP server (`thinking-graph`) bundled in `premium-core` that provides 5 tools (think, relate, recall, learn, export) backed by SQLite with full-text search and graph traversal. It understands all 32+ skills in the marketplace, 10 built-in design principles, and maintains both per-project and global knowledge graphs.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  Claude / Skills / Orchestrators                    │
│  (think, relate, recall, learn, export)             │
└──────────────────────┬──────────────────────────────┘
                       │ MCP tool calls
                       ▼
┌─────────────────────────────────────────────────────┐
│  MCP Server (index.ts) — ~80 lines                  │
│  Tool registration, Zod validation, thin shell      │
│  Also registers "sequentialthinking" for compat     │
├─────────────────────────────────────────────────────┤
│  Graph Engine (engine/) — ~470 lines                │
│  ThinkingGraph class — pure TypeScript, no MCP dep  │
│  Node/edge CRUD, traversal, search, dedup, analysis │
│  Portable: usable from Go engine (WASM/subprocess)  │
├─────────────────────────────────────────────────────┤
│  Storage Layer (storage/) — ~440 lines              │
│  StorageAdapter interface                           │
│  SQLiteAdapter: better-sqlite3, FTS5, recursive CTE │
│  InMemoryAdapter: for tests + backward compat mode  │
└──────────────────────┬──────────────────────────────┘
                       │
          ┌────────────┴────────────┐
          ▼                         ▼
   .premium/thinking.db      ~/.premium/thinking.db
   (per-project)             (global / cross-project)
```

### Three Layers

1. **MCP Server** — thin shell that registers tools and delegates to the graph engine. Also registers the legacy `sequentialthinking` tool name for backward compatibility.
2. **Graph Engine** — pure TypeScript `ThinkingGraph` class. No MCP dependency. Handles all graph operations: add/query nodes, add/traverse edges, deduplication, analysis, seeding. Reusable outside MCP (by the refactoring product's Go engine).
3. **Storage Adapter** — interface with two implementations. `SQLiteAdapter` (production, persistent) and `InMemoryAdapter` (tests, backward compat). SQLite uses FTS5 for full-text search and recursive CTEs for graph traversal.

## Data Model

### Node Types

| Type | What it stores | Example |
|------|---------------|---------|
| `thought` | A reasoning step | "We should use MVI because it separates concerns" |
| `decision` | A concluded choice with rationale | "Chose Stripe over Clerk Billing" |
| `insight` | Cross-project learning | "Meditation apps use soft gradients" |
| `code_fact` | Concrete code investigation finding | "AuthService.swift uses Keychain, lines 45-89" |
| `assumption` | Something taken as true, could be invalidated | "Assumes iOS 17+ deployment target" |
| `detection` | A detection scan result (✗/⚠/✓) | "architecture: ⚠ MVVM in 4 screens" |
| `tech_debt` | Specific tech debt item with metrics | "Cyclomatic complexity 34 in PaymentService" |
| `principle` | Design principle or quality rule | "Orthogonality: changes to A shouldn't require changes to B" |
| `pattern` | Architecture/design pattern | "MVI 4-file: Model/Intent/View/Container" |
| `skill_result` | Output from a skill invocation | "humanizer found 8 AI-isms in 14 strings" |
| `research` | Market/competitor research finding | "Headspace uses purple/orange, $12.99/mo" |

### Node Schema

```typescript
interface Node {
  id: string;                    // UUID
  type: NodeType;
  content: string;
  sessionId: string;
  projectId?: string;
  metadata: Record<string, any>; // file paths, line numbers, severity, tags
  createdAt: string;
  updatedAt: string;
  // Backward compat
  thoughtNumber?: number;
  totalThoughts?: number;
  branchId?: string;
  isRevision?: boolean;
  revisesThought?: number;
}
```

### Edge Types

| Edge Type | Meaning | Example |
|-----------|---------|---------|
| `depends_on` | A requires B | "MVI migration depends on Factory DI" |
| `contradicts` | A conflicts with B | "Use Stripe" vs "Use Clerk Billing" |
| `supports` | A provides evidence for B | "Research supports $9.99 pricing" |
| `refines` | A is more detailed than B | "StoreKit impl refines monetization decision" |
| `supersedes` | A replaces B | "New auth supersedes Keychain-only plan" |
| `similar_to` | Cross-project resemblance | "This design matches Project X" |
| `located_in` | Code fact at file/path | "AuthService located in Sources/Auth/" |
| `violates` | Code/pattern violates a principle | "God class violates single responsibility" |
| `addresses` | Fix/refactor addresses a debt item | "MVI migration addresses architecture debt" |
| `detected_by` | Which skill found this | "Hardcoded colors detected by audit" |
| `invoked_by` | Skill invocation chain | "growth invoked onboarding-cro" |

### Edge Schema

```typescript
interface Edge {
  id: string;
  sourceId: string;
  targetId: string;
  type: EdgeType;
  weight?: number;               // 0-1 confidence
  reasoning?: string;
  createdAt: string;
}
```

### Session Schema

```typescript
interface Session {
  id: string;
  projectId?: string;
  projectPath?: string;
  description?: string;
  startedAt: string;
  lastActiveAt: string;
}
```

### Built-in Principles (seeded on first run)

| Principle | Detection Signal |
|-----------|-----------------|
| Orthogonality | High fan-out, cross-module edits in same commit |
| DRY | Duplicate code blocks, duplicated constants |
| YAGNI | Unused exports, dead code, speculative abstractions |
| KISS | Cyclomatic complexity > 10, deep nesting |
| Separation of Concerns | God classes, mixed business/UI logic |
| Single Responsibility | Large files (>500 lines), multiple concerns |
| Dependency Inversion | Direct instantiation instead of DI |
| Open/Closed | Switch statements on types, no protocol/interface |
| Liskov Substitution | Protocol violations, unexpected behavior in subclasses |
| Interface Segregation | Fat protocols/interfaces |

### Skill Registry (seeded on first run)

Knows every skill in the marketplace — plugin name, skill name, verb, invocation path, areas, what it detects, what it produces, what it invokes, platform. Enables the graph to answer "which skill fixes this?" and "what did this skill produce last time?"

## Tools (API Surface)

### Tool 1: `think`

Records a reasoning step. Enhanced version of the original `sequentialthinking` — backward compatible but adds node typing, relationships, and session awareness.

**Input:** `thought` (string), `type` (optional, default 'thought'), `thoughtNumber`, `totalThoughts`, `nextThoughtNeeded`, `sessionId` (optional), `projectId` (optional), `relates[]` (optional inline relationships), `metadata` (optional). Plus all original fields for backward compat (isRevision, revisesThought, branchFromThought, branchId, needsMoreThoughts).

**Output:** `nodeId`, `thoughtNumber`, `totalThoughts`, `nextThoughtNeeded`, `branches`, `thoughtHistoryLength`, `relatedNodes`.

**Backward compat:** Called with only original fields → behaves identically to upstream.

### Tool 2: `relate`

Creates a typed, directional relationship between two nodes.

**Input:** `sourceId` (node ID or `?content search`), `targetId` (node ID, content search, or principle name), `type` (EdgeType), `weight` (optional), `reasoning` (optional), `bidirectional` (optional).

**Output:** `edgeId`, `sourceId`, `targetId`, `type`, `created` (false if duplicate).

**Content search shorthand:** Prefix ID with `?` to find by content match instead of UUID.

### Tool 3: `recall`

Queries the graph. The most powerful tool — full-text search, type filtering, graph traversal, cross-project search, time filtering, pagination.

**Input:** `query` (text search), `type` (filter), `sessionId`, `projectId`, `crossProject` (bool), `relatedTo` (node ID), `edgeType` (filter), `direction`, `depth`, `since` (timestamp), `metadata` (match), `limit`, `offset`.

**Output:** Array of nodes with their connected edges (1-depth preview), `totalCount`, `hasMore`.

**Key use cases:**
- `refactor` → "Have we already investigated AuthService?" (`recall` by query + type)
- `create` → "What did research say about colors?" (`recall` by type + query)
- `audit` → "What tech debt have we found?" (`recall` by type + project)
- `full` → "What was the last detection scan?" (`recall` by type + session)
- `growth` → "What pricing decisions across all projects?" (`recall` cross-project)
- `refactor` → "Which principles does this code violate?" (`recall` by relation)

### Tool 4: `learn`

Stores durable knowledge — code facts, tech debt, insights, principles, patterns. Unlike `think` (ephemeral reasoning), `learn` is for things that should persist across sessions.

**Input:** `content`, `type`, `projectId`, `filePath` (for code_facts), `lineRange`, `severity` (for tech_debt), `effort`, `impact`, `relates[]`, `violatedBy[]`, `metadata`.

**Output:** `nodeId`, `type`, `relatedCount`, `duplicateOf` (if >90% similar node exists, returns existing ID instead).

**Deduplication:** Checks for existing nodes with similar content before creating. Prevents graph bloat from repeated investigations.

### Tool 5: `export`

Dumps graph to JSON or human-readable summary.

**Input:** `format` ('json' | 'summary'), `sessionId`, `projectId`, `type`, `includeEdges`, `outputPath`.

**Output (json):** Full graph dump with sessions, nodes, edges.
**Output (summary):** Markdown report with stats — nodes by type, edges by type, tech debt count, principle violations, open decisions.

### Backward Compatibility: `sequentialthinking`

The legacy tool name is registered and maps through a compat shim to `think`. Existing skills that call `sequentialthinking` keep working without changes.

## Storage Layer

### Two Databases

| Database | Path | Scope | Node Types Stored |
|----------|------|-------|-------------------|
| Project DB | `.premium/thinking.db` | Per-project | thought, decision, code_fact, assumption, detection, tech_debt, skill_result, research |
| Global DB | `~/.premium/thinking.db` | Cross-project | insight, principle, pattern (+ skill_registry) |

### SQLite Schema

3 main tables: `sessions`, `nodes` (with FTS5 virtual table for full-text search), `edges` (with unique constraint on source+target+type), plus `skill_registry`.

Key indexes: nodes by type, session, project, created_at, branch. Edges by source, target, type.

### Graph Traversal

Recursive CTEs for dependency chains, principle violation queries, contradiction detection, and full-text search with relevance ranking.

### Deduplication

Before `learn` creates a new node, it queries for existing nodes with >90% content similarity (same type, same project). Returns existing node ID if found.

### Seeding

On first run, seeds:
1. 10 built-in design principles (orthogonality, DRY, YAGNI, KISS, SoC, SRP, DIP, OCP, LSP, ISP)
2. 32+ skill registry entries (all marketplace skills with their areas, produces, invokes, platform)

## Integration with Plugin Architecture

### Where it lives

```
plugins/premium-core/
├── mcp-servers/
│   └── thinking-graph/
│       ├── package.json
│       ├── tsconfig.json
│       ├── src/
│       │   ├── index.ts          # MCP server shell
│       │   ├── tools/            # 5 tool handlers
│       │   ├── engine/           # ThinkingGraph class
│       │   ├── storage/          # Adapter interface + impls
│       │   └── compat/           # Backward compat shim
│       ├── seeds/                # principles.json, skill-registry.json
│       ├── __tests__/
│       └── migrations/
│           └── 001-initial.sql
```

### plugin.json update

```json
{
  "mcpServers": {
    "thinking-graph": {
      "command": "node",
      "args": ["${CLAUDE_PLUGIN_ROOT}/mcp-servers/thinking-graph/dist/index.js"],
      "env": {
        "THINKING_GRAPH_PROJECT_DB": ".premium/thinking.db",
        "THINKING_GRAPH_GLOBAL_DB": "~/.premium/thinking.db"
      }
    }
  }
}
```

Replaces the old `sequential-thinking` npx entry. Starts instantly (no npm download), persists data, provides all 5 tools + backward-compat `sequentialthinking`.

### How orchestrators use it

| Phase | Tools Used | What Happens |
|-------|-----------|--------------|
| `full` (research) | recall, think, learn | Check prior research → reason about market → store findings |
| `full` (detection) | learn, relate | Store detections → relate violations to principles |
| `init` | recall, learn | Check if infra was set up before → record what was scaffolded |
| `refactor` | recall, think, learn, relate | Recall prior investigations → reason about migration → store debt → link fixes to debt → link violations to principles |
| `create` | recall, think, learn | Recall research for design → reason about choices → store decisions |
| `audit` | recall, learn, export | Recall known issues → store new findings → generate summary report |
| `growth` | recall, learn | Recall competitor data → store CRO decisions |

### External skill integration

The skill registry and principle system provide natural integration points for external tech debt skills (LobeHub/haniakrim21 `code-refactoring-tech-debt`, 0xdarkmatter `techdebt`, MCPMarket `codebase-quality-analyzer`). These skills can `learn` their findings into the graph and `relate` them to principles.

## Dependencies

```json
{
  "dependencies": {
    "@anthropic-ai/mcp": "^0.6.0",
    "better-sqlite3": "^11.0.0",
    "zod": "^3.23.0",
    "uuid": "^10.0.0"
  }
}
```

4 production dependencies.

## Estimated Size

~1,280 lines of production TypeScript (5.5x the original 230 lines, 50x the capability).

| Component | Lines |
|-----------|-------|
| MCP server shell | ~80 |
| Tool handlers (5) | ~250 |
| Graph engine | ~300 |
| Dedup + seed + types | ~170 |
| Storage adapter interface | ~40 |
| SQLite adapter | ~250 |
| InMemory adapter | ~150 |
| Backward compat shim | ~40 |
| **Total** | **~1,280** |
