---
name: reasoning
description: "Use when making sense of a problem, debugging, choosing between approaches, or running a quality makeover — detects the right mode from the situation (diagnose for a stack trace or failing test, decide for a choice between options, makeover for an anti-AI-slop pass, standalone otherwise) and grounds every conclusion in prior decisions plus the codebase's existing conventions via thinking-graph and whichever semantic search the harness exposes."
---

# Structured Reasoning

Routes to the right reasoning workflow. A sub-command selects the mode explicitly; with no
sub-command, **detect the mode from the situation** rather than defaulting blindly.

## Step 0: Detect the Mode

When no sub-command was given, classify the request. First match wins:

| Signal in the request or context | Mode |
|---|---|
| A stack trace, failing test output, error message, or "why is X broken / not working / failing" | `diagnose` |
| Two or more named options, "should I", "X vs Y", "which approach", or a question whose answer is a commitment the codebase will carry | `decide` |
| "clean this up", "this looks AI-generated / like slop", a quality pass over existing code, or an anti-slop audit was requested | `makeover` |
| Anything else — open-ended sense-making | standalone |

Say which mode you picked and why, in one line, before starting. The user can redirect in one word;
silently picking the wrong frame wastes a whole pass.

**Two modes can apply.** A bug whose fix is a real architecture choice is `diagnose` first (find the
root cause), then `decide` (choose the fix) — run them in that order rather than blending them. Do
not run `makeover` inside another mode; it is a codebase-wide pass, not a step.

**Tooling is detected, not assumed.** Every mode grounds itself with whatever semantic search the
harness exposes — Lumen, Socraticode, or `auggie` only if nothing in-harness is connected. Preference
order and detection are in `${CLAUDE_PLUGIN_ROOT}/references/shared/codebase-search.md`. Never stall
because a specific provider is missing; degrade and say so.

## Sub-Commands

| Sub-command | Reference | Purpose |
|---|---|---|
| (none) | `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` | Standalone thinking-graph reasoning — the 7-step Recall → Search → Frame → Reason → Research → Decide → Learn flow |
| `makeover` | `${CLAUDE_PLUGIN_ROOT}/references/makeover.md` | Anti-AI quality makeover — detect/classify/fix/verify/learn/report across all antipattern categories |
| `makeover dry-run` | `${CLAUDE_PLUGIN_ROOT}/references/makeover.md` | Dry run — detect/classify/report only, no fixes applied |
| `diagnose` | `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` | Structured debugging — same flow as standalone, framed for bug investigation |
| `decide` | `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` | Architecture decision — same flow as standalone, framed for decision-making |

## Routing

### Default (no sub-command)

Read `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md` and follow the 7-step protocol exactly.

### `makeover`

Read `${CLAUDE_PLUGIN_ROOT}/references/makeover.md` and follow the 9-step makeover flow. This invokes:
- `${CLAUDE_PLUGIN_ROOT}/references/shared/anti-ai-detection-rules.md` — code-level AI tells
- `${CLAUDE_PLUGIN_ROOT}/references/design/principles.md` — **visual** AI tells and the audit
  checklist at the end of it. Code-level and visual slop are independent failures: a codebase can
  be clean by every rule in the detection taxonomy and still look machine-made. Run both, and
  grade the visual pass against the stated thresholds rather than by eye
- `${CLAUDE_PLUGIN_ROOT}/references/shared/codebase-search.md` — semantic codebase search via whichever provider the harness exposes (Lumen / Socraticode / auggie)
- `${CLAUDE_PLUGIN_ROOT}/references/shared/factory-integration.md` — Factory Droids signals (if available)
- `${CLAUDE_PLUGIN_ROOT}/references/shared/vibe-check-integration.md` — vibe-check-mcp signals (if available)
- Platform-specific `detection-rules.md` from the active platform plugin

### `makeover dry-run`

Read `${CLAUDE_PLUGIN_ROOT}/references/makeover.md`. Follow the flow but skip Steps 6-7 (Fix and Verify). Run detection, classification, and reporting only. See the "Dry Run Mode" section in makeover.md.

### `diagnose`

Read `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md`. Frame the problem as a bug investigation:
- **Step 2 already grounds this.** Ask it "how does [feature] work, and what breaks if it is wrong?" using whichever provider the harness exposes — see `${CLAUDE_PLUGIN_ROOT}/references/shared/codebase-search.md`. Do not hardcode a provider.
- Step 2 (Frame): type the initial thought as `detection` not `thought`
- Step 3 (Reason): focus on `code_fact` nodes for observations, `assumption` nodes for hypotheses. Use the same search provider to trace impact chains and hidden dependencies.
- Step 6 (Decide): the decision is the root cause + fix. The consistency gate still applies — a fix that departs from an existing convention needs a stated reason.

### `decide`

Read `${CLAUDE_PLUGIN_ROOT}/references/reasoning-standalone.md`. Frame as an architecture decision:
- **Step 2 already grounds this.** Ask it "how is [area] implemented today, and what convention does the project follow?" via `${CLAUDE_PLUGIN_ROOT}/references/shared/codebase-search.md`. Step 2b's convention list becomes the constraint set this decision must answer to.
- Step 2 (Frame): type as `thought` describing the decision to make
- Step 3 (Reason): create `assumption` nodes for each option's trade-offs. Use the same search provider for impact analysis of proposed changes.
- Step 4 (Research): always research — check Context7 docs and existing implementations
- Step 6 (Decide): type as `decision` with `depends_on` edges to the key trade-offs, plus `supersedes` / `violates` edges per the consistency gate
- Step 7 (Learn): always learn — architecture decisions are worth persisting
