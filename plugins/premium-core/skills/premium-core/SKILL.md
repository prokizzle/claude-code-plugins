---
name: premium-core
description: Use when running shared premium workflows — research, growth CRO, copy humanization, cross-platform audit, full-stack orchestration, or configuring Swift/iOS tooling like SourceKit-LSP. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching path below and follow it. Most commands load a reference doc from `${CLAUDE_PLUGIN_ROOT}/references/`; `pr-fix-all` delegates to its skill file directly. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| research | `${CLAUDE_PLUGIN_ROOT}/references/research.md` | Multi-provider market/competitor research |
| growth | `${CLAUDE_PLUGIN_ROOT}/references/growth.md` | CRO sequence — marketing-skills orchestrator |
| humanize | `${CLAUDE_PLUGIN_ROOT}/references/humanize.md` | AI copy detection and rewrite |
| audit | `${CLAUDE_PLUGIN_ROOT}/references/audit.md` | Cross-platform quality audit |
| full-stack | `${CLAUDE_PLUGIN_ROOT}/references/full-stack.md` | Cross-plugin orchestrator |
| pr-fix-all | `${CLAUDE_PLUGIN_ROOT}/skills/pr-fix-all/SKILL.md` | Fix all PR issues — review comments, CI/deploy failures, and CodeQL alerts |
| observability | `${CLAUDE_PLUGIN_ROOT}/references/observability.md` | Cross-platform monitoring setup (Sentry, PostHog, analytics) |
| testing | `${CLAUDE_PLUGIN_ROOT}/references/testing.md` | Cross-platform test infrastructure and CI |
| setup-coderabbit | `${CLAUDE_PLUGIN_ROOT}/references/setup-coderabbit.md` | Generate project-customized .coderabbit.yaml for automated code review |
| setup-automation | `${CLAUDE_PLUGIN_ROOT}/references/setup-automation.md` | Hooks, permissions, skill discovery via claude-automation-recommender + find-skills |
| screenshots | `${CLAUDE_PLUGIN_ROOT}/references/screenshots.md` | Screenshot pipeline — capture, compose, quality-check, metadata sync, upload |
| sourcekit-lsp | `${CLAUDE_PLUGIN_ROOT}/references/sourcekit-lsp.md` | Configure .sourcekit-lsp/config.json for Swift/iOS/watchOS/tvOS projects |

### No args — Interactive menu

Present to the user:

> **Premium Core** — what would you like to do?
>
> 1. research    — Competitor analysis, market research, design patterns
> 2. growth      — CRO optimization sequence (onboarding, signup, paywall, pricing)
> 3. humanize    — Detect and rewrite AI-generated copy
> 4. audit       — Cross-platform quality audit (a11y, security, performance, copy)
> 5. full-stack  — Orchestrate a full-stack project (web + mobile + API)
> 6. pr-fix-all  — Fix all PR issues — review comments, CI/deploy failures, and CodeQL alerts
> 7. observability — Cross-platform monitoring setup (Sentry, PostHog, analytics)
> 8. testing          — Cross-platform test infrastructure and CI
> 9. setup-coderabbit — Generate .coderabbit.yaml for automated PR code review
> 10. setup-automation — Hooks, permissions, and skill discovery for Claude Code
> 11. sourcekit-lsp   — Configure .sourcekit-lsp/config.json for Swift projects
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched path above (`references/` for most commands, `skills/pr-fix-all/SKILL.md` for `pr-fix-all`)
2. Follow its instructions exactly
3. When the reference invokes another plugin's skill, tell the user to run it (e.g., "invoke `npx skills use feeling-mindful/feeling-mindful-plugins@api` (notifications mode)")
