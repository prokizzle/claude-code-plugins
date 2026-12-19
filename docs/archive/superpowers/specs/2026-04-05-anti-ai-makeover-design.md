# Anti-AI Quality Makeover — Design Spec

**Date:** 2026-04-05
**Status:** Approved
**Scope:** premium-core, premium-ios, premium-android, premium-web (React Native future)

## Philosophy

The "premium" promise: code produced through these plugins is indistinguishable from code written by an experienced human developer who cares about craft. Every audit area, every detection rule, every design system reference exists to enforce this. The anti-AI philosophy is not a feature — it is the identity of the premium plugins.

### The One Rule

Auto-fix everything unless it changes what the end user sees or does **and** no existing skill in the ecosystem has an opinion about it. If marketing-skills recommends a different onboarding flow, that's not a strategy fork — it's following the playbook. The only pause point is a novel product decision that no installed skill covers.

### Makeover Model

A single invocation scans the entire codebase, classifies every AI antipattern, auto-fixes everything it can, and surfaces only genuine novel decisions to the user. The output is a transformed codebase + a changelog + a short list of items needing human judgment (expected to be near-zero for most runs).

## Signal Sources

Three layers, each independently useful, progressively richer together.

### Layer 1: Native Pattern Detection (always available)

Grep-based rules, file scanning, string matching, AST-like analysis. Covers all 15 detection categories. No external dependencies.

### Layer 2: vibe-check-mcp (when available)

MCP server providing senior-engineer oversight signals. Covers architecture drift, complexity growth, and structural quality. Two options: `@pv-bhat/vibe-check-mcp` (npm, simpler) or `kesslerio/vibe-check-mcp` (GitHub, more features). Added to `premium-core/plugin.json` under `mcpServers` as an optional server — users who install either get enhanced signals automatically.

### Layer 3: Factory Droids (when available)

`droid` CLI providing deep quality signals — coverage analysis, complexity scoring, lint/format/compile checks, self-healing. Detected via PATH check. Custom Droid definitions scaffolded by `premium-core setup` for Factory subscribers.

### Graceful Degradation

```
All three available → Full premium analysis
Layer 1 + 2        → Strong analysis, missing deep coverage/complexity signals
Layer 1 only       → Solid native detection, note about enhanced sources
```

## Antipattern Taxonomy

### Universal Categories (shared base in premium-core)

These live in `premium-core/references/shared/anti-ai-detection-rules.md` and are referenced by all platform audits.

#### 1. Code Structure

**Detects:** Over-abstraction, premature generalization, one-time helpers/utilities, God classes, wrapper classes for single implementations, builder pattern for simple objects, factory classes for single instantiations.

**Auto-fix:** Remove unnecessary layers, inline single-use abstractions, flatten to simplest correct structure.

**Detection methods:** Function/class call-count analysis (flag called once), parameter complexity (flag over-parameterized helpers), class size analysis (flag >500 LOC), method count per class.

#### 2. Error Handling

**Detects:** Silent swallowing (`catch {}`, `catch { return nil }`), catch-all blocks (`catch(Exception)`), inappropriate fallbacks (returning defaults that hide failures), try-catch wrapping infallible operations.

**Auto-fix:** Replace with specific typed error handling, remove try-catch around infallible code, add proper recovery or propagation.

**Detection methods:** Empty catch block scan, generic exception type scan, ratio of try-catch to lines of code, return analysis on error paths.

#### 3. Architecture

**Detects:** Cargo-cult patterns (factory/singleton/observer without reason), unnecessary interfaces for single implementations, redundant layers (Repository → Service → Controller → DTO → Mapper for 3 endpoints), project style mismatch (ignoring existing DI/data patterns).

**Auto-fix:** Flatten to simplest correct architecture, remove unnecessary indirection, align with existing project patterns.

**Detection methods:** Pattern frequency analysis, interface-to-implementation ratio (flag 1:1), layer count analysis, convention comparison against project norms.

#### 4. Testing

**Detects:** Coverage theater (high coverage, shallow assertions), implementation-coupled tests (break on refactor), mock-everything (hiding integration failures), happy-path-only (no edge cases), snapshot overuse.

**Auto-fix:** Rewrite tests for behavior not implementation, add mutation-resistant assertions, replace excessive mocks with integration points, add edge case and error path tests.

**Detection methods:** Assertion density analysis, mock-to-real ratio, branch coverage gaps, mutation testing compatibility, snapshot size/change frequency.

#### 5. Security

**Detects:** Hardcoded credentials (API keys, passwords, tokens in source), SQL injection (string concatenation in queries), insecure defaults (missing CSRF, permissive CORS, no rate limiting), deprecated/vulnerable APIs.

**Auto-fix:** Move to secure storage/env vars, parameterize queries, enable security defaults, update to current APIs.

