# Premium Web Consolidation Design

**Date:** 2026-03-17
**Status:** Approved

## Overview

Merge premium-nextjs and premium-astro into a single `premium-web` plugin, add a new `api` domain for backend services, convert all premium plugins to a router skill pattern, and centralize MCP servers in premium-core.

## Goals

1. Reduce slash command sprawl (30+ commands → 6 router entry points)
2. Eliminate duplication between premium-nextjs and premium-astro (~85% overlap)
3. Add backend API skills for mobile and web apps
4. Consistent UX across all premium plugins via router pattern

## Plugin Architecture (Post-Merge)

| Plugin | Purpose | Router Skill(s) | MCP Servers |
|--------|---------|----------------|-------------|
| premium-core | Shared kernel — MCP servers, shared skills, cross-plugin orchestration | `/premium-core` | thinking-graph, context7, better-icons |
| premium-web | Web platform — Next.js, Astro, backend API | `/premium-web:nextjs`, `/premium-web:astro`, `/premium-web:api` | none (uses premium-core's) |
| premium-ios | iOS platform | `/premium-ios` | none (uses premium-core's) |
| premium-android | Android platform | `/premium-android` | none (uses premium-core's) |

**Removed from marketplace:** premium-nextjs, premium-astro (absorbed into premium-web)

**Unchanged:** ios-to-android-port, marketing-skills, font-tools, linear-superpowers, trello-superpowers

## Router Skill Pattern

Every plugin uses the same pattern:

- **One router SKILL.md per domain** (~60 lines) — parses args, presents interactive menu if no args, loads the matched reference doc
- **Workflow content lives in references/** — keeps skills under the 300-line limit
- **Cross-plugin invocation** — reference docs say "invoke `/premium-core research`" and Claude handles it naturally

### No-args interactive menu example

```
What would you like to do?

1. full       — Complete premium transformation (detects state, chains everything)
2. init       — Scaffold project structure and infrastructure
3. configure  — Environment, middleware, monitoring setup
4. create     — Design system, components, animations
5. refactor   — Architecture improvements and migrations
6. audit      — Quality audit (performance, security, a11y)

Or describe what you need and I'll suggest the right workflow.
```

## premium-core

### MCP Servers (centralized)

- thinking-graph — reasoning/knowledge graph
- context7 — documentation retrieval
- better-icons — icon library selection

### Sub-commands: `/premium-core [subcommand]`

| Sub-command | Purpose |
|-------------|---------|
| research | Multi-provider market/competitor research (Firecrawl, Perplexity, Tavily) |
| growth | CRO sequence — marketing-skills orchestrator |
| humanize | AI copy detection and rewrite |
| audit | Cross-platform quality audit |
| full-stack | Cross-plugin orchestrator (chains web + mobile + api) |

### Directory structure

```
plugins/premium-core/
├── .claude-plugin/plugin.json      ← mcpServers defined here
├── skills/
│   └── premium-core/SKILL.md       ← router
├── references/
│   ├── research.md
│   ├── growth.md
│   ├── humanize.md
│   ├── audit.md
│   ├── full-stack.md
│   ├── research-providers.md
│   ├── research-prompts.md
│   └── audit-checklist.md
├── mcp-servers/
│   └── thinking-graph/
└── setup.sh
```

## premium-web

### Sub-commands: `/premium-web:nextjs [subcommand]`

| Sub-command | Purpose | Reference |
|-------------|---------|-----------|
| full | Complete transformation orchestrator | references/nextjs/full.md |
| init | Scaffold Turborepo, packages, auth, DB | references/nextjs/init.md |
| configure | Env vars, middleware, CMS, monitoring | references/nextjs/configure.md |
| create | Design system, components, typography, animations | references/nextjs/create.md |
| refactor | Service layer, tRPC, Server Components migration | references/nextjs/refactor.md |
| audit | Core Web Vitals, bundle, Lighthouse, security, a11y | references/nextjs/audit.md |

### Sub-commands: `/premium-web:astro [subcommand]`

| Sub-command | Purpose | Reference |
|-------------|---------|-----------|
| full | Complete transformation orchestrator | references/astro/full.md |
| init | Scaffold project, integrations, Content Collections | references/astro/init.md |
| configure | Output mode, env vars, CMS, monitoring | references/astro/configure.md |
| create | Design system, island components, typography | references/astro/create.md |
| refactor | Islands hydration, Astro Actions, View Transitions | references/astro/refactor.md |
| audit | Zero-JS verification, islands, Content Collections | references/astro/audit.md |

### Sub-commands: `/premium-web:api [subcommand]`

| Sub-command | Purpose | Reference |
|-------------|---------|-----------|
| full | Brainstorm + chain all API services | references/api/full.md |
| notifications | Push notification backend hub | references/api/notifications.md |
| webhooks | Webhook receiver, verification, retry | references/api/webhooks.md |
| jobs | Background job infrastructure | references/api/jobs.md |
| realtime | WebSockets/SSE/Pusher | references/api/realtime.md |
| auth | API keys, JWT, OAuth2, rate limiting | references/api/auth.md |
| media | File upload, image processing, CDN | references/api/media.md |
| deeplinks | Universal Links / App Links server config | references/api/deeplinks.md |
| receipts | Server-side IAP receipt validation | references/api/receipts.md |
| email | Transactional messaging | references/api/email.md |
| flags | Feature flags / remote config | references/api/flags.md |

### Shared references

```
references/shared/
├── design-system.md          ← DaisyUI 5 + Tailwind UI + Framer Motion
├── observability.md          ← Sentry + PostHog
├── billing.md                ← Stripe + Clerk patterns
├── detection-rules.md        ← shared detection logic
└── bedrock-assets.md         ← asset generation
```

### Directory structure

```
plugins/premium-web/
├── .claude-plugin/plugin.json      ← no mcpServers
├── skills/
│   ├── nextjs/SKILL.md             ← router
│   ├── astro/SKILL.md              ← router
│   └── api/SKILL.md                ← router
├── references/
│   ├── nextjs/                     ← 6 workflow docs + platform-specific refs
│   ├── astro/                      ← 6 workflow docs + platform-specific refs
│   ├── api/                        ← 11 workflow docs
│   └── shared/                     ← cross-platform web refs
└── setup.sh
```

## premium-ios

### Sub-commands: `/premium-ios [subcommand]`

| Sub-command | Purpose | Reference |
|-------------|---------|-----------|
| full | Complete transformation orchestrator | references/full.md |
| init | Scaffold Tuist project, SPM deps | references/init.md |
| configure | Signing, capabilities, entitlements, build configs | references/configure.md |
| create | Design system, animations, typography, icons, paywall | references/create.md |
| refactor | MVI migration, design tokens, stock icon replacement | references/refactor.md |
| audit | Architecture, design, build health, monetization, a11y | references/audit.md |
| notifications | Push/local notification architecture | references/notifications.md |
| ui-kit | SwiftUI component library | references/ui-kit.md |
| chrome | Nav bar, tab bar, toolbar theming | references/chrome-theming.md |

### Directory structure

```
plugins/premium-ios/
├── .claude-plugin/plugin.json      ← no mcpServers
├── skills/
│   └── premium-ios/SKILL.md        ← single router
├── references/
│   ├── full.md
│   ├── init.md
│   ├── configure.md
│   ├── create.md
│   ├── refactor.md
│   ├── audit.md
│   ├── notifications.md
│   ├── ui-kit.md
│   ├── chrome-theming.md
│   ├── mvi-pattern.md
│   ├── tuist-config.md
│   └── ...
└── setup.sh
```

## premium-android

### Sub-commands: `/premium-android [subcommand]`

| Sub-command | Purpose | Reference |
|-------------|---------|-----------|
| full | Complete transformation orchestrator | references/full.md |
| init | Scaffold Gradle, version catalog, Hilt | references/init.md |
| configure | Signing, ProGuard, build configs, Gradle | references/configure.md |
| create | Material 3 design system, Lottie, typography, paywall | references/create.md |
| refactor | Orbit MVI migration, design tokens, Compose patterns | references/refactor.md |
| audit | Compose stability, recomposition, architecture, a11y | references/audit.md |
| notifications | Push/local notification architecture | references/notifications.md |

### Directory structure

```
plugins/premium-android/
├── .claude-plugin/plugin.json      ← no mcpServers
├── skills/
│   └── premium-android/SKILL.md    ← single router
├── references/
│   ├── full.md
│   ├── init.md
│   ├── configure.md
│   ├── create.md
│   ├── refactor.md
│   ├── audit.md
│   ├── notifications.md
│   ├── mvi-orbit-pattern.md
│   ├── gradle-config.md
│   └── ...
└── setup.sh
```

## Migration Plan

**Approach:** Big bang — all changes in one pass (no existing users to migrate).

1. Create `plugins/premium-web/` with router skills and all references (migrated from premium-nextjs + premium-astro + new api content)
2. Convert premium-ios to single router skill, move SKILL.md content to references
3. Convert premium-android to single router skill, move SKILL.md content to references
4. Convert premium-core to single router skill, consolidate MCP server ownership, remove mcpServers from other plugin.json files
5. Remove premium-nextjs and premium-astro plugin directories
6. Update `.claude-plugin/marketplace.json` — remove old entries, add premium-web
7. Bump all plugin versions, clear caches

## Open Questions

None — design approved.
