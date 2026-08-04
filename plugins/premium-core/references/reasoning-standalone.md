---
name: reasoning
description: Use when making sense of a problem, debugging, choosing between approaches, planning a feature, evaluating trade-offs, or any multi-step reasoning that benefits from structured thinking. Triggers on uncertainty, comparison, investigation, or strategy.
---

# Structured Reasoning with Thinking Graph

This skill uses the thinking-graph MCP tools (`think`, `relate`, `recall`, `learn`, `research`, `export`) to reason through problems systematically. Every non-trivial reasoning task follows this flow.

## When to Use This Skill

- Debugging: investigating a bug, narrowing causes, testing hypotheses
- Decisions: choosing between libraries, architectures, approaches
- Features: designing how something should work before building it
- Strategy: evaluating trade-offs, planning migrations, prioritizing work
- Investigation: understanding unfamiliar code, systems, or domains

Do NOT use for: simple lookups, single-file edits with obvious fixes, or tasks where the answer is immediately clear.

## The Flow

```
┌──────────────────────────────────────────────────────────┐
│  1. RECALL — What do we already know?                     │
│     Check thinking-graph + knowledge vault + mem0         │
│     for prior knowledge on this topic.                    │
│     Three layers: session, durable, cloud.                │
├──────────────────────────────────────────────────────────┤
│  2. SEARCH CODEBASE — What does the project tell us?      │
│     Semantic search the current codebase for relevant     │
│     files, patterns, and conventions. See                 │
│     references/shared/codebase-search.md.                 │
│     Record findings as code_fact nodes.                   │
├──────────────────────────────────────────────────────────┤
│  3. FRAME — What are we trying to figure out?             │
│     Record the problem as a typed thought.                │
├──────────────────────────────────────────────────────────┤
│  4. REASON — Build the argument step by step.             │
│     Each step is a typed node. Connect them.              │
├──────────────────────────────────────────────────────────┤
│  5. RESEARCH — Fill gaps with external sources.           │
│     Use the research tool when you hit unknowns.          │
│  5b. FIND SKILLS — Leverage installed tools.              │
│      Use recommend-skills when you need a workflow.       │
├──────────────────────────────────────────────────────────┤
│  6. DECIDE — Record the conclusion.                       │
│     Relate it to what it depends on.                      │
├──────────────────────────────────────────────────────────┤
│  7. LEARN — Persist what's worth remembering.             │
│     Insights and patterns carry to future sessions.       │
├──────────────────────────────────────────────────────────┤
│  7.5. INDEX — optional. kg_search() auto-flushes; run     │
│       kg_index() at session end only as a backstop.       │
└──────────────────────────────────────────────────────────┘
```

## Step-by-Step Protocol

### Step 1: Recall

Before thinking, check what the graph already knows.

```
recall({ query: "<topic>", crossProject: true })
recall({ type: "decision", query: "<related area>" })
```

Also search the **knowledge vault** for semantically related knowledge from past work:

```
kg_search({ query: "<topic>", type: "semantic", limit: 5 })
```

`recall()` runs a ranked **hybrid** search over the thinking-graph store — fusing semantic (dense vector) similarity, lexical token coverage, and a recency reward — so a `query` surfaces semantically-related nodes even when they share no exact terms. Returned nodes carry a `score`. It can also include lightweight vault text matches. `kg_search()` is the separate semantic layer over the indexed Obsidian vault. (Set `THINKING_GRAPH_HYBRID_RECALL=false` to force the legacy substring path; pure attribute-filter recalls with no `query` are unaffected.)

`kg_search()` **auto-refreshes** before serving results: if a `learn()` / vault write left a pending-index sentinel, `kg_search()` flushes it (incremental — only changed files are re-embedded) before searching, so it is never stale relative to your writes, in or across sessions. You do **not** need to run `kg_index()` before a Recall.

If prior knowledge exists, reference it. Don't re-derive what's already been established.

Also search **mem0 cloud memory** for session history, auto-captured patterns, and recent decisions:

```
search_memories({
  query: "<topic>",
  filters: {
    AND: [
      { user_id: "<mem0 user_id>" },
      { app_id: "<mem0 app_id>" }
    ]
  },
  top_k: 5
})
```

Also search **episodic memory** if the harness exposes it (`…__episodic-memory__search`) — it
indexes past Claude Code and Codex conversations, which is often where a decision was actually
made even when it never reached the graph:

