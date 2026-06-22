# parallel-cli Research Reference

parallel-cli is the single research/scrape provider for premium orchestrator skills.
It is a CLI tool (run via shell), not an MCP server.

> **Prerequisite:** parallel-cli must be installed and authenticated.
> Install: `npm i -g parallel-cli` (or `pipx install parallel-cli`). Auth: run `parallel-cli login`
> (device OAuth) or set `PARALLEL_API_KEY`. Verify with `parallel-cli auth`.

## Command Selection

One provider, four core commands. Route by what you need, not by which vendor:

| Need | Command |
|------|---------|
| Facts / quick lookups / recent news / find URLs | `parallel-cli search "<objective>"` |
| Deep, multi-source, cited investigation | `parallel-cli research run "<question>" -o <name>` |
| Clean markdown of a known page | `parallel-cli extract <url>` (or `parallel-cli fetch <url>`) |
| Discover a set of entities / pages | `parallel-cli findall "<entities to discover>"` |

Supporting commands: `monitor` (change monitoring), `enrich` (list/CSV enrichment).

### search flags

`--mode advanced`, `--include-domains`, `--exclude-domains`, `--after-date YYYY-MM-DD`, `--max-results N`.

### research run flags

- `-o <name>` — output name (structured JSON; default save path is `./parallel-research/<run_id>`).
- `--text` — emit a markdown report with citations (writes `<name>.md` alongside `<name>.json`).
- `--text-description "<shape>"` — describe the desired text output (e.g. `"step-by-step reasoning"`).
- `--processor pro` — deeper than the default `pro-fast`; `--processor ultra` for maximum depth.

## Query → Command Map

| Query Type | Command |
|-----------|---------|
| Library / framework documentation Q&A | context7 MCP (preferred), else `search` |
| Internal / proprietary docs (design systems, API reference) | `extract <url>` / `fetch <url>` |
| Deep framework research during coding | `research run "<q>" -o <name>` |
| Broad market scan / top competitors | `research run "<q>" -o <name>` (or `findall` to discover competitors) |
| Specific site design teardown | `research run "<teardown prompt incl. desired output fields>" -o <name>` |
| Pricing data / market benchmarks | `research run --text "<q>" -o <name>` |
| Latest framework versions | `search "<q>"` (with `--after-date`) |
| Architecture best practices | `research run "<q>" -o <name>` |
| Competitor onboarding flow analysis | `extract <url>` for known pages, else `research run` |
| App Store / Play Store data | `search "<q>"` |

## Availability

Check parallel-cli is ready before routing:

```
1. command -v parallel-cli   → installed
2. parallel-cli auth          → authenticated (via login or PARALLEL_API_KEY)
3. Not available → fall back to static references/ in platform plugins
```

When falling back to static references, state explicitly: "parallel-cli not available.
Using static reference docs — recommendations will be generic, not personalized to your market."

## parallel-research.sh Wrapper

A thin wrapper that injects a schema file as an output-shape hint and forwards to
`parallel-cli research run`.

Location: `${CLAUDE_PLUGIN_ROOT}/scripts/parallel-research.sh`

```bash
# With schema (output-shape hint)
./scripts/parallel-research.sh \
  --prompt "Analyze headspace.com design system" \
  --schema scripts/schemas/design-system-research.json \
  --output .premium/research/design-inspiration \
  --processor pro

# Without schema (freeform)
./scripts/parallel-research.sh \
  --prompt "Find top 5 meditation app competitors" \
  --output .premium/research/competitors
```

Requires: `parallel-cli` installed + authenticated, `jq` installed.

## Output-Shape Schemas

These JSON files describe the desired result shape. The wrapper injects them into the
research prompt as "Return data matching this JSON shape: ..." — they are hints, not a
strict validation contract.

| Schema | File | Use Case |
|--------|------|----------|
| Design System Research | `scripts/schemas/design-system-research.json` | App design patterns, colors, typography, premium indicators, monetization |
| Competitor Analysis | `scripts/schemas/competitor-analysis.json` | Competitors, pricing, features, strengths/weaknesses, market gaps |
| Refactoring Research | `scripts/schemas/refactoring-research.json` | Architecture patterns, tech debt patterns, scaling concerns, best practices |

## Research Persistence

parallel-cli saves to `./parallel-research/<run_id>` by default. To keep the project
convention, pass `-o .premium/research/<name>` (writes `<name>.json`, plus `<name>.md`
with `--text`):

```
.premium/research/
├── competitors.json          # Competitor analysis
├── design-inspiration.json   # Design system teardowns
└── market-context.json       # Pricing, trends, gaps
```

Create `.premium/` and add to `.gitignore` if it doesn't exist.
