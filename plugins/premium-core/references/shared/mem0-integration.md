# Mem0 Cloud Memory Integration

Cloud memory layer for cross-session persistence. Complements thinking-graph (session-local SQLite) and knowledge-graph (durable vault) with automatic context injection and cloud-backed recall.

## Signal Flow

```
┌─────────────────────────────────────────┐
│  mem0 API (cloud)                       │
│  - Automatic session-state capture      │
│  - Project file import (CLAUDE.md etc)  │
│  - search_memories() — semantic recall  │
│  - add_memory() — persist decisions     │
├─────────────────────────────────────────┤
│  thinking-graph (local SQLite)          │
│  - recall() — session reasoning         │
│  - think() / learn() — reasoning nodes  │
├─────────────────────────────────────────┤
│  knowledge-graph (Obsidian vault)       │
│  - kg_search() — durable knowledge      │
│  - kg_index() — vault sync              │
└─────────────────────────────────────────┘
```

## Three-Layer Recall Architecture

| Layer | Storage | Scope | Best for |
|-------|---------|-------|----------|
| `recall()` | SQLite local | Session | Current reasoning chain |
| `kg_search()` | Obsidian vault | Cross-project | Decisions, patterns, research |
| `search_memories()` | mem0 API | Cloud | Session history, auto-captures, context |

## Use in Reasoning

### In Step 1 (Recall)

Search mem0 alongside the other two layers:

```
search_memories({
  query: "<topic or problem domain>",
  filters: {
    AND: [
      { user_id: "<mem0 user_id>" },
      { app_id: "<mem0 app_id>" }
    ]
  },
  top_k: 5
})
```

Run this in parallel with `recall()` and `kg_search()`. Merge results:
- mem0 → session context, recent decisions, auto-captured patterns
- recall → thinking-graph reasoning chain
- kg_search → durable vault knowledge

### After Decide (Step 6)

Persist decisions and learnings to mem0:

```
add_memory({
  content: "<one-sentence summary of decision or learning>",
  user_id: "<mem0 user_id>",
  app_id: "<mem0 app_id>"
})
```

This complements `learn()` (which writes to the vault). mem0 captures the decision for cloud recall; `learn()` persists it for vault search.

## Identity

mem0 identity is auto-detected from session context:
- `user_id`: from mem0 session config
- `app_id`: from mem0 session config (project-scoped)

These are printed at session start. Always include both in `search_memories` filters and `add_memory` calls. See Step 2 of the reasoning flow for how they get passed.

## Availability Check

mem0 is available when the `mem0` plugin is installed and the API key is configured. Check:
- `search_memories` tool exists in the MCP tool list
- `MEM0_API_KEY` env var is set

If unavailable: skip mem0 recall, proceed with local sources only. mem0 is a value-add, not a hard dependency.
