# Fireplexity → Perplexity Migration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace all `perplexity_*` tool references with `fireplexity_*` equivalents across premium-core, making Fireplexity the primary web research provider and Perplexity an optional fallback.

**Architecture:** The fireplexity MCP server (`packages/fireplexity-mcp`) already provides 1:1 tool equivalents for every Perplexity tool. The migration is a reference-doc update — no code changes to the MCP server itself. Each reference file needs its provider tables, detection logic, and tool names updated. Perplexity is kept as a fallback provider (users who have both get Fireplexity preferred).

**Tech Stack:** Markdown reference docs, plugin.json manifests

**Tool name mapping:**

| Perplexity | Fireplexity |
|---|---|
| `perplexity_search` | `fireplexity_search` |
| `perplexity_ask` | `fireplexity_ask` |
| `perplexity_reason` | `fireplexity_reason` |
| `perplexity_research` | `fireplexity_research` |

---

### Task 1: Update research-providers.md (the routing hub)

**Files:**
- Modify: `plugins/premium-core/references/research-providers.md`

This is the central provider matrix. Every other file defers to it.

- [ ] **Step 1: Add Fireplexity row to Provider Capabilities table (line 9)**

Replace the Perplexity row with Fireplexity as primary and add Perplexity as legacy fallback:

```markdown
| **Fireplexity** | `fireplexity_search`, `fireplexity_ask`, `fireplexity_research`, `fireplexity_reason` | Facts, pricing, market data, recent news, reasoning (Firecrawl-powered, structured output) | Medium (5-60s) | Citations + JSON schema |
| **Perplexity** *(fallback)* | `perplexity_search`, `perplexity_ask`, `perplexity_research`, `perplexity_reason` | Same as Fireplexity — use when Fireplexity unavailable | Fast-Medium (2-30s) | Citations, not schema |
```

- [ ] **Step 2: Update Provider Selection Matrix (lines 14-25)**

Replace all `Perplexity \`tool\`` references with `Fireplexity \`tool\``:

| Query Type | Preferred | Fallback 1 | Fallback 2 |
|---|---|---|---|
| Library / framework documentation Q&A | NotebookLM (if notebook exists) | context7 MCP | Fireplexity `ask` |
| Deep framework research during coding | NotebookLM (if notebook exists) | Fireplexity `research` | Tavily |
| Broad market scan / top competitors | Fireplexity `research` | Tavily | Static references |
| Pricing data / market benchmarks | Fireplexity `reason` | Tavily | Static references |
| Latest framework versions | Fireplexity `ask` | context7 MCP | Web search |
| Architecture best practices | Fireplexity `research` | NotebookLM (if notebook exists) | Tavily |
| Competitor onboarding flow analysis | Firecrawl `agent` | Fireplexity `research` | — |
| App Store / Play Store data | Fireplexity `search` | Tavily | — |

- [ ] **Step 3: Update Provider Detection (lines 29-39)**

Add Fireplexity detection before Perplexity:

```
1. Try: list MCP tools matching "notebooklm" → NotebookLM available
   - If available, also check notebooklm__list_notebooks → any notebooks saved?
2. Try: list MCP tools matching "firecrawl" → Firecrawl available
3. Try: list MCP tools matching "fireplexity" → Fireplexity available (preferred over raw Perplexity)
4. Try: list MCP tools matching "perplexity" → Perplexity available (fallback if no Fireplexity)
5. Try: list MCP tools matching "tavily" → Tavily available
6. Check: $FIRECRAWL_API_KEY set → firecrawl-agent.sh available
7. None available → fall back to static references
```

- [ ] **Step 4: Update Graceful Degradation (lines 43-49)**

```
All providers → Route by query type (use matrix above)
NotebookLM only → Use for framework/library Q&A; no fallback for live web data
Fireplexity only → Use for everything (structured output with citations)
Perplexity only → Use for everything (fast but unstructured)
Firecrawl only → Use for everything (slower but structured)
Tavily only → Use for everything (broad search)
None → Fall back to static references/ in platform plugins
```