```
search({ query: "<topic>", project: "<repo name>", limit: 5 })
```

Run every recall source the harness actually exposes **in parallel**, and skip the ones it does
not — none of them is required, and a missing provider is not a reason to stall. Sources:
`recall()` (reasoning chain), `kg_search()` (durable vault knowledge), episodic memory (what was
actually said and decided in past sessions), `search_memories()` (mem0 session context). Merge results — mem0 contributes session context and recent decisions; recall contributes reasoning chain; kg_search contributes durable vault knowledge. Full integration details in `references/shared/mem0-integration.md`.

### Step 2: Ground in the Codebase

Before framing the problem, find out how this codebase already handles the area in question. The
output of this step is not trivia — it is the set of **constraints** the decision has to answer to.

Use whichever semantic-search provider the harness exposes; do not require a specific one. Preference
order, detection, and parameters are in `references/shared/codebase-search.md`. In short: an
in-harness MCP tool (Lumen, Socraticode) first, `auggie` only if nothing in-harness is connected,
Grep/Glob for exact literals you already know.

Ask two distinct questions, not one:

**2a. How does this area work today?**

```
semantic_search({
  query: "how does <problem domain> work — entry points, main flow, key types",
  cwd: "<project root>",
  limit: 8
})
```

**2b. What convention does this project already follow for this kind of thing?**

```
semantic_search({
  query: "existing <pattern kind> — error handling / state / persistence / naming in this codebase",
  cwd: "<project root>",
  limit: 8
})
```

2b is the one that is usually skipped and the one that matters most. A decision that ignores an
established convention produces code that is individually reasonable and collectively incoherent —
which is precisely how a codebase starts reading as machine-assembled.

Record each finding as a `code_fact` node before framing anything:

```
think({
  thought: "<what the codebase actually does, with the file that proves it>",
  type: "code_fact",
  thoughtNumber: 2,
  totalThoughts: <estimate>,
  nextThoughtNeeded: true,
  relates: [{ type: "located_in", targetId: "<problem frame nodeId>" }]
})
```

Every `code_fact` must cite the file (and ideally the symbol) it came from. A `code_fact` with no
citation is an assumption wearing the wrong label — record it as `assumption` instead.

**Carry forward an explicit constraint list.** Before moving on, state:

> Existing conventions this decision must conform to, or explicitly justify departing from:
> 1. <convention> — `<file:symbol>`
> 2. ...

Step 6 checks the decision against this list. If Step 2 produced no constraints, say so — that is a
real finding (greenfield area), not an empty formality.

### Step 3: Frame the Problem

Record what you're trying to figure out. Use the right node type:

```
think({
  thought: "<the problem or question>",
  type: "thought",           // or "assumption" if it's unverified
  thoughtNumber: 1,
  totalThoughts: <estimate>,
  nextThoughtNeeded: true
})
```

**Node type guide — pick the most specific type:**

| Type | Use when |
|------|----------|
| `thought` | General reasoning step |
| `assumption` | Something you believe but haven't verified |
| `decision` | A choice between alternatives |
| `code_fact` | Something observed in the codebase |
| `detection` | A problem or smell you've identified |
| `tech_debt` | Something that needs fixing later |
| `insight` | A realization worth remembering |
| `pattern` | A recurring approach that works |
| `research` | Use the `research` tool instead |

### Step 4: Reason — Build Connected Arguments

Each reasoning step is a `think` call. **After each step, connect it:**

```
think({
  thought: "<next reasoning step>",
  type: "<type>",
  thoughtNumber: 2,
  totalThoughts: 5,
  nextThoughtNeeded: true,
  relates: [
    { type: "supports", targetId: "<previous nodeId>" }
  ]
})
```

**Or connect after the fact with `relate`:**

```
relate({
  sourceId: "<this nodeId>",
  targetId: "?<search by content>",   // ? prefix searches by content
  type: "depends_on",
  reasoning: "This conclusion requires that assumption to hold"
})
```

**Edge type guide — pick the relationship:**

| Edge | Meaning |
|------|---------|
| `depends_on` | This requires that to be true |
| `contradicts` | These can't both be true |
| `supports` | This provides evidence for that |
| `refines` | This is a more specific version of that |
| `supersedes` | This replaces that (outdated) |
| `violates` | This breaks a principle (use `?<principle name>`) |
| `addresses` | This fixes or resolves that problem |

