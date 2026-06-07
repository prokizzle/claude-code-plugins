# Auggie Integration

Codebase intelligence layer for architectural questions, logic investigation, and debugging. Auggie maintains a real-time index of the entire codebase, enabling semantic queries that would require complex multi-file investigation with other tools.

## Signal Sources (prefer MCP, fallback to CLI)

### Auggie MCP (preferred)

When the `auggie` MCP server is connected, use `codebase-retrieval` for natural language queries:

```
codebase-retrieval({
  information_request: "<natural language query>",
  directory_path: "<project root>"
})
```

Best for:
- "Where is the function that handles user authentication?"
- "How do schema changes in the data layer propagate to the API endpoints?"
- "What tests cover the payment flow?"
- "What architecture pattern does this project use for state management?"
- "Which files would be affected by changing the User model?"

Not for (use grep/glob instead):
- Finding all references to a known identifier
- Searching within specific files
- Finding exact class definitions

### Auggie CLI (fallback)

When MCP is unavailable but `auggie` CLI is on PATH:

```bash
# One-shot query (for scripts/automation)
auggie --print "What architecture pattern does this project use?"

# Quiet mode (pipe-friendly, no intermediate output)
auggie --print --quiet "Map the dependency chain from UserRepository to the API layer"

# Pipe context in
git diff | auggie --print --quiet "What anti-AI antipatterns are in these changes?"
```

### Availability Check

```
# MCP: check if codebase-retrieval tool is available in the current session
# CLI fallback:
command -v auggie >/dev/null 2>&1
```

If neither is available, log: "Auggie not available — skipping codebase intelligence queries. Install: npm install -g @augmentcode/auggie"

## Use in Reasoning

Auggie is now used in **all reasoning modes** via the universal Step 2 (Search Codebase). See `references/shared/codebase-search.md` for the integration pattern.

The sub-command-specific queries below are additional deep-dive queries beyond the baseline codebase search.

### In `makeover` (Step 3: Detect)

Auggie provides deep architectural context that improves detection accuracy:

```
codebase-retrieval({
  information_request: "What architecture patterns does this project use? DI framework, state management, data layer, navigation pattern.",
  directory_path: "<root>"
})
```

This establishes the project's conventions so Category 3 (Architecture) detection can flag deviations. Without Auggie, native detection relies on grep patterns which miss semantic relationships.

Additional makeover queries:

```
# Detect cargo-cult patterns
codebase-retrieval({
  information_request: "Are there any factory classes, singletons, or builder patterns? For each, what do they construct and is there more than one product type?",
  directory_path: "<root>"
})

# Detect redundant layers
codebase-retrieval({
  information_request: "Trace a typical API request from the view layer to the data source. How many layers does it pass through? Are any layers just forwarding calls without adding logic?",
  directory_path: "<root>"
})

# Detect testing antipatterns
codebase-retrieval({
  information_request: "What testing patterns does this project use? Are tests coupled to implementation details or testing behavior? Are there test files with many tests but few assertions?",
  directory_path: "<root>"
})
```

### In `diagnose` (debugging)

Auggie is the first tool to reach for when investigating bugs:

```
# Understand the affected area
codebase-retrieval({
  information_request: "How does [feature] work? What are the key files, data flow, and dependencies?",
  directory_path: "<root>"
})

# Trace impact
codebase-retrieval({
  information_request: "What would be affected if [component] fails or returns unexpected data?",
  directory_path: "<root>"
})
```

### In `decide` (architecture decisions)

Auggie provides the codebase context needed for informed decisions:

```
# Understand current state before proposing changes
codebase-retrieval({
  information_request: "How is [area] currently implemented? What patterns, libraries, and conventions does it use?",
  directory_path: "<root>"
})

# Impact analysis for proposed changes
codebase-retrieval({
  information_request: "If we change [component] to [new approach], what other files and tests would need to change?",
  directory_path: "<root>"
})
```

## Signal Merging with Other Sources

Auggie findings are semantic and relationship-based (not line-level). Merge strategy:

1. Use Auggie results to **contextualize** native grep-based findings — e.g., native detection finds a singleton, Auggie confirms whether it's cargo-cult or intentional
2. Use Auggie to **discover** antipatterns that grep can't find — e.g., redundant layers, unused abstractions in the dependency chain, architectural drift
3. When Auggie and native detection agree, escalate confidence. When they disagree, investigate further before auto-fixing
4. Tag Auggie findings with `source: "auggie"`
