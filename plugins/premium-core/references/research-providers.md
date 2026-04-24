# Research Providers Reference

## Provider Capabilities

| Provider | MCP Tools | Best For | Speed | Structured Output |
|----------|-----------|----------|-------|-------------------|
| **NotebookLM** | `notebooklm__ask_question`, `notebooklm__search_notebooks`, `notebooklm__list_notebooks`, `notebooklm__select_notebook`, `notebooklm__add_notebook` | Curated library/framework docs, internal knowledge bases, zero-hallucination Q&A grounded in your own sources | Medium (5-30s) | Citations |
| **Firecrawl Agent** | `firecrawl_agent`, or `${CLAUDE_PLUGIN_ROOT}/scripts/firecrawl-agent.sh` | Deep site analysis, design teardowns, multi-page extraction | Slow (30-120s) | Yes (JSON schema) |
| **Fireplexity** | `fireplexity_search`, `fireplexity_ask`, `fireplexity_research`, `fireplexity_reason` | Facts, pricing, market data, recent news, reasoning (Firecrawl-powered, structured output) | Medium (5-60s) | Citations + JSON schema |
| **Perplexity** *(fallback)* | `perplexity_search`, `perplexity_ask`, `perplexity_research`, `perplexity_reason` | Same as Fireplexity — use when Fireplexity unavailable | Fast-Medium (2-30s) | Citations, not schema |
| **Tavily** | Tavily MCP tools | Broad web search, competitor discovery, market scans | Medium (5-15s) | Search results |

## Provider Selection Matrix

| Query Type | Preferred | Fallback 1 | Fallback 2 |
|-----------|-----------|------------|------------|
| Library / framework documentation Q&A | NotebookLM (if notebook exists) | context7 MCP | Fireplexity `ask` |
| Internal / proprietary docs (design systems, API reference) | NotebookLM | Firecrawl `scrape` | Static references |
| Deep framework research during coding | NotebookLM (if notebook exists) | Fireplexity `research` | Tavily |
| Broad market scan / top competitors | Fireplexity `research` | Tavily | Static references |
| Specific site design teardown | Firecrawl `agent` | — | Manual review |
| Pricing data / market benchmarks | Fireplexity `reason` | Tavily | Static references |
| Latest framework versions | Fireplexity `ask` | context7 MCP | Web search |
| Architecture best practices | Fireplexity `research` | NotebookLM (if notebook exists) | Tavily |
| Competitor onboarding flow analysis | Firecrawl `agent` | Fireplexity `research` | — |
| App Store / Play Store data | Fireplexity `search` | Tavily | — |

## Provider Detection

Check which providers are available before routing:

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

## Graceful Degradation

```
All providers → Route by query type (use matrix above)
NotebookLM only → Use for framework/library Q&A; no fallback for live web data
Fireplexity only → Use for everything (structured output with citations)
Perplexity only → Use for everything (fast but unstructured)
Firecrawl only → Use for everything (slower but structured)
Tavily only → Use for everything (broad search)
None → Fall back to static references/ in platform plugins
```

**NotebookLM-specific notes:**
- Requires a one-time Google login (say "Log me in to NotebookLM" in chat).
- Only useful when a notebook exists for the relevant domain. The `research` tool auto-prepends a `search_notebooks` step — if no match, silently fall back to Fireplexity (or Perplexity if Fireplexity unavailable).
- For framework-heavy projects, add key documentation notebooks first: `"Add https://notebooklm.google.com/notebook/<id> to library tagged 'framework, ios, swiftdata'"`.
- Zero hallucinations — NotebookLM refuses to answer if the info isn't in your uploaded sources.

When falling back to static references, state explicitly: "No research providers available. Using static reference docs — recommendations will be generic, not personalized to your market."

## Firecrawl Agent Script

Location: `${CLAUDE_PLUGIN_ROOT}/scripts/firecrawl-agent.sh`

```bash
# With schema (structured output)
./scripts/firecrawl-agent.sh \
  --prompt "Analyze headspace.com design system" \
  --schema scripts/schemas/design-system-research.json \
  --output /tmp/design-research.json \
  --max-credits 200

# Without schema (freeform)
./scripts/firecrawl-agent.sh \
  --prompt "Find top 5 meditation app competitors" \
  --output /tmp/competitors.json

# Check running job
./scripts/firecrawl-agent.sh --status <agent-id>
```

Requires: `FIRECRAWL_API_KEY` env var, `jq` installed.

## Available Schemas

| Schema | File | Use Case |
|--------|------|----------|
| Design System Research | `scripts/schemas/design-system-research.json` | App design patterns, colors, typography, premium indicators, monetization |
| Competitor Analysis | `scripts/schemas/competitor-analysis.json` | Competitors, pricing, features, strengths/weaknesses, market gaps |
| Refactoring Research | `scripts/schemas/refactoring-research.json` | Architecture patterns, tech debt patterns, scaling concerns, best practices |

## Research Persistence

Save all results to `.premium/research/` in the target project:

```
.premium/research/
├── competitors.json          # Competitor analysis
├── design-inspiration.json   # Design system teardowns
└── market-context.json       # Pricing, trends, gaps
```

Create `.premium/` and add to `.gitignore` if it doesn't exist.