**Detection methods:** Regex patterns for credentials, string interpolation in query contexts, security header analysis, dependency vulnerability scanning.

**Source:** Arcanum sec-context research — AI code is 2.74x more likely to have XSS vulnerabilities.

#### 6. Performance

**Detects:** N+1 queries (database call per loop iteration), O(n^2) hiding (nested loops where O(n) exists), string concatenation in loops, unnecessary collection copies, blocking operations in async contexts.

**Auto-fix:** Batch queries, flatten to optimal algorithm, use builder/join patterns, eliminate unnecessary allocations, move to async.

**Detection methods:** Loop-in-query scan, nested loop analysis, string concat pattern in loops, allocation tracking, sync-in-async detection.

#### 7. Naming

**Detects:** Generic names (`handleClick`, `processData`, `utils.ts`, `helpers.ts`), Manager/Handler/Service suffix abuse, over-verbose names (`getUserByIdFromDatabaseAndReturnResult`), single-letter variables outside tight loops.

**Auto-fix:** Rename to domain-specific. `handleClick` on a checkout button becomes `submitOrder`. `DataService` becomes what it actually does.

**Detection methods:** Name pattern matching against known generic names, suffix frequency analysis, name length distribution.

#### 8. Comments

**Detects:** Obvious comments restating the code (`// increment counter`), AI disclaimer comments (`// This function handles...`), stale comments referencing removed code, over-documentation (JSDoc/KDoc on every private method), `// TODO: add error handling` without action.

**Auto-fix:** Remove obvious/restating/stale comments, remove AI disclaimers, keep only comments explaining *why* (not *what*).

**Detection methods:** Comment-to-code semantic similarity, comment-to-code ratio (flag >40%), TODO pattern scan, stale reference detection.

#### 9. Dependencies

