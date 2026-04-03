# Premium Core Plugin Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the `premium-core` plugin with shared research, growth, humanize, and audit skills that all platform orchestrators depend on.

**Architecture:** New plugin at `plugins/premium-core/` with 4 skills, reference docs, and the firecrawl agent script (moved from repo root). Each skill follows the detect → plan → execute pattern. Research skill routes across Firecrawl, Perplexity, and Tavily providers.

**Tech Stack:** Claude Code plugin system (SKILL.md frontmatter), bash (firecrawl script), JSON schemas, markdown references.

**Design doc:** `docs/plans/2026-03-16-orchestrator-sub-skills-design.md`

---

## File Structure

```
plugins/premium-core/
├── .claude-plugin/
│   └── plugin.json                    # Plugin manifest with name, description, keywords
├── skills/
│   ├── research/
│   │   └── SKILL.md                   # Multi-provider research router
│   ├── growth/
│   │   └── SKILL.md                   # CRO sequence orchestrator
│   ├── humanize/
│   │   └── SKILL.md                   # Copy audit + humanizer invocation
│   └── audit/
│       └── SKILL.md                   # Cross-platform audit checklist
├── references/
│   ├── research-providers.md          # Provider capabilities, selection logic, schemas
│   ├── research-prompts.md            # Prompt templates by verb + area
│   └── audit-checklist.md             # Shared audit criteria
└── scripts/
    ├── firecrawl-agent.sh             # Moved from scripts/ at repo root
    └── schemas/
        ├── design-system-research.json
        ├── competitor-analysis.json
        └── refactoring-research.json
```

---

## Chunk 1: Plugin Scaffolding + Marketplace Registration

### Task 1: Create plugin.json

**Files:**
- Create: `plugins/premium-core/.claude-plugin/plugin.json`

- [ ] **Step 1: Create the plugin manifest**

```json
{
  "name": "premium-core",
  "description": "Shared research, growth, and audit skills for premium orchestrator plugins. Multi-provider web research (Firecrawl, Perplexity, Tavily), CRO growth sequence, copy humanization, and cross-platform audit.",
  "version": "1.0.0",
  "author": {
    "name": "feeling-mindful",
    "url": "https://github.com/feeling-mindful"
  },
  "homepage": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "repository": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "keywords": [
    "research", "firecrawl", "perplexity", "tavily",
    "growth", "cro", "marketing", "humanizer",
    "audit", "premium", "orchestrator", "shared"
  ],
  "license": "MIT"
}
```

- [ ] **Step 2: Verify plugin.json is valid JSON**

Run: `cat plugins/premium-core/.claude-plugin/plugin.json | jq .`
Expected: Pretty-printed JSON, no errors.

### Task 2: Register in marketplace.json

**Files:**
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Add premium-core to the plugins array**

Add after the `font-tools` entry (before `premium-ios`):
```json
{
  "name": "premium-core",
  "source": "./plugins/premium-core",
  "description": "Shared research, growth, and audit skills for premium orchestrator plugins — multi-provider web research, CRO sequences, copy humanization, cross-platform audits",
  "version": "1.0.0",
  "category": "premium",
  "keywords": ["research", "firecrawl", "perplexity", "growth", "cro", "audit", "shared"]
}
```

- [ ] **Step 2: Verify marketplace.json is valid**

Run: `cat .claude-plugin/marketplace.json | jq '.plugins[].name'`
Expected: List of all plugin names including `premium-core`.

### Task 3: Move firecrawl scripts to premium-core

**Files:**
- Move: `scripts/firecrawl-agent.sh` → `plugins/premium-core/scripts/firecrawl-agent.sh`
- Move: `scripts/schemas/` → `plugins/premium-core/scripts/schemas/`
- Delete: `scripts/README.md`, `scripts/firecrawl-research.md` (content moves to references)

- [ ] **Step 1: Move files**

```bash
mkdir -p plugins/premium-core/scripts/schemas
mv scripts/firecrawl-agent.sh plugins/premium-core/scripts/
mv scripts/schemas/* plugins/premium-core/scripts/schemas/
rm -r scripts/
```

- [ ] **Step 2: Verify script is executable and syntax-valid**

```bash
ls -la plugins/premium-core/scripts/firecrawl-agent.sh
bash -n plugins/premium-core/scripts/firecrawl-agent.sh
```

