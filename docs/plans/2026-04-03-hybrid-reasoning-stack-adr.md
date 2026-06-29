# ADR: Hybrid reasoning stack for premium plugin orchestration

- **Date:** 2026-04-03
- **Status:** Proposed / repository-aligned

## Context

`premium-core` currently ships a hybrid reasoning stack:

- `thinking-graph` for structured reasoning and skill recommendation
- `knowledge-graph` for semantic retrieval over the shared vault
- `context7` for current external documentation

The repo direction is sound, but the boundaries were implicit and a few live artifacts had drifted:

- thinking-graph registry entries used stale command forms
- the reasoning skill described a tighter `learn()` ↔ knowledge-graph handoff than the current implementation provides
- premium-web API workflows were not represented in the skill registry

## Decision

Adopt an explicit hybrid model:

### `thinking-graph` owns the runtime control plane

- framing a problem
- recording typed reasoning nodes
- relating evidence, assumptions, and decisions
- recommending marketplace skills
- capturing execution results back into the graph

### `knowledge-graph` owns semantic long-term retrieval

- semantic search across the vault via `kg_search`
- node/path/community analysis
- durable graph exploration over indexed notes

### plugin skills remain the execution surface

- `premium-core`, `premium-ios`, `premium-android`, and `premium-web:*` are the user-facing workflows
- thinking-graph should recommend their current invocation commands, not stale historical aliases

## Operational model

1. `recall()` checks project-local graph memory first.
2. `kg_search()` is used when semantic cross-project memory is needed.
3. `recommend-skills()` returns candidate workflows with current invocation commands.
4. A plugin skill is invoked.
5. The resulting findings are recorded via `learn()` as `skill_result`, `decision`, `tech_debt`, etc.
6. `knowledge-graph` sees those notes automatically — `kg_search()` flushes pending vault writes (incrementally) before each search.

## Consequences

### Positive

- preserves a clean split between reasoning and semantic memory
- keeps plugin execution grounded in the current router surface
- makes API workflows discoverable through the same skill registry as app/web workflows

### Tradeoffs

- `kg_search()` auto-flushes pending `learn()` writes before searching, so search is fresh; `kg_index()` is an optional backstop for reads that bypass `kg_search()`
- recommendation quality still depends on registry metadata quality
- this is not yet a full autonomous execution DAG

## Near-term execution-layer direction

The next execution-layer step should be implemented in `thinking-graph`, not `knowledge-graph`.

Recommended shape:

### `route(request)`

- use graph context + skill registry to shortlist candidate skills
- rank by platform, verb, areas, and prior findings

### `plan(request)`

- convert shortlisted skills into an ordered execution plan
- include prerequisites, approval gates, and fallback paths

### `execute(plan)`

- invoke the selected skill chain
- record outputs as `skill_result` / `decision` / `tech_debt`
- surface what ran and why

## Follow-up work

1. Keep the skill registry synchronized with live router syntax.
2. ~~Decide whether `kg_index()` should stay manual or be triggered by selected `learn()` flows.~~ Resolved: `kg_search()` auto-flushes pending writes before searching, so manual `kg_index()` is an optional backstop.
3. Add routing evals for representative premium tasks:
   - mobile audit
   - web + API launch
   - copy humanization
   - cross-platform full-stack orchestration
4. Consider pinning `thinking-graph` to a repo-controlled artifact or local path to reduce runtime drift from `@latest`.