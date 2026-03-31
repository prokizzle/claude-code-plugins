---
name: premium-core
description: Use when running shared premium workflows — research, growth CRO, copy humanization, cross-platform audit, or full-stack orchestration. Run without args for guided selection.
---

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| research | `references/research.md` | Multi-provider market/competitor research |
| growth | `references/growth.md` | CRO sequence — marketing-skills orchestrator |
| humanize | `references/humanize.md` | AI copy detection and rewrite |
| audit | `references/audit.md` | Cross-platform quality audit |
| full-stack | `references/full-stack.md` | Cross-plugin orchestrator |
| pr-fix-all | `skills/pr-fix-all/SKILL.md` | Fix all PR review comments (CodeRabbit + Copilot + human) |

### No args — Interactive menu

Present to the user:

> What would you like to do?
>
> 1. research    — Competitor analysis, market research, design patterns
> 2. growth      — CRO optimization sequence (onboarding, signup, paywall, pricing)
> 3. humanize    — Detect and rewrite AI-generated copy
> 4. audit       — Cross-platform quality audit (a11y, security, performance, copy)
> 5. full-stack  — Orchestrate a full-stack project (web + mobile + API)
> 6. pr-fix-all  — Fix all unresolved PR review comments (CodeRabbit, Copilot, human)
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from this plugin's `references/` directory
2. Follow its instructions exactly
3. When the reference invokes another plugin's skill, tell the user to run it (e.g., "invoke `/premium-web:api notifications`")