**Detects:** Trivial packages (npm install for 3 lines of code), unused imports, version drift from training data (pinned to old versions), data model mismatches (accessing API properties that don't exist).

**Auto-fix:** Remove trivial packages and inline, remove unused imports, update to current versions, fix data model access to match actual schemas.

**Detection methods:** Package size/complexity ratio, import usage analysis, version age analysis, schema validation.

#### 10. Copy (existing — expanded)

**Detects:** All 24 AI-ism categories from the humanizer skill, plus app-specific strings (`Welcome to...`, `Discover the power of...`, `Unlock...`, redundant pairs like `Simple and easy`).

**Auto-fix:** Rewrite via humanizer pipeline. Scan platform-specific string locations (Swift `Text()`, `.strings`, Android `strings.xml`, JSX, i18n JSON, markdown).

**Detection methods:** Existing humanizer detection engine.

#### 11. Factory Droids Signals (when available)

**Detects:** Cyclomatic complexity, code coverage quality (not just percentage), lint violations, format drift, compile warnings, dependency graph issues.

**Auto-fix:** Execute `droid exec --auto high` with category-specific prompts. Parse structured JSON output. Merge with native findings, deduplicating overlaps.

**Detection methods:** Factory's built-in signal infrastructure (100s of quality signals).

### Platform Overlay Categories

These live in each platform plugin's `detection-rules.md` and extend the shared base.

#### iOS Overlay (premium-ios/references/detection-rules.md)

**12. SwiftUI Patterns**
- NavigationStack deeper than 2 levels when flat would work
- GeometryReader for responsive layout (should use layout containers)
- Identical `.sheet()` and `.fullScreenCover()` on every screen
- `@State` for shared state (should be `@Observable` model)
- Manual `onAppear`/`task` data loading instead of proper data flow

**13. iOS UI/UX — the "AI Demo App" Look**
- Card-ification: every content piece in a rounded-corner card
- Glass/Liquid Glass material on every surface
- Dashboard tiles on non-dashboard apps
- Hero header on ordinary screens
- Decorative empty states without clear first action
- Particles/confetti/glow as generic "premium dust"
- Custom icons replacing system SF Symbols when system is clearer
- Settings screens turned into card galleries
- Perfect symmetry with no organic asymmetry
- Inter/SF Pro everywhere with no typographic personality

**14. iOS Accessibility**
- Missing Dynamic Type support (hardcoded font sizes)
- VoiceOver labels missing or generic ("button", "image")
- Touch targets below 44x44pt
- Color-only status indicators
- Focus order following view hierarchy not logical flow

**15. Onboarding/Paywall/Pricing (delegates to marketing-skills)**
- Onboarding step count (marketing-skills: max 3)
- Paywall layout (marketing-skills: paywall-upgrade-cro recommendations)
- Pricing structure (marketing-skills: pricing-strategy recommendations)
- Auto-fix per CRO playbook — no approval needed

#### Android Overlay (premium-android/references/detection-rules.md)

**12. Compose Patterns**
- Recomposition triggers on every frame (unstable parameters)
- State hoisting violations (state in leaf composables)
- `remember {}` misuse (remembering across config changes)
- `LaunchedEffect` with wrong keys
- Side effects in composable scope

**13. Android UI/UX — the "AI Demo App" Look**
- Material purple/pink as the entire brand palette
- Uniform 4dp/8dp corners everywhere
- Every settings row turned into a card
- Faux dashboards and metric tiles
- Glow/confetti/shimmer/parallax as generic "premium"
- iOS-style frosted glass imitation on Compose screens
- Bottom navigation with 6+ items
- Same card layout on every screen

**14. Android Accessibility**
- Missing `contentDescription` on interactive elements
- Touch targets below 48dp
- Missing TalkBack traversal order
- Color-only status indicators
- No `semantics {}` blocks on custom components

**15. Onboarding/Paywall/Pricing (delegates to marketing-skills)**
- Same as iOS — auto-fix per CRO playbook

#### Web Overlay (premium-web/references/*/detection-rules.md)

**12. Framework Patterns (per framework)**
- Next.js: client components where server components would work, `use client` everywhere
- Astro: unnecessary client-side hydration, islands misuse
- React Router: missing loaders/actions, client-side fetching for route data
- All: prop drilling solved worse than the problem, state management overkill

**13. Web UI/UX — the "AI Demo App" Look**
- The SaaS template: Hero → Features Grid → Pricing → CTA (always that order)
- shadcn/ui stacked without customization
- Dark mode = inverted colors (no separate palette)
- Tailwind utility soup (`className` strings >100 chars)
- Magic numbers (`w-[237px]`) defeating the design system
- Copy-paste responsive: `md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`
- Inter/Figtree on every site
- Pastel gradients with no brand personality
- Missing loading/error/empty states
- `<div role="button">` instead of `<button>`

**14. Web Accessibility**
- ARIA theater (`aria-label` on decorative elements)
- Missing alt text or generic ("image")
- Focus management following DOM not logical flow
- Color-only status indicators
- Tab targets too small for touch

**15. Onboarding/Paywall/Pricing (delegates to marketing-skills)**
- Same playbook delegation pattern

#### React Native Overlay (future — premium-rn/references/detection-rules.md)

**12-15:** To be defined when React Native plugin is created. Will follow the same pattern — platform overlay extending shared base.

## Thinking-Graph Integration

Every makeover session creates a connected reasoning chain in the graph.

### During DETECT

Each finding becomes a typed `think()` node:
- `detection` — "N+1 query in UserRepository:47"
- `code_fact` — "Project uses Factory DI via @Injected"
- `tech_debt` — "3 cargo-cult singletons found, severity: medium"

### During CLASSIFY

Findings are connected via `relate()`:
- `violates` → design principles (SRP, DRY, KISS, YAGNI, SoC, DIP, OCP)
- `supports` → sibling findings (pattern clustering)
- `addresses` → prior `tech_debt` from past sessions (recurrence detection)

### During FIX

Each fix becomes a `decision` node:
- "Flattened 3-layer service to direct injection"
- `relates: addresses` → original detection
- `relates: depends_on` → marketing-skills recommendation (if playbook-fix)

### During LEARN

Persisted insights and patterns:
- `insight` — "This codebase over-abstracts auth flows" (cross-project)
- `pattern` — "AI agent generates factory pattern; project uses @Injected" (cross-project)
- `code_fact` — "Settings screen was card-ified, now uses grouped list" (project-local)

### Recurrence Detection

On subsequent runs, `recall()` finds prior findings. If the same antipattern reappeared:
1. Escalate severity
2. Add prevention note to the `pattern` node
3. Consider whether a project-level rule (CLAUDE.md, linter config) should be added to prevent future generation

### Cross-Project Learning

`learn()` with `crossProject: true` means patterns from iOS makeovers inform Android audits:
- "AI agents always card-ify settings screens" → check in every platform audit
- "catch-all error handling in network layers" → prioritize network code scanning

## Reasoning Skill Restructure

### Current State

`premium-core/skills/reasoning/SKILL.md` is a standalone process skill — "how to use thinking-graph."

### New State

Becomes a router with sub-commands:

| Sub-command | Purpose |
|---|---|
| (default) | Standalone reasoning — unchanged from current behavior |
| `makeover` | Anti-AI quality makeover — full detect/fix pipeline |
| `diagnose` | Structured debugging with graph persistence |
| `decide` | Architecture decision with graph persistence |

### File Changes

| File | Change |
|---|---|
| `premium-core/skills/reasoning/SKILL.md` | Router dispatching to sub-commands via references |
| `premium-core/references/reasoning.md` | Current SKILL.md content moves here (standalone reasoning protocol) |
| `premium-core/references/makeover.md` | **New** — makeover orchestration: detect → classify → fix → verify → learn → report |
| `premium-core/references/shared/anti-ai-detection-rules.md` | **New** — universal antipattern taxonomy (categories 1-11) with detection methods and auto-fix behavior |
| `premium-core/references/shared/factory-integration.md` | **New** — Factory Droids `droid exec` prompts per category, output parsing, signal merging, `.factory/droids/` scaffolding |
| `premium-core/references/shared/vibe-check-integration.md` | **New** — vibe-check-mcp query patterns, signal interpretation, merging |
| `premium-core/references/audit-checklist.md` | **Updated** — add categories 1-11 as pass/fail criteria alongside existing areas |
| `premium-core/references/audit.md` | **Updated** — reference shared detection rules, updated output format |
| `premium-core/plugin.json` | **Updated** — add vibe-check-mcp to mcpServers (optional) |
| `premium-ios/references/detection-rules.md` | **Expanded** — add iOS overlay (categories 12-15), reference shared base |
| `premium-android/references/detection-rules.md` | **Expanded** — add Android overlay (categories 12-15), reference shared base |
| `premium-web/references/nextjs/detection-rules.md` | **Expanded** — add web overlay (categories 12-15) |
| `premium-web/references/astro/detection-rules.md` | **Expanded** — add web overlay (categories 12-15) |
| `premium-web/references/react-router/detection-rules.md` | **Expanded** — add web overlay (categories 12-15) |

### Makeover Orchestration Flow

```
/premium-core reasoning makeover

1. RECALL
   recall({ query: "anti-ai makeover", crossProject: true })
   recall({ type: "pattern", query: "AI antipattern" })
   → Retrieve prior findings, known patterns, past decisions

2. FRAME
   think({ thought: "Anti-AI quality makeover for [platform] project at [path]",
           type: "thought", thoughtNumber: 1 })

3. DETECT (parallel where independent)
   a. Native pattern detection — all 15 categories
      - Scan files per platform-specific locations
      - Each finding → think({ type: "detection" })
   b. vibe-check-mcp (if available)
      - Query architecture/drift/complexity signals
      - Each finding → think({ type: "detection", source: "vibe-check" })
   c. Factory Droids (if droid on PATH)
      - droid exec --auto high with audit prompts
      - Each finding → think({ type: "detection", source: "factory" })

4. RELATE
   - relate(finding, "violates", "?SRP") — connect to principles
   - relate(finding, "supports", sibling) — cluster related patterns
   - relate(finding, "addresses", priorTechDebt) — recurrence detection

5. CLASSIFY
   For each finding:
   a. Does a marketing-skills recommendation cover this? → playbook-fix
   b. Will it change user-facing behavior AND no skill has an opinion? → novel decision
   c. Everything else → auto-fix

6. FIX (parallel where independent)
   a. Auto-fix: execute fix, create decision node
   b. Playbook-fix: invoke relevant marketing skill, execute recommendation, create decision node
   c. Novel decision: collect into pause list

7. VERIFY
   Re-scan fixed areas. Each verified fix:
   - think({ type: "code_fact", thought: "Fix verified: [description]" })
   - relate(verification, "addresses", originalDetection)
   Flag regressions (fix introduced new antipattern).

8. LEARN
   - learn({ type: "pattern", content: "..." }) for recurring antipatterns
   - learn({ type: "insight", content: "..." }) for cross-project knowledge
   - learn({ type: "code_fact", content: "..." }) for project-specific state

9. REPORT
   Output:
   - Changelog grouped by category (what was fixed)
   - Signal source summary (native / vibe-check / factory contributions)
   - Novel decisions needing input (if any)
   - Recurrence alerts (patterns that keep coming back)
   - Metrics: findings by severity, auto-fix rate, time saved estimate
```

## Research Sources

This design was informed by:

- OX Security study: 10 antipatterns in 80-100% of AI-generated repos (300+ analyzed)
- Arcanum sec-context: AI code 2.74x more XSS likelihood, 81% of orgs shipped vulnerable AI code
- StackOverflow blog Q&A with Factory AI (Feb 2026): code smells for AI agents, quality signals
- vibe-check-mcp (GitHub): senior engineer oversight for AI-generated code
- Reddit r/vibecoding, r/ClaudeCode, r/iosdev: community observations on the "AI demo app" look
- Perplexity deep research: 13-category taxonomy across code, architecture, testing, UI/UX
- Firecrawl search: dev.to, GitHub repos, design community discussions (2024-2026)

## Success Criteria

1. Running `/premium-ios audit` on an AI-generated iOS project should fix 90%+ of findings automatically
2. The remaining findings requiring human input should be genuine novel product decisions
3. A second run on the same codebase should find significantly fewer issues (graph learning)
4. A third run should find near-zero (codebase is clean)
5. The resulting code should pass a "human or AI?" blind test with experienced developers
