# Codebase Search Integration

Project-level semantic search for the current working directory. Used by the reasoning skill to understand the codebase before framing any problem -- not just during decide/diagnose.

## Signal Sources (prefer Auggie, fallback to Lumen)

### Auggie MCP (primary)

When the `auggie` MCP server is connected, use `codebase-retrieval` for natural language queries:

```
codebase-retrieval({
  information_request: "<natural language query about the codebase>",
  directory_path: "<project root>"
})
```

Best for:
- "How does [feature] work in this codebase?"
- "Where is [concept] implemented?"
- "What architecture pattern does this project use?"
- "What files would be affected by changing [component]?"

Not for (use grep/glob instead):
- Finding all references to a known identifier
- Exact file path lookups

### Lumen MCP (fallback)

When Auggie is unavailable but Lumen is connected, use `semantic_search`:

```
semantic_search({
  query: "<natural language query>",
  cwd: "<project root>",
  limit: 5
})
```

### Availability Check

```
# Auggie: check if codebase-retrieval tool is available
# Lumen fallback: check if semantic_search tool is available
# If neither is available, log: "No codebase search available -- skipping project-level context. Install Auggie or Lumen for semantic codebase search."
```

## Use in Reasoning

### In ALL reasoning modes (NEW)

Before framing any problem, search the codebase for relevant context. This was previously only done in `decide` and `diagnose` -- it is now universal.

```
# Understand the area relevant to the problem
codebase-retrieval({
  information_request: "What files, patterns, and conventions are relevant to [the problem domain]?",
  directory_path: "<root>"
})
```

Record findings as `code_fact` nodes:

```
think({
  thought: "[observation about the codebase]",
  type: "code_fact",
  thoughtNumber: 2,
  totalThoughts: <estimate>,
  nextThoughtNeeded: true,
  relates: [
    { type: "located_in", targetId: "<problem frame nodeId>" }
  ]
})
```

### In `makeover` (Step 3: Detect)

Unchanged -- Auggie already integrated for detection context.

### In `diagnose` (debugging)

Unchanged -- Auggie already the first tool for understanding affected areas.

### In `decide` (architecture decisions)

Unchanged -- Auggie already used for current-state analysis and impact assessment.

## Signal Merging

1. Use Auggie results to **contextualize** the problem
2. Use Lumen results as **supplementary** for specific file/code lookups
3. When both agree, escalate confidence. When they disagree, investigate further
4. Tag findings with `source: "auggie"` or `source: "lumen"`
