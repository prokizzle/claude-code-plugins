# Anti-AI Quality Makeover

A single invocation that transforms an AI-generated codebase into human-quality code. Scans everything, fixes everything it can, surfaces only novel product decisions.

## The One Rule

Auto-fix everything unless:
1. It changes what the end user sees or does, AND
2. No installed skill (marketing-skills, platform design system, HIG) has a recommendation for it

If a marketing-skills skill covers the change (onboarding step count, paywall layout, pricing structure), auto-fix per that playbook. The pause-and-ask set should be near-zero.

## Invocation

```
npx skills use feeling-mindful/feeling-mindful-plugins@reasoning   # then: makeover      — full makeover, detect + auto-fix
npx skills use feeling-mindful/feeling-mindful-plugins@reasoning   # then: makeover dry-run — detect + report only, no fixes
```

Or invoked automatically as part of `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (audit mode), `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (audit mode), `npx skills use feeling-mindful/feeling-mindful-plugins@premium-web` (audit mode) when running the `full` orchestrator.

## Dry Run Mode

When invoked with `dry-run`, the makeover runs Steps 1-5 (Recall → Frame → Detect → Relate → Classify) but **skips Steps 6-7 (Fix and Verify)**. Steps 8-9 (Learn and Report) still run — patterns are still persisted and the full report is presented.

This lets you preview exactly what the makeover would change before committing to it. The report shows:
- Every finding with its category, severity, file:line, and description
- The classification (auto-fix / playbook-fix / novel-decision) each finding would receive
- Which signal sources contributed (native / vibe-check / factory)
- Recurrences from prior sessions

After reviewing the dry-run report, run `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) (without `dry-run`) to execute all fixes.

## Flow

### Step 1: Recall

```
recall({ query: "anti-ai makeover", crossProject: true })
recall({ type: "pattern", query: "AI antipattern" })
recall({ type: "decision", query: "makeover" })
```

Retrieve:
- Prior makeover findings for this project (recurrence detection)
- Cross-project patterns (what AI agents always get wrong)
- Past user decisions (auto-apply same decision if same situation)

### Step 2: Frame

```
think({
  thought: "Anti-AI quality makeover for [platform] project at [path]",
  type: "thought",
  thoughtNumber: 1,
  totalThoughts: 9,
  nextThoughtNeeded: true
})
```

### Step 3: Detect (parallel)

Run all signal sources in parallel:

**3a. Native pattern detection:**
- Load `shared/anti-ai-detection-rules.md` (categories 1-11)
- Load platform-specific `detection-rules.md` overlay (categories 12-15)
- Execute detection commands per category
- Each finding → `think({ type: "detection", ... })`

**3b. vibe-check-mcp (if available):**
- Query architecture drift, complexity growth, structural quality
- Each finding → `think({ type: "detection", source: "vibe-check", ... })`

**3c. Auggie (if MCP or CLI available):**
- Query codebase architecture, conventions, dependency chains per `shared/auggie-integration.md`
- Contextualizes native findings (confirms cargo-cult vs intentional patterns)
- Discovers relationship-based antipatterns grep can't find (redundant layers, unused abstractions)
- Each finding → `think({ type: "detection", source: "auggie", ... })`

**3d. Factory Droids (if `droid` on PATH):**
- Run `droid exec` prompts per `shared/factory-integration.md`
- Parse JSON output
- Each finding → `think({ type: "detection", source: "factory", ... })`

### Step 4: Relate

Connect findings to principles and to each other:

```
relate(finding, "violates", "?SRP")      // or DRY, KISS, YAGNI, SoC, DIP, OCP
relate(finding, "supports", sibling)      // cluster related patterns
relate(finding, "addresses", priorDebt)   // recurrence from past sessions
```

Cluster detection: if >3 findings share the same category in the same module, create a summary `tech_debt` node:
```
think({
  thought: "Module [name] has systematic [category] antipatterns: [list]",
  type: "tech_debt",
  severity: "high",
  effort: "medium"
})
```

### Step 5: Classify

For each finding, determine fix behavior:

```
auto-fix:
  - No user-facing behavior change, OR
  - Behavior change but a marketing-skills recommendation covers it, OR
  - Behavior change but a prior user decision in the graph covers it

novel-decision (pause):
  - Changes user-facing behavior, AND
  - No skill recommendation exists, AND
  - No prior decision in the graph covers it
```

Expected ratio: >95% auto-fix, <5% novel-decision.

### Step 6: Fix (parallel where independent)

**Auto-fixes:** Execute in dependency order. For each:
1. Apply the fix
2. Create decision node:
   ```
   think({
     thought: "Fixed: [description]",
     type: "decision",
     relates: [
       { type: "addresses", targetId: "<detection nodeId>" }
     ]
   })
   ```

**Playbook-fixes:** For findings covered by marketing-skills:
1. Invoke the relevant skill (e.g., `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`, `npx skills use coreyhaines31/marketingskills@onboarding-cro`)
2. Apply its recommendation
3. Create decision node with `depends_on` → the skill recommendation

**Novel decisions:** Collect into a list. Present after all auto-fixes complete.

### Step 7: Verify

Re-scan all fixed areas:
- Run the same detection commands on changed files
- Each verified fix → `think({ type: "code_fact", thought: "Verified: [fix]" })`
- Each regression (fix introduced new antipattern) → escalate, re-fix

### Step 8: Learn

Persist what was discovered:

```
learn({
  content: "This project's AI agent over-abstracts auth: AuthServiceProtocol → AuthService → AuthManager all collapse to one class",
  type: "pattern",
  crossProject: false
})

learn({
  content: "AI agents in Swift consistently generate @StateObject instead of @State with @Observable",
  type: "pattern",
  crossProject: true
})

learn({
  content: "Catch-all error handling in network layers is the most common AI antipattern across all platforms",
  type: "insight",
  crossProject: true
})
```

### Step 9: Report

Output format:

```
## Anti-AI Quality Makeover Report

### Signal Sources
- Native detection: ✓ (11 categories)
- Auggie: ✓ / ✗ not available
- vibe-check-mcp: ✓ / ✗ not available
- Factory Droids: ✓ / ✗ not available

### Summary
- Total findings: [N]
- Auto-fixed: [N] ([%])
- Playbook-fixed: [N] ([%]) (via marketing-skills)
- Novel decisions: [N] ([%])
- Recurrences from prior sessions: [N]

### Changelog (by category)

#### Code Structure ([N] findings)
- [file:line] Inlined single-use AuthServiceProtocol into AuthManager
- [file:line] Split UserViewModel (847 LOC) into UserProfileVM + UserSettingsVM

#### Error Handling ([N] findings)
- [file:line] Replaced empty catch with typed NetworkError handling
- [file:line] Removed try? on UserDefaults read (infallible)

[... continues for each category with findings ...]

### Decisions Needed
[If any — list with context and options]

### Recurrence Alerts
[Patterns that reappeared after being fixed in a prior session]
```

## Subsequent Runs

Each session builds on the previous:

- **Session 1:** Detect 40+ findings → fix ~38 → ask about ~2 → learn patterns
- **Session 2:** Recall patterns → targeted scan → detect ~10 → fix all → learn refinements
- **Session 3:** Recall → detect ~2 residual → fix → codebase is clean

The graph's `recall()` makes each subsequent run faster and more targeted.
