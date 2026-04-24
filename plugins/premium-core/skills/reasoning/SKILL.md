---
name: reasoning
description: Use when making sense of a problem, debugging, choosing between approaches, or running a quality makeover. Routes to standalone reasoning, anti-AI makeover, structured diagnosis, or architecture decision flows via thinking-graph.
---

# Structured Reasoning

Routes to the right reasoning workflow based on the sub-command.

## Sub-Commands

| Sub-command | Reference | Purpose |
|---|---|---|
| (none) | `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` | Standalone thinking-graph reasoning — the 6-step Recall → Frame → Reason → Research → Decide → Learn flow |
| `makeover` | `${CLAUDE_PLUGIN_ROOT}/references/makeover.md` | Anti-AI quality makeover — detect/classify/fix/verify/learn/report across all antipattern categories |
| `makeover dry-run` | `${CLAUDE_PLUGIN_ROOT}/references/makeover.md` | Dry run — detect/classify/report only, no fixes applied |
| `diagnose` | `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` | Structured debugging — same flow as standalone, framed for bug investigation |
| `decide` | `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` | Architecture decision — same flow as standalone, framed for decision-making |

## Routing

### Default (no sub-command)

Read `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` and follow the 6-step protocol exactly.

### `makeover`

Read `${CLAUDE_PLUGIN_ROOT}/references/makeover.md` and follow the 9-step makeover flow. This invokes:
- `${CLAUDE_PLUGIN_ROOT}/references/shared/anti-ai-detection-rules.md` — universal detection taxonomy
- `${CLAUDE_PLUGIN_ROOT}/references/shared/auggie-integration.md` — Auggie codebase intelligence (if available)
- `${CLAUDE_PLUGIN_ROOT}/references/shared/factory-integration.md` — Factory Droids signals (if available)
- `${CLAUDE_PLUGIN_ROOT}/references/shared/vibe-check-integration.md` — vibe-check-mcp signals (if available)
- Platform-specific `detection-rules.md` from the active platform plugin

### `makeover dry-run`

Read `${CLAUDE_PLUGIN_ROOT}/references/makeover.md`. Follow the flow but skip Steps 6-7 (Fix and Verify). Run detection, classification, and reporting only. See the "Dry Run Mode" section in makeover.md.

### `diagnose`

Read `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md`. Frame the problem as a bug investigation:
- **Before Step 2:** Query Auggie to understand the affected area — `codebase-retrieval({ information_request: "How does [feature] work?", directory_path: "<root>" })`. See `${CLAUDE_PLUGIN_ROOT}/references/shared/auggie-integration.md`.
- Step 2 (Frame): type the initial thought as `detection` not `thought`
- Step 3 (Reason): focus on `code_fact` nodes for observations, `assumption` nodes for hypotheses. Use Auggie to trace impact chains and discover hidden dependencies.
- Step 5 (Decide): the decision is the root cause + fix

### `decide`

Read `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md`. Frame as an architecture decision:
- **Before Step 2:** Query Auggie to understand current implementation — `codebase-retrieval({ information_request: "How is [area] currently implemented?", directory_path: "<root>" })`. See `${CLAUDE_PLUGIN_ROOT}/references/shared/auggie-integration.md`.
- Step 2 (Frame): type as `thought` describing the decision to make
- Step 3 (Reason): create `assumption` nodes for each option's trade-offs. Use Auggie for impact analysis of proposed changes.
- Step 4 (Research): always research — check Context7 docs, existing implementations, and NotebookLM (if a notebook exists for the framework)
- Step 5 (Decide): type as `decision` with `depends_on` edges to the key trade-offs
- Step 6 (Learn): always learn — architecture decisions are worth persisting

## Research Provider: NotebookLM

NotebookLM is the preferred source for curated documentation Q&A (framework docs, internal design systems, API references) — zero hallucinations, citation-backed.

The `research` tool (thinking-graph ≥ 1.12.0) auto-prepends a NotebookLM `search_notebooks` step for `how_to`, `fact_check`, and `current_state` intents. New `grounded_qa` intent is NotebookLM-only. See `${CLAUDE_PLUGIN_ROOT}/references/research-providers.md` for the full provider matrix.

**Setup once**: say "Log me in to NotebookLM" in chat, then populate the library with framework/domain notebooks. Use tags (`"Add [link] to library tagged 'ios, swiftdata, framework'"`) so the auto-selection picks the right notebook for each task.

**Manual fallback for older thinking-graph versions** — if the `research` tool doesn't emit NotebookLM steps yet, call it alongside the action plan:

```
// 1. Try NotebookLM first
mcp__notebooklm__search_notebooks({ query: "<topic>" })
mcp__notebooklm__ask_question({ question: "<query>" })

// 2. If no notebook matches, execute research({ ... }) action plan
// 3. Pipe both NotebookLM and Fireplexity findings back via research({ researchId, findings })
```
