# Add Project Codebase Search to Reasoning Flow

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add project/working-directory semantic search to the reasoning skill so every reasoning task (not just decide/diagnose) searches the current codebase for relevant context before framing the problem.

**Architecture:** New Step 2 "Search Codebase" inserted between Recell (Step 1) and Frame (Step 3). Uses Auggie `codebase-retrieval` as primary (semantic codebase understanding), Lumen `semantic_search` as fallback. Findings recorded as `code_fact` nodes connected to the problem frame. Reuses existing Auggie integration patterns already proven in decide/diagnose sub-commands.

**Tech Stack:** Markdown reference docs. No code changes — pure skill documentation.

---

### Task 1: Create codebase-search.md integration reference

**Files:**
- Create: `plugins/premium-core/references/shared/codebase-search.md`

- [ ] **Step 1: Write the codebase search integration doc**

```bash
mkdir -p plugins/premium-core/references/shared
```

```markdown
# Codebase Search Integration

Project-level semantic search for the current working directory. Used by the reasoning skill to understand the codebase before framing any problem — not just during decide/diagnose.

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
# If neither is available, log: "No codebase search available — skipping project-level context. Install Auggie or Lumen for semantic codebase search."
```

## Use in Reasoning

### In ALL reasoning modes (NEW)

Before framing any problem, search the codebase for relevant context. This was previously only done in `decide` and `diagnose` — it is now universal.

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

Unchanged — Auggie already integrated for detection context.

### In `diagnose` (debugging)

Unchanged — Auggie already the first tool for understanding affected areas.

### In `decide` (architecture decisions)

Unchanged — Auggie already used for current-state analysis and impact assessment.

## Signal Merging

1. Use Auggie results to **contextualize** the problem — e.g., "this bug is in the auth middleware, which uses JWT tokens stored in Keychain"
2. Use Lumen results as **supplementary** for specific file/code lookups Auggie misses
3. When both agree, escalate confidence. When they disagree, investigate further
4. Tag findings with `source: "auggie"` or `source: "lumen"`
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/shared/codebase-search.md
git commit -m "feat(reasoning): add codebase-search integration reference for Auggie + Lumen"
```

---

### Task 2: Update reasoning-standalone.md with new Step 2

**Files:**
- Modify: `plugins/premium-core/references/reasoning-standalone.md`

- [ ] **Step 1: Update the flow diagram**

Replace lines 22-48 (the ASCII flow diagram) with:

```
┌──────────────────────────────────────────────────────────┐
│  1. RECALL — What do we already know?                     │
│     Check thinking-graph + knowledge vault                │
│     for prior knowledge on this topic.                    │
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
│  7.5. INDEX — kg_index() once at end of session.          │
│       Mandatory if any vault writes occurred.              │
└──────────────────────────────────────────────────────────┘
```

- [ ] **Step 2: Insert new Step 2 section between Recell and Frame**

After the Recell section (line 71) and before "Step 2: Frame the Problem" (line 73), insert:

```markdown
### Step 2: Search the Codebase

Before framing the problem, search the current project for relevant context. Use Auggie `codebase-retrieval` as the primary tool, with Lumen `semantic_search` as fallback. Full integration details in `references/shared/codebase-search.md`.

```
codebase-retrieval({
  information_request: "How does [problem domain] work in this codebase? What files, patterns, and conventions are relevant?",
  directory_path: "<project root>"
})
```

If Auggie is unavailable, fall back to Lumen:

```
semantic_search({
  query: "[problem domain] architecture patterns implementation",
  cwd: "<project root>",
  limit: 5
})
```

Record codebase observations as `code_fact` nodes before framing the problem. These ground the reasoning in the actual project rather than assumptions.

If neither tool is available: "No codebase search available — proceeding without project-level context. Install Auggie or Lumen for semantic codebase search."

This step replaces the per-sub-command Auggie queries previously only done in `decide` and `diagnose`. It now runs for ALL reasoning tasks.
```

- [ ] **Step 3: Renumber remaining steps**

Update section headers:
- `### Step 2: Frame the Problem` → `### Step 3: Frame the Problem`
- `### Step 3: Reason` → `### Step 4: Reason`
- `### Step 4: Research` → `### Step 5: Research`
- `### Step 4b: Find Skills` → `### Step 5b: Find Skills`
- `### Step 5: Decide` → `### Step 6: Decide`
- `### Step 6: Learn` → `### Step 7: Learn`
- `### Step 6.5: Index` → `### Step 7.5: Index`

- [ ] **Step 4: Update Minimum Viable Reasoning table**

Replace the table in the "Minimum Viable Reasoning" section:

```
| Scenario | Minimum steps |
|----------|--------------|
| Quick debug | recall → search codebase → think(2-3 steps) → decide |
| Architecture decision | recall → search codebase → frame → reason(3-5) → research → decide → learn |
| Bug investigation | recall → search codebase → frame → think(code_facts) → reason → decide |
| Strategy/trade-off | recall → search codebase → frame → research → reason(compare) → decide → learn |
| Learning new codebase | recall → search codebase → think(code_facts) → relate → learn |
| Audit / specialized task | recall → search codebase → frame → recommend-skills → invoke skill → learn(skill_result) |
```

- [ ] **Step 5: Add to Anti-Patterns section**

After the last anti-pattern, add:

```
- **Skipping codebase search:** Framing a problem without checking the project first. The codebase has context that recall and research don't. Always search it.
```

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-core/references/reasoning-standalone.md
git commit -m "feat(reasoning): add Step 2 — codebase search before framing any problem"
```

---

### Task 3: Update auggie-integration.md scope note

**Files:**
- Modify: `plugins/premium-core/references/shared/auggie-integration.md`

- [ ] **Step 1: Update the "Use in Reasoning Sub-Commands" section header**

Replace line 55:

```diff
- ## Use in Reasoning Sub-Commands
+ ## Use in Reasoning
+ 
+ Auggie is now used in **all reasoning modes** via the universal Step 2 (Search Codebase). See `references/shared/codebase-search.md` for the integration pattern.
+ 
+ The sub-command-specific queries below are additional deep-dive queries beyond the baseline codebase search.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/shared/auggie-integration.md
git commit -m "docs(reasoning): note Auggie now used in all reasoning modes via codebase-search step"
```

---

### Self-Review

1. **Spec coverage**: Codebase search step added (Task 2), integration reference created (Task 1), Auggie docs updated (Task 3). All reasoning modes now search the codebase before framing.
2. **Placeholder scan**: Zero placeholders. All steps have exact file paths, line numbers, and code content.
3. **Type consistency**: Step numbering consistent throughout — Recell(1) → Search(2) → Frame(3) → Reason(4) → Research(5) → Decide(6) → Learn(7) → Index(7.5). Minimum viable table updated accordingly.
