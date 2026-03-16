# Firecrawl Research Reference

Reference for orchestrator skills that need live web research during execution.

## When to Use

Use firecrawl agent research when the orchestrator needs to personalize recommendations based on:
- The user's specific app category and competitors
- Current design trends in their market
- Architecture patterns for their specific use case
- Pricing and monetization data from competitors

## Available Methods

### 1. Shell Script (for bash tool invocation)

```bash
# Design system research for personalization
./scripts/firecrawl-agent.sh \
  --prompt "Research design patterns for ${APP_CATEGORY} apps similar to ${APP_NAME}" \
  --schema scripts/schemas/design-system-research.json \
  --output /tmp/design-research.json \
  --max-credits 200

# Competitor analysis
./scripts/firecrawl-agent.sh \
  --prompt "Analyze top competitors to ${APP_NAME} in the ${APP_CATEGORY} space" \
  --schema scripts/schemas/competitor-analysis.json \
  --output /tmp/competitor-research.json

# Refactoring best practices
./scripts/firecrawl-agent.sh \
  --prompt "Find ${FRAMEWORK} architecture best practices for ${USE_CASE}" \
  --schema scripts/schemas/refactoring-research.json \
  --output /tmp/refactoring-research.json
```

### 2. Firecrawl MCP (if firecrawl MCP server is configured)

Use `firecrawl_agent` MCP tool directly with the same prompts and schemas.

### 3. Direct curl (inline, no script dependency)

```bash
# Create agent job
AGENT_ID=$(curl -sS -X POST "https://api.firecrawl.dev/v2/agent" \
  -H "Authorization: Bearer $FIRECRAWL_API_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"prompt\": \"$PROMPT\", \"model\": \"spark-1-mini\", \"maxCredits\": 100}" \
  | jq -r '.id // .agentId')

# Poll until done
while true; do
  RESULT=$(curl -sS "https://api.firecrawl.dev/v2/agent/$AGENT_ID" \
    -H "Authorization: Bearer $FIRECRAWL_API_KEY")
  STATUS=$(echo "$RESULT" | jq -r '.status')
  [[ "$STATUS" == "done" || "$STATUS" == "completed" ]] && break
  [[ "$STATUS" == "failed" ]] && { echo "$RESULT" | jq .; exit 1; }
  sleep 5
done
echo "$RESULT" | jq '.data // .result'
```

## Integration Points by Orchestrator Phase

### Phase 0 — Audit & Discovery
**Goal:** Understand the user's market before auditing their code.

```
Prompt: "Research the {category} app market. Find the top 5 apps, their key
features, design quality, pricing models, and what users complain about.
The app being audited is '{app_name}' which {app_description}."
Schema: competitor-analysis.json
```

**How the orchestrator uses this:** The audit report includes competitive context —
"Your app lacks X, which 4/5 competitors offer" or "Your pricing is below market
average of $Y/month."

### Phase 2 — Architecture
**Goal:** Find architecture patterns specific to this app's domain.

```
Prompt: "Find current best practices for {framework} {app_type} apps.
Focus on architecture patterns, common mistakes in AI-generated code,
and what breaks at scale for apps like {app_description}."
Schema: refactoring-research.json
```

**How the orchestrator uses this:** Informs architecture decisions — "Industry
standard for {category} apps is {pattern}, your current approach will break at
{threshold}."

### Phase 3 — Design System
**Goal:** Research what "premium" looks like in this specific category.

```
Prompt: "Analyze the visual design of top {category} apps. Extract color
palettes, typography, spacing, animations, and what makes each app feel
premium. Focus on {competitor_urls} if available."
Schema: design-system-research.json
```

**How the orchestrator uses this:** Design token selection — choose colors, fonts,
and component styles informed by what works in the user's market, not generic defaults.

### Phase 3.5 — Growth & Conversion
**Goal:** Research monetization patterns in the user's category.

```
Prompt: "Research paywall and onboarding patterns for {category} apps in the
{price_range} range. Find: paywall designs that convert, onboarding flow
patterns, trial vs freemium data, and pricing psychology."
Schema: competitor-analysis.json (reuse, focus on pricing/monetization fields)
```

**How the orchestrator uses this:** Paywall and onboarding recommendations are
backed by real competitor data, not generic best practices.

## Error Handling

The script exits non-zero on:
- Missing `FIRECRAWL_API_KEY`
- Agent creation failure (API error)
- Agent job failure (research failed)
- Timeout (default 10 minutes)

On timeout, the agent ID is printed so you can re-check later with `--status`.

Orchestrators should treat research failure as non-fatal — fall back to static
reference docs in `references/` if firecrawl is unavailable.
