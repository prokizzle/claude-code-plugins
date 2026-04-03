---
name: api
description: Use when building backend API services for web or mobile apps — push notifications, webhooks, background jobs, realtime, API auth, media uploads, deep links, IAP receipt validation, transactional email, or feature flags. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/api/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `${CLAUDE_PLUGIN_ROOT}/references/api/full.md` | Brainstorm + chain all API services |
| notifications | `${CLAUDE_PLUGIN_ROOT}/references/api/notifications.md` | Push notification backend hub |
| webhooks | `${CLAUDE_PLUGIN_ROOT}/references/api/webhooks.md` | Webhook receiver, verification, retry |
| jobs | `${CLAUDE_PLUGIN_ROOT}/references/api/jobs.md` | Background job infrastructure |
| realtime | `${CLAUDE_PLUGIN_ROOT}/references/api/realtime.md` | WebSockets / SSE / Pusher |
| auth | `${CLAUDE_PLUGIN_ROOT}/references/api/auth.md` | API keys, JWT, OAuth2, rate limiting |
| media | `${CLAUDE_PLUGIN_ROOT}/references/api/media.md` | File upload, image processing, CDN |
| deeplinks | `${CLAUDE_PLUGIN_ROOT}/references/api/deeplinks.md` | Universal Links / App Links server config |
| receipts | `${CLAUDE_PLUGIN_ROOT}/references/api/receipts.md` | Server-side IAP receipt validation |
| email | `${CLAUDE_PLUGIN_ROOT}/references/api/email.md` | Transactional messaging |
| flags | `${CLAUDE_PLUGIN_ROOT}/references/api/flags.md` | Feature flags / remote config |

### No args — Interactive menu

Present to the user:

> What backend service do you need?
>
> 1. full          — Brainstorm full backend architecture, then chain all services
> 2. notifications — Push notification hub (APNs + FCM via OneSignal/SNS/direct)
> 3. webhooks      — Webhook receiver with signature verification and retry
> 4. jobs          — Background job infrastructure (Inngest, BullMQ, Trigger.dev)
> 5. realtime      — WebSockets / SSE / Pusher for live updates
> 6. auth          — API keys, JWT issuance, OAuth2, rate limiting
> 7. media         — File uploads, image processing, CDN configuration
> 8. deeplinks     — Universal Links / App Links (AASA + assetlinks.json)
> 9. receipts      — Server-side IAP receipt validation (StoreKit 2 + Google Play)
> 10. email        — Transactional email (Resend, SendGrid, React Email)
> 11. flags        — Feature flags and remote config (PostHog, LaunchDarkly)
>
> Or describe what you need and I'll suggest the right service.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/api/`
2. Follow the brainstorming walkthrough: ask questions, present options, then implement
3. This is a provider-agnostic API layer — it works alongside Next.js, React Router, Astro, or any backend
4. For cross-service orchestration, start with `full` then chain individual sub-commands
5. Before provider-specific mutation (AWS, Bedrock, Vercel, Firebase/gcloud, Sentry, Supabase, Neon), read `${CLAUDE_PLUGIN_ROOT}/references/shared/tool-first-auth-gates.md` and authenticate/discover context first.