- [ ] **Step 5: Update NotebookLM fallback note (line 54)**

Change "silently fall back to Perplexity" → "silently fall back to Fireplexity (or Perplexity if Fireplexity unavailable)"

- [ ] **Step 6: Verify — grep for remaining `perplexity` references**

Run: `grep -in perplexity plugins/premium-core/references/research-providers.md`

Expected: Only the Perplexity fallback row in the Provider Capabilities table and the detection step.

- [ ] **Step 7: Commit**

```bash
git add plugins/premium-core/references/research-providers.md
git commit -m "docs(premium-core): migrate research-providers from Perplexity to Fireplexity as primary"
```

---

### Task 2: Update reasoning-standalone.md (thinking-graph intent table)

**Files:**
- Modify: `plugins/premium-core/references/reasoning-standalone.md`

- [ ] **Step 1: Update intent table (lines 175-179)**

Replace `perplexity_ask` → `fireplexity_ask`, `perplexity_reason` → `fireplexity_reason`, `perplexity_research` → `fireplexity_research`:

```markdown
| `fact_check` | Verify a specific claim | NotebookLM (if notebook exists) → fireplexity_ask |
| `compare` | Evaluate alternatives | fireplexity_reason |
| `explore` | Open-ended investigation | fireplexity_research (slow, thorough) |
| `how_to` | Find implementation guidance | NotebookLM (if notebook exists) → fireplexity_ask (high context) |
| `current_state` | Check what's current (versions, status) | NotebookLM (if notebook exists) → fireplexity_ask (recency filter) |
```

- [ ] **Step 2: Update NotebookLM auto-prepend note (line 182)**

Change "run the Perplexity fallback" → "run the Fireplexity fallback (or Perplexity if unavailable)"

- [ ] **Step 3: Update anti-patterns note (line 282)**

Change "Calling Perplexity/Firecrawl directly" → "Calling Fireplexity/Perplexity/Firecrawl directly"

- [ ] **Step 4: Verify**

Run: `grep -in perplexity plugins/premium-core/references/reasoning-standalone.md`

Expected: Only the fallback mentions in the auto-prepend note and anti-patterns.

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/references/reasoning-standalone.md
git commit -m "docs(premium-core): update reasoning intent table to use fireplexity tools"
```

---

### Task 3: Update research.md (orchestrator research step)

**Files:**
- Modify: `plugins/premium-core/references/research.md`

- [ ] **Step 1: Update provider detection (line 20)**

Replace:
```
2. **Perplexity** — look for `perplexity_search`, `perplexity_research`, `perplexity_reason`, `perplexity_ask` MCP tools
```

With:
```
2. **Fireplexity** — look for `fireplexity_search`, `fireplexity_research`, `fireplexity_reason`, `fireplexity_ask` MCP tools (preferred)
3. **Perplexity** *(fallback)* — look for `perplexity_search`, `perplexity_research`, `perplexity_reason`, `perplexity_ask` MCP tools
```

Note: renumber Tavily detection to step 4.

- [ ] **Step 2: Update query routing table (lines 31-36)**

Replace all `Perplexity \`tool\`` with `Fireplexity \`tool\``:

```markdown
| Broad market scan | Fireplexity `research` → Tavily | `competitor-analysis.json` |
| Specific site teardown | Firecrawl `agent` | `design-system-research.json` |
| Pricing / benchmarks | Fireplexity `reason` → Tavily | `competitor-analysis.json` |
| Framework versions | Fireplexity `ask` | — |
| Architecture patterns | Fireplexity `research` | `refactoring-research.json` |
| Competitor onboarding | Firecrawl `agent` → Fireplexity | `design-system-research.json` |
```

- [ ] **Step 3: Replace "Using Perplexity MCP" section (lines 63-69)**

