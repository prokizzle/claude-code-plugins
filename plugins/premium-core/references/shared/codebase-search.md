# Codebase Search Integration

Semantic search over the current project, used to ground reasoning in what the codebase actually
does before framing any problem. This file describes a **capability**, not a vendor. Use whatever
the harness already exposes; never require an install to proceed.

## Rule: prefer what is already in the harness

Check the tools available in this session and take the first match. An in-harness MCP tool costs
nothing extra to call. A provider needing a binary on `PATH` or a separate daemon is a fallback, not
a default.

MCP tool names are namespaced by how the server was installed — the same server can appear as
`mcp__lumen__semantic_search` or `mcp__plugin_lumen_lumen__semantic_search`. **Match on the suffix**
(`semantic_search`, `codebase-retrieval`), not the full string.

| Order | Provider | Tool (match by suffix) | Notes |
|---|---|---|---|
| 1 | **Lumen** | `…__semantic_search` | In-harness MCP. Auto-indexes when the index is stale or empty. Often promoted by a session hook — if the harness is telling you to use it, that settles it. |
| 2 | **Socraticode** | its semantic-search tool | In-harness MCP where present. Same capability, same usage shape. |
| 3 | **Auggie** | `codebase-retrieval` | Needs the `auggie` binary on `PATH`. Only reach for it when no in-harness provider is connected. |
| 4 | none connected | — | Say so explicitly, then fall back to Grep/Glob over known literals. Do not silently skip grounding. |

Call **one** provider per question. They answer the same query; a second call is duplicated cost,
not corroboration.

## Usage

Lumen and Socraticode take a natural-language query:

```
semantic_search({
  query: "<natural language query>",
  cwd: "<project root>",
  limit: 8
})
```

Parameters worth knowing:
- `summary: true` returns path, symbol, kind and line range with no code body — the cheap way to
  answer "where does X live" without pulling source into context.
- `min_score: 0` (or `-1`) widens a search that returned nothing. Retry with a lower threshold
  before concluding a pattern is absent — an empty result is often a threshold artifact.
- Raise `limit` for broader coverage when mapping an unfamiliar area.

Auggie, only when it is the sole provider available:

```
codebase-retrieval({
  information_request: "<natural language query about the codebase>",
  directory_path: "<project root>"
})
```

## What semantic search is for, and what it is not

Use it for: how a feature works, where a concept is implemented, what calls what, which files a
change would touch, and — most importantly for reasoning — **what convention the project already
follows**.

Do not use it for an identifier, import path, or error string you already know verbatim. That is a
Grep. One question decides it: *do I already know the exact literal I am looking for?* Yes → Grep.
No → semantic search.

## Recording what you find

Findings become `code_fact` nodes so later steps can depend on them:

```
think({
  thought: "<observation about the codebase>",
  type: "code_fact",
  thoughtNumber: 2,
  totalThoughts: <estimate>,
  nextThoughtNeeded: true,
  relates: [
    { type: "located_in", targetId: "<problem frame nodeId>" }
  ]
})
```

Valid edge types are `depends_on`, `contradicts`, `supports`, `refines`, `supersedes`, `similar_to`,
`located_in`, `violates`, `addresses`, `detected_by`, `invoked_by`. Valid node types are `thought`,
`decision`, `insight`, `code_fact`, `assumption`, `detection`, `tech_debt`, `principle`, `pattern`,
`skill_result`, `research`. Anything outside those sets is rejected.

## When nothing is connected

State it rather than proceeding as though the codebase were understood:

> No semantic codebase search is connected. Grounding on Grep/Glob over known literals only;
> conclusions about project conventions are correspondingly weaker.

Then still make the effort: Grep the obvious identifiers, read the entry points, and check for a
`CLAUDE.md` / `AGENTS.md` recording conventions. Ungrounded reasoning is the failure this step
exists to prevent, and a degraded search beats no search.
