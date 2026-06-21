# Research

parallel-cli-powered research for premium orchestrator skills. Gathers market intelligence, competitor analysis, design inspiration, and architecture patterns to personalize recommendations.

> **Prerequisite:** parallel-cli must be installed and authenticated.
> Install: `npm i -g parallel-cli` (or `pipx install parallel-cli`). Auth: run `parallel-cli login`
> (device OAuth) or set `PARALLEL_API_KEY`. Verify with `parallel-cli auth`.

## Step 1: Gather App Context

If not already known, ask:
1. **App name** — what's the product called?
2. **Category** — what space is it in? (wellness, fitness, productivity, social, etc.)
3. **Description** — one sentence: what does it do?
4. **Platform** — detect from project files (iOS, Android, Next.js, Astro)

If `.premium/research/` already exists with recent results, ask: "Previous research found. Re-run or use existing?"

## Step 2: Verify parallel-cli

Confirm the provider is ready:

1. `command -v parallel-cli` — installed
2. `parallel-cli auth` — authenticated (via `parallel-cli login` or `PARALLEL_API_KEY`)

If unavailable: "parallel-cli not available. Using static reference docs — recommendations will be generic, not personalized to your market." Then skip to Step 5.

## Step 3: Classify Query + Route

Determine what type of research is needed (from user request or calling verb's context):

| Query Type | Command | Schema |
|-----------|---------|--------|
| Broad market scan | `research run "<q>" -o <name>` | `competitor-analysis.json` |
| Specific site teardown | `research run "<teardown prompt + fields>" -o <name>` | `design-system-research.json` |
| Pricing / benchmarks | `research run --text "<q>" -o <name>` | `competitor-analysis.json` |
| Framework versions | `search "<q>" --after-date YYYY-MM-DD` | — |
| Architecture patterns | `research run "<q>" -o <name>` | `refactoring-research.json` |
| Competitor onboarding | `extract <url>` (known pages) or `research run` | `design-system-research.json` |

See `references/research-providers.md` for the full command reference.

Build prompts from `references/research-prompts.md` templates, filling in app context variables.

## Step 4: Execute Research

Run queries with parallel-cli. For comprehensive research (called from `full`), run multiple queries in parallel:

1. **Market scan** — broad competitor identification
2. **Design teardown** — top 2-3 competitor sites/apps
3. **Architecture patterns** — framework-specific best practices

For targeted research (user invoked directly), run only what was asked.

### Using the parallel-research.sh wrapper

Inject a schema as an output-shape hint and write results to `.premium/research/`:

```bash
${CLAUDE_PLUGIN_ROOT}/scripts/parallel-research.sh \
  --prompt "{constructed prompt}" \
  --schema ${CLAUDE_PLUGIN_ROOT}/scripts/schemas/{schema}.json \
  --output .premium/research/{output-name} \
  --processor pro
```

### Calling parallel-cli directly

Pick the command by what you need:
- `parallel-cli search "<q>"` — quick facts, finding URLs, recent news, versions (flags: `--mode advanced`, `--include-domains`, `--exclude-domains`, `--after-date YYYY-MM-DD`, `--max-results N`).
- `parallel-cli research run "<q>" -o <name>` — deep multi-source investigation (structured JSON). Add `--text` for a cited markdown report; `--processor pro` (deeper) or `ultra` (max depth).
- `parallel-cli extract <url>` (or `fetch <url>`) — clean markdown of a known page.
- `parallel-cli findall "<entities to discover>"` — discover a set of competitors/pages.

For reasoning-style answers, use `parallel-cli research run --text "<q>" --text-description "step-by-step reasoning"`.

## Step 5: Save Results

Create `.premium/` directory if it doesn't exist. Add to `.gitignore`.

parallel-cli saves to `./parallel-research/<run_id>` by default; pass `-o .premium/research/<name>` to keep the project convention. Results:
```
.premium/research/
├── competitors.json          # Competitor analysis
├── design-inspiration.json   # Design teardowns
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
