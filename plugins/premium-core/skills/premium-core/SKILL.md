---
name: premium-core
description: "Use when you need a cross-platform premium workflow not tied to one platform plugin — competitor/market research, growth and CRO sequences, humanizing AI-sounding copy, a11y/security/performance audits, fixing everything on a PR, the App Store screenshot pipeline (capture, compose, upload), Sentry/PostHog observability setup, test infrastructure and CI scaffolding, generating a project-tuned .coderabbit.yaml, wiring Claude Code hooks and permissions, configuring SourceKit-LSP for Swift, or beads (bd) issue tracking (cycle, triage, plan-to-beads). Run without args for guided selection."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching path below and follow it. Most commands load a reference doc from `${CLAUDE_PLUGIN_ROOT}/references/`; `pr-fix-all` and the `beads-*` commands delegate to their skill files directly. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| research | `${CLAUDE_PLUGIN_ROOT}/references/research.md` | Multi-provider market/competitor research |
| growth | `${CLAUDE_PLUGIN_ROOT}/references/growth.md` | CRO sequence — marketing-skills orchestrator |
| humanize | `${CLAUDE_PLUGIN_ROOT}/references/humanize.md` | AI copy detection and rewrite |
| audit | `${CLAUDE_PLUGIN_ROOT}/references/audit.md` | Cross-platform quality audit |
| full-stack | `${CLAUDE_PLUGIN_ROOT}/references/full-stack.md` | Cross-plugin orchestrator |
| design | `${CLAUDE_PLUGIN_ROOT}/references/design/principles.md` | Anti-AI-slop design system — principles, tokens, visual strategies, depth/motion, + expo/web/native adapters |
| pr-fix-all | `${CLAUDE_PLUGIN_ROOT}/skills/pr-fix-all/SKILL.md` | Fix all PR issues — review comments, CI/deploy failures, and CodeQL alerts |
| observability | `${CLAUDE_PLUGIN_ROOT}/references/observability.md` | Cross-platform monitoring setup (Sentry, PostHog, analytics) |
| testing | `${CLAUDE_PLUGIN_ROOT}/references/testing.md` | Cross-platform test infrastructure and CI |
| setup-coderabbit | `${CLAUDE_PLUGIN_ROOT}/references/setup-coderabbit.md` | Generate project-customized .coderabbit.yaml for automated code review |
| setup-automation | `${CLAUDE_PLUGIN_ROOT}/references/setup-automation.md` | Hooks, permissions, skill discovery via claude-automation-recommender + find-skills |
| screenshots | `${CLAUDE_PLUGIN_ROOT}/references/screenshots.md` | Screenshot pipeline — capture, compose, quality-check, metadata sync, upload |
| sourcekit-lsp | `${CLAUDE_PLUGIN_ROOT}/references/sourcekit-lsp.md` | Configure .sourcekit-lsp/config.json for Swift/iOS/watchOS/tvOS projects |
| beads-cycle | `${CLAUDE_PLUGIN_ROOT}/skills/beads-cycle/SKILL.md` | Work issues in sequence from beads — setup, Linear import, Sentry intake, plan, execute, PR, close |
| beads-triage | `${CLAUDE_PLUGIN_ROOT}/skills/beads-triage/SKILL.md` | Triage untriaged or under-specified beads into execution-ready work |
| beads-plan | `${CLAUDE_PLUGIN_ROOT}/skills/beads-plan/SKILL.md` | Turn an implementation plan into a beads epic + child beads with dependencies |

### No args — Interactive menu

Present to the user:

> **Premium Core** — what would you like to do?
>
>  1. design         — Anti-AI-slop design system (principles, tokens, strategies, adapters)
>  2. research       — Competitor analysis, market research, design patterns
>  3. growth         — CRO optimization sequence (onboarding, signup, paywall, pricing)
>  4. humanize       — Detect and rewrite AI-generated copy
>  5. audit          — Cross-platform quality audit (a11y, security, performance, copy)
>  6. full-stack     — Orchestrate a full-stack project (web + mobile + API)
>  7. pr-fix-all     — Fix all PR issues — review comments, CI/deploy failures, CodeQL alerts
>  8. observability  — Cross-platform monitoring setup (Sentry, PostHog, analytics)
>  9. testing        — Cross-platform test infrastructure and CI
> 10. screenshots    — Screenshot pipeline (capture, compose, quality, metadata, upload)
> 11. setup-coderabbit — Generate .coderabbit.yaml for automated PR code review
> 12. setup-automation — Hooks, permissions, and skill discovery for Claude Code
> 13. sourcekit-lsp  — Configure .sourcekit-lsp/config.json for Swift projects
> 14. beads-cycle    — Work issues in sequence from beads (setup, Linear import, Sentry, PRs)
> 15. beads-triage   — Triage untriaged or under-specified beads
> 16. beads-plan     — Turn an implementation plan into beads epics and issues
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched path above (`references/` for most commands, `skills/<name>/SKILL.md` for `pr-fix-all` and `beads-*`)
2. Follow its instructions exactly
3. When the reference invokes another plugin's skill, tell the user to run it (e.g., "invoke `npx skills use feeling-mindful/feeling-mindful-plugins@api` (notifications mode)")
