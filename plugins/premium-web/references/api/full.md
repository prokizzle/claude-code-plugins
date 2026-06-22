# Full Backend Architecture — Brainstorm & Orchestrator

This reference guides a complete backend architecture session. Walk through discovery questions, then chain individual sub-commands for each selected service.

---

## Phase 1: Discovery Questions

Ask the user these questions before recommending anything:

### 1.1 Platform targets
> Which platforms are you building for?
> - [ ] iOS (native app)
> - [ ] Android (native app)
> - [ ] Web (browser)
> - [ ] All of the above

### 1.2 Backend hosting
> Where will your API run?
> - **Vercel / serverless** — zero ops, per-request billing, cold starts; best with Inngest, Upstash, Neon
> - **VPS / Docker** (Railway, Fly.io, Render) — persistent connections, simpler Redis/Postgres; best with BullMQ, raw WebSockets
> - **AWS / GCP** — full control, more ops, infinite scale
> - **Not sure** — recommend Vercel for most new projects

### 1.3 Primary use case
> What best describes your app?
> - Consumer mobile SaaS (subscriptions, push notifications, IAP)
> - B2B SaaS (webhooks, API keys, OAuth2)
> - Marketplace / platform (media uploads, background jobs)
> - Internal tool (simpler needs)

### 1.4 Services needed
> Which backend services do you need? (check all that apply)
> - [ ] **auth** — API keys, JWT, OAuth2, rate limiting
> - [ ] **webhooks** — receive events from Stripe, Clerk, GitHub, etc.
> - [ ] **jobs** — background processing, scheduled tasks
> - [ ] **notifications** — push to iOS/Android devices
> - [ ] **realtime** — live updates, presence, typing indicators
> - [ ] **media** — file uploads, image resizing, CDN
> - [ ] **deeplinks** — Universal Links / App Links for mobile
> - [ ] **receipts** — validate App Store / Google Play purchases
> - [ ] **email** — transactional email (welcome, receipts, alerts)
> - [ ] **flags** — feature flags, kill switches, remote config

---

## Phase 2: Quick-Start Recommendations

Before choosing provider-specific setup steps, follow `references/shared/tool-first-auth-gates.md`.

Operating rule:
- do as much as possible with MCP/CLI tools before asking for dashboard click-throughs
- authenticate first
- list org/project/profile/workspace context first
- use `/find-skills` if provider support is missing

### Typical mobile-first SaaS backend (iOS + Android + Web)

Recommended stack:
| Concern | Provider | Why |
|---------|----------|-----|
| API runtime | Next.js App Router on Vercel | Collocated with frontend, zero ops |
| Auth / identity | Clerk | Handles OAuth, JWT, session management |
| Database | Neon (serverless Postgres) | Branching, scales to zero |
| Background jobs | Inngest | Serverless-native, event-driven, free tier |
| Push notifications | OneSignal | Manages APNs + FCM tokens, free for most apps |
| File storage | Cloudflare R2 + presigned URLs | No egress fees |
| Realtime | Pusher | Simplest setup, works on Vercel |
| Email | Resend + React Email | Modern DX, SPF/DKIM via UI |
| Feature flags | PostHog | Bundled with analytics |
| Deep links | Self-hosted AASA/assetlinks | Just static files served from API |
| IAP receipts | Custom (App Store Server API v2) | No good third-party abstraction |

### Typical B2B SaaS backend

Recommended stack:
| Concern | Provider | Why |
|---------|----------|-----|
| API runtime | Next.js App Router on Vercel | — |
| Auth | Clerk (or Auth.js) | — |
| API key management | Custom (crypto.randomBytes + DB) | Full control |
| Webhooks | Custom handler + Inngest fan-out | Reliable async processing |
| Jobs | Inngest | — |
| Email | Resend | — |
| Flags | PostHog or custom JSON | — |

---

## Phase 3: Implementation Order

When multiple services are selected, implement in this order to minimize rework:

1. **auth** — Everything else depends on authenticated requests
2. **webhooks** — Needed early if integrating with Stripe, Clerk, etc.
3. **jobs** — Webhooks and notifications both need job infrastructure
4. **notifications** — Depends on jobs for reliable delivery
5. **realtime** — Can be added incrementally
6. **media** — Usually a mid-stage feature
7. **deeplinks** — Static files, do once
8. **receipts** — Add when monetization is ready
9. **email** — Add alongside auth (welcome email) then expand
10. **flags** — Add when preparing for launch / gradual rollout

---

## Phase 4: Chain Sub-commands

After the user selects services and confirms the order, prompt:

> Ready to implement. I'll guide you through each service in order.
> Starting with `auth` — run `npx skills use feeling-mindful/feeling-mindful-plugins@api` (auth mode) to begin, or I can proceed directly.

For each service in the selected list:
1. Announce: "Now implementing: **[service]**"
2. Read `references/api/[service].md`
3. Complete that service's implementation walkthrough
4. Confirm completion, then move to the next

---

## Phase 5: Cross-service Wiring Notes

After individual services are implemented, surface these integration points:

- **Webhooks → Jobs**: Webhook handlers should enqueue jobs via Inngest/BullMQ rather than processing inline. This keeps response time under Stripe's 30-second webhook timeout and enables retries.
- **Jobs → Notifications**: Notification dispatch should always go through a job to get retry behavior.
- **Auth → All routes**: Middleware pattern — add `authMiddleware` to all protected routes before building out individual services.
- **Flags → Feature rollout**: Set up flags before launch so you can disable features without deploy if something goes wrong.
- **Email → Jobs**: Send emails from jobs, not inline API handlers, so slow email provider responses don't block your API.