Replace:
```markdown
### Using Perplexity MCP

Use the appropriate Perplexity tool based on query complexity:
- `perplexity_ask` — quick factual lookups (versions, simple questions)
- `perplexity_search` — finding URLs, recent news, specific facts
- `perplexity_research` — deep multi-source investigation (30s+, use for market scans)
- `perplexity_reason` — complex analysis requiring logic (pricing strategy, architecture decisions)
```

With:
```markdown
### Using Fireplexity MCP

Use the appropriate Fireplexity tool based on query complexity:
- `fireplexity_ask` — quick factual lookups (versions, simple questions)
- `fireplexity_search` — finding URLs, recent news, specific facts
- `fireplexity_research` — deep multi-source investigation (use for market scans)
- `fireplexity_reason` — complex analysis requiring logic (pricing strategy, architecture decisions)

If Fireplexity is unavailable, fall back to the equivalent `perplexity_*` tools.
```

- [ ] **Step 4: Update Tavily fallback note (line 73)**

Change "when Perplexity is unavailable" → "when Fireplexity and Perplexity are both unavailable"

- [ ] **Step 5: Verify**

Run: `grep -in perplexity plugins/premium-core/references/research.md`

Expected: Only fallback mentions.

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-core/references/research.md
git commit -m "docs(premium-core): update research orchestrator to use fireplexity tools"
```

---

### Task 4: Update research-prompts.md (template provider recommendations)

**Files:**
- Modify: `plugins/premium-core/references/research-prompts.md`

- [ ] **Step 1: Bulk replace provider lines**

Replace all 9 `Provider: Perplexity` lines with `Provider: Fireplexity`:

| Line | Old | New |
|------|-----|-----|
| 14 | `Provider: Perplexity \`research\` → Tavily` | `Provider: Fireplexity \`research\` → Tavily` |
| 24 | `Provider: Perplexity \`search\` → Tavily` | `Provider: Fireplexity \`search\` → Tavily` |
| 45 | `Provider: Perplexity \`research\`` | `Provider: Fireplexity \`research\`` |
| 57 | `Provider: Perplexity \`research\`` | `Provider: Fireplexity \`research\`` |
| 66 | `Provider: Perplexity \`reason\`` | `Provider: Fireplexity \`reason\`` |
| 77 | `Provider: Perplexity \`reason\`` | `Provider: Fireplexity \`reason\`` |
| 86 | `Provider: Perplexity \`research\` → Firecrawl` | `Provider: Fireplexity \`research\` → Firecrawl` |
| 94 | `Provider: Perplexity \`research\`` | `Provider: Fireplexity \`research\`` |
| 104 | `Provider: Perplexity \`ask\` (fast factual lookup)` | `Provider: Fireplexity \`ask\` (fast factual lookup)` |

- [ ] **Step 2: Verify**

Run: `grep -in perplexity plugins/premium-core/references/research-prompts.md`

Expected: No matches.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/references/research-prompts.md
git commit -m "docs(premium-core): update research prompt templates to use fireplexity provider"
```

---

### Task 5: Final verification sweep

- [ ] **Step 1: Grep entire repo for `perplexity_` tool name references**

Run: `grep -rn 'perplexity_search\|perplexity_ask\|perplexity_research\|perplexity_reason' plugins/ --include='*.md'`

Expected: No matches in any active skill or reference doc. (Archived docs in `docs/plans/` are historical and don't need updating.)

- [ ] **Step 2: Grep for loose "Perplexity" mentions in active plugins**

Run: `grep -rn 'Perplexity' plugins/ --include='*.md' --include='*.json' | grep -v 'fallback\|or Perplexity'`

Expected: No unqualified Perplexity references outside of explicit fallback context.

- [ ] **Step 3: Verify SKILL.md hasn't been broken**

Run: `find plugins -name 'SKILL.md' -exec head -5 {} + | grep -B1 'description:'`

Spot-check that frontmatter is intact for modified skills.
