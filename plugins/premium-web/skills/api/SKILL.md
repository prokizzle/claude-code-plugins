---
name: api
description: Use when building backend API services for web or mobile apps — push notifications, webhooks, background jobs, realtime, API auth, media uploads, deep links, IAP receipt validation, transactional email, or feature flags. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/api` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/api/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/api/full.md` | Brainstorm + chain all API services |
| notifications | `references/api/notifications.md` | Push notification backend hub |
| webhooks | `references/api/webhooks.md` | Webhook receiver, verification, retry |
| jobs | `references/api/jobs.md` | Background job infrastructure |
| realtime | `references/api/realtime.md` | WebSockets / SSE / Pusher |
| auth | `references/api/auth.md` | API keys, JWT, OAuth2, rate limiting |
| media | `references/api/media.md` | File upload, image processing, CDN |
| deeplinks | `references/api/deeplinks.md` | Universal Links / App Links server config |
| receipts | `references/api/receipts.md` | Server-side IAP receipt validation |
| email | `references/api/email.md` | Transactional messaging |
| flags | `references/api/flags.md` | Feature flags / remote config |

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

1. Read the matched reference doc from `references/api/`
2. Follow the brainstorming walkthrough: ask questions, present options, then implement
3. This is a provider-agnostic API layer — it works alongside Next.js, Astro, or any backend
4. For cross-service orchestration, start with `full` then chain individual sub-commands