**Connecting to principles:** The graph has 10 pre-seeded design principles. Reference them:

```
relate({
  sourceId: "<detection nodeId>",
  targetId: "?SRP",          // or ?DRY, ?YAGNI, ?KISS, ?SoC, ?DIP, ?OCP, ?LSP, ?ISP, ?orthogonality
  type: "violates"
})
```

### Step 5: Research — Fill Knowledge Gaps

When you hit something you're unsure about, use the `research` tool:

```
research({
  query: "Does SwiftData support CloudKit sharing in iOS 26?",
  intent: "fact_check"       // or "compare", "explore", "how_to", "current_state", "grounded_qa"
})
```

This returns an **action plan** with pre-filled tool calls. Execute the plan, then pipe findings back:

```
research({
  query: "...",
  researchId: "<from phase 1>",
  findings: [
    { content: "SwiftData does not support CloudKit sharing as of iOS 26", source: "https://...", confidence: "high" }
  ]
})
```

**Intent guide:**

| Intent | When | parallel-cli command |
|--------|------|---------------|
| `fact_check` | Verify a specific claim | `parallel-cli search "<claim>"` |
| `compare` | Evaluate alternatives | `parallel-cli research run --text "<q>" --text-description "step-by-step reasoning"` |
| `explore` | Open-ended investigation | `parallel-cli research run "<q>" -o <name>` (slow, thorough; `--processor ultra` for depth) |
| `how_to` | Find implementation guidance | `parallel-cli search "<q>"` or `parallel-cli research run --text "<q>"` |
| `current_state` | Check what's current (versions, status) | `parallel-cli search "<q>" --after-date YYYY-MM-DD` |

parallel-cli is the single research provider — install + authenticate it (`parallel-cli login` or `PARALLEL_API_KEY`).

### Step 5b: Find Skills — Leverage installed tools

When you detect a gap, problem, or area that needs specialized work, check if an installed skill can help:

```
recommend-skills({ area: "accessibility" })
recommend-skills({ verb: "audit" })
recommend-skills({ query: "monetization", platform: "ios" })
recommend-skills({ produces: "detection" })
```

This queries the **installed skill registry** (not the web) and returns matching skills plus their current `invocation` commands. After invoking a skill, capture its results:

```
learn({
  content: "<key findings from the skill>",
  type: "skill_result",
  relates: [
    { type: "invoked_by", targetId: "<detection nodeId that triggered the skill>" }
  ]
})
```

**When to use recommend-skills vs research:**
- `recommend-skills` — you need a **structured workflow** (audit, refactor, create). The skill has steps to follow.
- `research` — you need **information** (facts, comparisons, current state). The answer is on the web.

Note: When you create `detection` or `tech_debt` nodes, `think` will automatically suggest matching skills from the registry. You can also search proactively with `recommend-skills`.

### Step 6: Decide

**First, run the consistency gate.** A decision is not finished until it has been checked against
what Step 1 recalled and what Step 2 grounded. Skipping this is how the graph accumulates decisions
that quietly contradict each other.

Check the conclusion against two lists:

1. **Prior decisions** surfaced by Step 1 (`recall({ type: "decision", ... })`, `kg_search`,
   episodic memory).
2. **Codebase conventions** captured as constraints at the end of Step 2.

Then classify — and the classification changes what you record:

| Situation | What to do |
|---|---|
| Conclusion **agrees** with prior decisions and conforms to existing conventions | Record normally. Add `supports` edges to the prior decisions it builds on. |
| Conclusion **conflicts with a prior decision**, and is better | Record it, and add an explicit `supersedes` edge to the superseded decision. Say in the thought text *what changed* since that decision — new constraint, new information, or the old rationale no longer holding. A supersede with no stated reason is indistinguishable from having forgotten. |
| Conclusion **conflicts with a prior decision**, and the prior one still holds | Do not record a contradicting decision. Adopt the prior one, and note why the alternative was reconsidered and rejected. Re-deriving a settled question is the waste Step 1 exists to prevent. |
| Conclusion **departs from an existing codebase convention** | Allowed, but never silently. Add a `violates` edge to the `code_fact` capturing that convention and state the justification in the thought text. If you cannot articulate one, conform instead. |
| Conflict is **genuinely unresolved** — both defensible, evidence insufficient | Do not force it. Record an `assumption` node naming what evidence would settle it, and surface the open question to the user rather than picking arbitrarily. |

