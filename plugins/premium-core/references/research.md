# Research

Multi-provider research router for premium orchestrator skills. Gathers market intelligence, competitor analysis, design inspiration, and architecture patterns to personalize recommendations.

## Step 1: Gather App Context

If not already known, ask:
1. **App name** — what's the product called?
2. **Category** — what space is it in? (wellness, fitness, productivity, social, etc.)
3. **Description** — one sentence: what does it do?
4. **Platform** — detect from project files (iOS, Android, Next.js, Astro)

If `.premium/research/` already exists with recent results, ask: "Previous research found. Re-run or use existing?"

## Step 2: Detect Available Providers

Check which research tools are accessible:

1. **Firecrawl** — look for `firecrawl_agent` MCP tool, or check `$FIRECRAWL_API_KEY` for script fallback
2. **Fireplexity** — look for `fireplexity_search`, `fireplexity_research`, `fireplexity_reason`, `fireplexity_ask` MCP tools (install the `fireplexity` plugin if missing)
3. **Perplexity** *(optional fallback, not bundled in premium-core)* — look for `perplexity_search`, `perplexity_research`, `perplexity_reason`, `perplexity_ask` MCP tools (add `@perplexity-ai/mcp-server` manually, or use the `fireplexity` plugin)
4. **Tavily** — look for tavily MCP tools

If none available: "No research providers available. Using static reference docs — recommendations will be generic, not personalized to your market." Then skip to Step 5.

## Step 3: Classify Query + Route

Determine what type of research is needed (from user request or calling verb's context):

| Query Type | Route To | Schema |
|-----------|----------|--------|
| Broad market scan | Fireplexity `research` → Tavily | `competitor-analysis.json` |
| Specific site teardown | Firecrawl `agent` | `design-system-research.json` |
| Pricing / benchmarks | Fireplexity `reason` → Tavily | `competitor-analysis.json` |
| Framework versions | Fireplexity `ask` | — |
| Architecture patterns | Fireplexity `research` | `refactoring-research.json` |
| Competitor onboarding | Firecrawl `agent` → Fireplexity | `design-system-research.json` |

See `references/research-providers.md` for full routing matrix.

Build prompts from `references/research-prompts.md` templates, filling in app context variables.

## Step 4: Execute Research

Run queries using the selected provider(s). For comprehensive research (called from `full`), run multiple queries in parallel:

1. **Market scan** — broad competitor identification
2. **Design teardown** — top 2-3 competitor sites/apps (if Firecrawl available)
3. **Architecture patterns** — framework-specific best practices

For targeted research (user invoked directly), run only what was asked.

### Using Firecrawl Agent Script

If MCP not available but `$FIRECRAWL_API_KEY` is set:
```bash
${CLAUDE_PLUGIN_ROOT}/scripts/firecrawl-agent.sh \
  --prompt "{constructed prompt}" \
  --schema ${CLAUDE_PLUGIN_ROOT}/scripts/schemas/{schema}.json \
  --output .premium/research/{output-name}.json \
  --max-credits 200
```

### Using Fireplexity MCP

Use the appropriate Fireplexity tool based on query complexity:
- `fireplexity_ask` — quick factual lookups (versions, simple questions)
- `fireplexity_search` — finding URLs, recent news, specific facts
- `fireplexity_research` — deep multi-source investigation (use for market scans)
- `fireplexity_reason` — complex analysis requiring logic (pricing strategy, architecture decisions)

If Fireplexity is unavailable, fall back to the equivalent `perplexity_*` tools if the user has added Perplexity MCP (or install the `fireplexity` plugin).

### Using Tavily MCP

Use as broad search fallback when Fireplexity and Perplexity are both unavailable.

## Step 5: Save Results

Create `.premium/` directory if it doesn't exist. Add to `.gitignore`.

Save results to:
```
.premium/research/
├── competitors.json          # Competitor analysis
├── design-inspiration.json   # Design teardowns (if Firecrawl ran)
└── market-context.json       # Pricing, trends, market gaps
```

## Step 6: Present Summary

Summarize key findings:
- **Top competitors** — names, strengths, weaknesses
- **Design patterns** — what premium looks like in this category
- **Pricing landscape** — typical price points, models
- **Market gaps** — underserved needs the user's app could fill
- **Architecture insights** — what patterns are standard for this category

These findings will be consumed by downstream verbs (init, create, refactor, growth) to personalize their recommendations.