Expected: `-rwxr-xr-x` permissions, no syntax errors.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/.claude-plugin/plugin.json .claude-plugin/marketplace.json plugins/premium-core/scripts/
git add -u scripts/  # stage deletions
git commit -m "feat: scaffold premium-core plugin and move firecrawl scripts"
```

---

## Chunk 2: Research Skill + References

### Task 4: Create research-providers.md reference

**Files:**
- Create: `plugins/premium-core/references/research-providers.md`

- [ ] **Step 1: Write the provider reference**

This doc defines provider capabilities, selection logic, and available schemas. Content consolidates from `scripts/README.md` and `scripts/firecrawl-research.md` (which are being deleted) plus the new Perplexity and Tavily provider docs.

The reference should contain:
- Provider table (Firecrawl, Perplexity, Tavily) with tools, best-for, fallbacks
- Provider selection matrix (query type → preferred provider)
- Graceful degradation rules
- Schema descriptions (design-system-research, competitor-analysis, refactoring-research)
- Firecrawl agent script usage (now at `${CLAUDE_PLUGIN_ROOT}/scripts/firecrawl-agent.sh`)

- [ ] **Step 2: Verify file is under 200 lines**

Run: `wc -l plugins/premium-core/references/research-providers.md`
Expected: Under 200 lines.

### Task 5: Create research-prompts.md reference

**Files:**
- Create: `plugins/premium-core/references/research-prompts.md`

- [ ] **Step 1: Write prompt templates**

Prompt templates organized by verb and area. Each template has:
- Template string with `{PLACEHOLDER}` variables
- Which schema to use
- Which provider to prefer
- How the result feeds into the verb's decisions

Sections:
- Discovery prompts (broad market scan, competitor identification)
- Design system prompts (site teardowns, color/typography analysis)
- Architecture prompts (framework best practices, scaling patterns)
- Growth prompts (pricing benchmarks, onboarding patterns, conversion data)
- Audit prompts (current standards to audit against)

- [ ] **Step 2: Verify file is under 200 lines**

Run: `wc -l plugins/premium-core/references/research-prompts.md`

### Task 6: Create the research SKILL.md

**Files:**
- Create: `plugins/premium-core/skills/research/SKILL.md`

- [ ] **Step 1: Write the research router skill**

Frontmatter:
```yaml
---
name: research
description: Use when you need to research an app's market, competitors, design patterns, or architecture. Routes across Firecrawl, Perplexity, and Tavily providers based on query type. Triggers on 'research competitors', 'analyze market', 'design inspiration', 'what do competitors charge'
---
```

Body structure:
1. **Provider detection** — check which MCP tools are available (firecrawl_agent, perplexity_search, perplexity_research, perplexity_reason, tavily tools)
2. **Query classification** — determine query type from user's request or calling verb's context
3. **Provider routing** — select provider per `references/research-providers.md` matrix
4. **Execution** — run the query with appropriate schema from `scripts/schemas/`
5. **Persistence** — save results to `.premium/research/` in the target project
6. **Fallback** — if no providers available, state what static references to use instead

The skill should reference `references/research-providers.md` for provider details and `references/research-prompts.md` for prompt templates.

- [ ] **Step 2: Verify SKILL.md frontmatter is valid**

Check: `name` and `description` fields present, description starts with "Use when", total frontmatter under 1024 chars.

- [ ] **Step 3: Verify SKILL.md is under 300 lines**

Run: `wc -l plugins/premium-core/skills/research/SKILL.md`

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/references/research-providers.md plugins/premium-core/references/research-prompts.md plugins/premium-core/skills/research/
git commit -m "feat(premium-core): add research skill with multi-provider routing"
```

---

## Chunk 3: Growth Skill

### Task 7: Create the growth SKILL.md

**Files:**
- Create: `plugins/premium-core/skills/growth/SKILL.md`

- [ ] **Step 1: Write the growth CRO sequence skill**

Frontmatter:
```yaml
---
name: growth
description: Use when optimizing an app for growth and conversion. Orchestrates marketing-skills in sequence — product positioning, onboarding CRO, signup flow, paywall, pricing, churn prevention, referral, A/B testing, launch strategy. Triggers on 'optimize conversion', 'growth strategy', 'CRO', 'paywall optimization'
---
```

Body structure:
1. **Detection** — check which marketing-skills outputs already exist in the project:
   - `.agents/product-marketing-context.md` or similar positioning doc
   - Onboarding flow implementation
   - Paywall/upgrade flow
   - Pricing configuration
   - Churn prevention flows (cancel flow, exit survey)
   - Referral system
   - A/B test configuration
   - Launch plan doc
2. **Present status** — show which CRO steps are done (✓), which need work (⚠), which are missing (✗)
3. **Sequence execution** — invoke marketing-skills in order, skipping completed ones:
   - `product-marketing-context` → `onboarding-cro` → `signup-flow-cro` → `paywall-upgrade-cro` → `pricing-strategy` → `churn-prevention` → `referral-program` → `ab-test-setup` → `launch-strategy`
4. **Research integration** — if `.premium/research/competitors.json` exists, feed competitor pricing and onboarding data into each skill's context
5. **Post-sequence** — invoke `humanize` on all generated copy

Extract this content from the duplicated Phase 3.5 sections in all four orchestrator SKILL.md files. The iOS version (lines 206-281 of premium-ios SKILL.md) is the most detailed.