Then record the conclusion as a `decision` node, related to everything that informed it:

```
think({
  thought: "Use GRDB over SwiftData because we need CloudKit sharing and custom SQL",
  type: "decision",
  thoughtNumber: 5,
  totalThoughts: 5,
  nextThoughtNeeded: false,
  relates: [
    { type: "depends_on", targetId: "<research finding nodeId>" },
    { type: "addresses",  targetId: "<original problem nodeId>" },
    { type: "supports",   targetId: "<prior decision this builds on>" },
    { type: "supersedes", targetId: "<prior decision this replaces, if any>" },
    { type: "violates",   targetId: "<convention code_fact departed from, if any>" }
  ]
})
```

Include only the edges that apply. The edges are what make the next Step 1 recall useful: a decision
with no relations is a leaf that future reasoning cannot build on, and the whole point of recording
it is that the next run inherits it.

**Report the gate outcome to the user** in one line alongside the decision — which prior decisions it
builds on, which it supersedes, and any convention it departs from. That line is the audit trail; it
is what makes an autonomous decision reviewable without re-reading the graph.

### Step 7: Learn

After reaching a conclusion, persist what's worth remembering:

```
learn({
  content: "SwiftData cannot do CloudKit sharing — use GRDB + CKSyncEngine for apps needing shared databases",
  type: "insight",
  relates: [
    { type: "refines", targetId: "<decision nodeId>" }
  ]
})
```

- `insight` — a realization that applies broadly (persists cross-project)
- `pattern` — a recurring approach (persists cross-project)
- `code_fact` — something about this codebase (project-local, include `filePath`)
- `tech_debt` — something to fix later (include `severity`, `effort`, `impact`)

`learn()` already writes durable knowledge into the project-scoped vault and returns the `vaultPath` it wrote. Use `kg_create_node()` only when you want to create an extra curated vault note outside the normal `learn()` flow.

### Step 7.5: Index — optional backstop (`kg_search()` auto-flushes)

`kg_search()` already flushes pending vault writes (incrementally — only changed files are re-embedded) before every search, so the durable index is **never stale relative to your `learn()` writes**. You do **not** need a manual index for search freshness.

Run `kg_index()` once at end-of-session only as a cheap backstop — when you want the index refreshed for reads that don't go through `kg_search()` (e.g. graph analytics over freshly-written notes). It re-embeds only changed files, so it's near-free.

```
kg_index()
```

Skip it entirely if **zero vault writes happened this session** (no `learn()`, no `kg_create_node()`, no `kg_annotate_node()`).

## Minimum Viable Reasoning

Not every task needs all 6 steps. Here's the minimum for each scenario:

| Scenario | Minimum steps |
|----------|--------------|
| Quick debug | recall → search codebase → think(2-3 steps) → decide |
| Architecture decision | recall → search codebase → frame → reason(3-5) → research → decide → learn |
| Bug investigation | recall → search codebase → frame → think(code_facts) → reason → decide |
| Strategy/trade-off | recall → search codebase → frame → research → reason(compare) → decide → learn |
| Learning new codebase | recall → search codebase → think(code_facts) → relate → learn |
| Audit / specialized task | recall → search codebase → frame → recommend-skills → invoke skill → learn(skill_result) |

## Anti-Patterns

- **Think-only mode:** Using `think` for everything without `relate` or `learn`. The graph becomes a linear notepad. After every 2-3 thinks, connect something.
- **Skipping recall:** Starting from scratch when the graph already has relevant knowledge. Always recall first.
- **Untyped thoughts:** Using `type: "thought"` for everything. If it's a decision, call it a `decision`. If it's unverified, call it an `assumption`.
- **Orphan research:** Calling parallel-cli directly without the `research` tool. Findings won't be stored in the graph.
- **Forgetting to learn:** Reaching a conclusion and moving on. If it took effort to figure out, it's worth a `learn` call.
- **Manually indexing for search freshness:** `kg_search()` already auto-flushes pending vault writes before searching, so a manual `kg_index()` is not needed to keep search fresh. Run it at session end only as a backstop for non-search reads.
- **Skipping codebase search:** Framing a problem without checking the project first. The codebase has context that recall and research don't. Always search it.