- [ ] **Step 2: Verify under 300 lines, frontmatter under 1024 chars**

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/skills/growth/
git commit -m "feat(premium-core): add growth CRO sequence skill"
```

---

## Chunk 4: Humanize + Audit Skills

### Task 8: Create the humanize SKILL.md

**Files:**
- Create: `plugins/premium-core/skills/humanize/SKILL.md`

- [ ] **Step 1: Write the humanize skill**

Frontmatter:
```yaml
---
name: humanize
description: Use when auditing and rewriting app copy to remove AI writing patterns. Scans all user-facing text, invokes humanizer skill, and verifies results. Triggers on 'humanize copy', 'fix AI writing', 'make copy sound natural', 'remove AI-isms'
---
```

Body structure:
1. **Detection** — scan for user-facing text across the project:
   - iOS: SwiftUI `Text()` literals, `.strings` files, `.stringsdict`
   - Android: `strings.xml`, Compose `Text()` literals
   - Web: JSX text content, i18n JSON files, markdown content
   - Cross-platform: App Store / Play Store descriptions, README
2. **AI-ism scan** — look for common AI writing patterns (the humanizer skill defines 24 categories)
3. **Report** — present count and examples of detected AI-isms
4. **Execute** — invoke `humanizer` skill on flagged content
5. **Verify** — re-scan to confirm AI-isms resolved

- [ ] **Step 2: Verify under 300 lines**

### Task 9: Create audit-checklist.md reference

**Files:**
- Create: `plugins/premium-core/references/audit-checklist.md`

- [ ] **Step 1: Write the cross-platform audit checklist**

Sections:
- **Accessibility** — VoiceOver/TalkBack, Dynamic Type, color contrast, touch targets
- **Security** — hardcoded secrets, env var audit, auth configuration, transport security
- **Performance** — bundle size, lazy loading, memory management, caching
- **Copy quality** — AI-ism count, tone consistency, error message helpfulness
- **SEO** (web only) — metadata, OG images, sitemap, structured data
- **Monetization** — billing integration verified, restore purchases, receipt validation

Each item has: check description, how to verify (command or inspection), pass/fail criteria.

- [ ] **Step 2: Verify under 200 lines**

### Task 10: Create the audit SKILL.md

**Files:**
- Create: `plugins/premium-core/skills/audit/SKILL.md`

- [ ] **Step 1: Write the cross-platform audit skill**

Frontmatter:
```yaml
---
name: audit
description: Use when running a cross-platform quality audit on accessibility, security, performance, and copy quality. Can target specific areas or run full audit. Triggers on 'audit app', 'check quality', 'pre-launch checklist', 'accessibility audit', 'security review'
---
```

Body structure:
1. **Area targeting** — if user specifies an area (e.g., "audit security"), run only that section. Otherwise run all.
2. **Platform detection** — detect iOS, Android, Next.js, or Astro project to adjust checks
3. **Run checklist** — execute checks from `references/audit-checklist.md`
4. **Research comparison** — if `.premium/research/` exists, compare against competitor standards
5. **Report** — present results as ✓ passing / ⚠ warning / ✗ failing per area with specific findings
6. **Recommendations** — for each failing item, suggest which platform verb to run (e.g., "Run `/premium-ios refactor` to fix architecture issues")

- [ ] **Step 2: Verify under 300 lines**

- [ ] **Step 3: Commit both skills**

```bash
git add plugins/premium-core/skills/humanize/ plugins/premium-core/skills/audit/ plugins/premium-core/references/audit-checklist.md
git commit -m "feat(premium-core): add humanize and audit skills"
```

---

## Chunk 5: Cleanup + Validation

### Task 11: Validate complete plugin structure

- [ ] **Step 1: Verify all required files exist**

```bash
find plugins/premium-core -name "plugin.json" -path "*/.claude-plugin/*"
find plugins/premium-core -name "SKILL.md"
ls plugins/premium-core/references/
ls plugins/premium-core/scripts/
```

Expected:
- 1 plugin.json
- 4 SKILL.md files (research, growth, humanize, audit)
- 3 reference files (research-providers.md, research-prompts.md, audit-checklist.md)
- firecrawl-agent.sh + 3 JSON schemas

- [ ] **Step 2: Verify all SKILL.md files have valid frontmatter**

For each SKILL.md, check:
- Has `name` and `description` fields
- `description` starts with "Use when"
- Total frontmatter under 1024 chars
- Body under 300 lines

- [ ] **Step 3: Verify marketplace.json lists premium-core**

```bash
cat .claude-plugin/marketplace.json | jq '.plugins[] | select(.name == "premium-core")'
```

Expected: Returns the premium-core entry.

- [ ] **Step 4: Verify scripts/ directory at repo root is removed**

```bash
ls scripts/ 2>/dev/null && echo "ERROR: scripts/ still exists at repo root" || echo "OK: cleaned up"
```

- [ ] **Step 5: Final commit if any cleanup needed**

```bash
git status
# Stage and commit any remaining changes
```
