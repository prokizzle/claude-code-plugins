# Premium Web Consolidation Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Merge premium-nextjs + premium-astro into premium-web, add backend API skills, convert all premium plugins to router pattern, centralize MCP servers in premium-core.

**Architecture:** Router skill pattern — one SKILL.md per domain (~60 lines) parses args and loads reference docs. Workflow content lives in references/. Cross-plugin invocation via natural language.

**Tech Stack:** Claude Code plugin system (SKILL.md, plugin.json, marketplace.json)

**Design doc:** `docs/plans/2026-03-17-premium-web-consolidation-design.md`

---

## Chunk 1: premium-core Router Conversion

### Task 1: Convert premium-core to single router skill

**Files:**
- Create: `plugins/premium-core/skills/premium-core/SKILL.md`
- Create: `plugins/premium-core/references/research.md` (from existing skill)
- Create: `plugins/premium-core/references/growth.md` (from existing skill)
- Create: `plugins/premium-core/references/humanize.md` (from existing skill)
- Create: `plugins/premium-core/references/audit.md` (from existing skill)
- Create: `plugins/premium-core/references/full-stack.md` (new)
- Delete: `plugins/premium-core/skills/premium-audit/SKILL.md`
- Delete: `plugins/premium-core/skills/premium-growth/SKILL.md`
- Delete: `plugins/premium-core/skills/premium-humanize/SKILL.md`
- Delete: `plugins/premium-core/skills/premium-research/SKILL.md`
- Modify: `plugins/premium-core/.claude-plugin/plugin.json`

- [ ] **Step 1: Read all 4 existing skill SKILL.md files**

Read these files to extract their content (excluding frontmatter) for migration to references:
- `plugins/premium-core/skills/premium-research/SKILL.md`
- `plugins/premium-core/skills/premium-growth/SKILL.md`
- `plugins/premium-core/skills/premium-humanize/SKILL.md`
- `plugins/premium-core/skills/premium-audit/SKILL.md`

- [ ] **Step 2: Create reference docs from existing skills**

For each of the 4 skills, create a reference doc at `plugins/premium-core/references/<name>.md` containing the full skill body content (everything below the frontmatter `---`). These become the workflow docs that the router loads.

- [ ] **Step 3: Create the full-stack reference doc**

Create `plugins/premium-core/references/full-stack.md` — the cross-plugin orchestrator. Content should:
- Present interactive menu: "What kind of full-stack project? 1. Web + API, 2. Mobile + API, 3. Full stack (Web + Mobile + API)"
- Based on selection, guide the user to invoke the appropriate plugin routers in sequence
- Web + API: invoke `/premium-web:nextjs` or `/premium-web:astro`, then `/premium-web:api`
- Mobile + API: invoke `/premium-ios` and/or `/premium-android`, then `/premium-web:api`
- Full stack: all of the above

- [ ] **Step 4: Create the router SKILL.md**

Create `plugins/premium-core/skills/premium-core/SKILL.md`:

```markdown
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

### No args — Interactive menu

Present to the user:

> What would you like to do?
>
> 1. research    — Competitor analysis, market research, design patterns
> 2. growth      — CRO optimization sequence (onboarding, signup, paywall, pricing)
> 3. humanize    — Detect and rewrite AI-generated copy
> 4. audit       — Cross-platform quality audit (a11y, security, performance, copy)
> 5. full-stack  — Orchestrate a full-stack project (web + mobile + API)
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from this plugin's `references/` directory
2. Follow its instructions exactly
3. When the reference invokes another plugin's skill, tell the user to run it (e.g., "invoke `/premium-web:api notifications`")
```

- [ ] **Step 5: Delete old skill directories**

```bash
rm -rf plugins/premium-core/skills/premium-audit
rm -rf plugins/premium-core/skills/premium-growth
rm -rf plugins/premium-core/skills/premium-humanize
rm -rf plugins/premium-core/skills/premium-research
```

- [ ] **Step 6: Add MCP servers from other plugins**

Read `plugins/premium-astro/.claude-plugin/plugin.json` and `plugins/premium-nextjs/.claude-plugin/plugin.json` to get their mcpServers entries. Add `context7` and `better-icons` to `plugins/premium-core/.claude-plugin/plugin.json` mcpServers (thinking-graph is already there). Bump version.

- [ ] **Step 7: Validate**

```bash
# Router skill exists with correct frontmatter
head -3 plugins/premium-core/skills/premium-core/SKILL.md

# All reference docs exist
ls plugins/premium-core/references/research.md plugins/premium-core/references/growth.md plugins/premium-core/references/humanize.md plugins/premium-core/references/audit.md plugins/premium-core/references/full-stack.md

# Old skills removed
test ! -d plugins/premium-core/skills/premium-audit && echo "OK: old skills removed"

# plugin.json has all 3 MCP servers
cat plugins/premium-core/.claude-plugin/plugin.json | grep -c '"command"'  # should be 3
```

- [ ] **Step 8: Commit**

```bash
git add plugins/premium-core/
git commit -m "refactor(premium-core): convert to router pattern, centralize MCP servers"
```

---

## Chunk 2: Create premium-web Plugin (Next.js + Astro Migration)

### Task 2: Scaffold premium-web plugin structure

**Files:**
- Create: `plugins/premium-web/.claude-plugin/plugin.json`
- Create: `plugins/premium-web/setup.sh`

- [ ] **Step 1: Create plugin.json**

Create `plugins/premium-web/.claude-plugin/plugin.json`:
- name: "premium-web"
- description: "Premium web app skills — Next.js, Astro, and backend API. Router-based: /premium-web:nextjs, /premium-web:astro, /premium-web:api"
- version: "1.0.0"
- No mcpServers (uses premium-core's)
- keywords: nextjs, astro, api, premium, turborepo, vercel, daisyui, framer-motion, trpc, islands, content-collections

- [ ] **Step 2: Create setup.sh**

Copy from `plugins/premium-nextjs/setup.sh` — should be minimal or empty.

- [ ] **Step 3: Commit scaffold**

```bash
git add plugins/premium-web/
git commit -m "feat(premium-web): scaffold plugin structure"
```

### Task 3: Create Next.js router and migrate references

**Files:**
- Create: `plugins/premium-web/skills/nextjs/SKILL.md`
- Create: `plugins/premium-web/references/nextjs/full.md`
- Create: `plugins/premium-web/references/nextjs/init.md`
- Create: `plugins/premium-web/references/nextjs/configure.md`
- Create: `plugins/premium-web/references/nextjs/create.md`
- Create: `plugins/premium-web/references/nextjs/refactor.md`
- Create: `plugins/premium-web/references/nextjs/audit.md`
- Move: all `plugins/premium-nextjs/references/*.md` → `plugins/premium-web/references/nextjs/`
- Move: `plugins/premium-nextjs/scripts/` → `plugins/premium-web/scripts/`
- Move: `plugins/premium-nextjs/data/` → `plugins/premium-web/data/`

- [ ] **Step 1: Read all 7 premium-nextjs skill SKILL.md files**

Read each to extract content for migration to reference docs:
- `plugins/premium-nextjs/skills/premium-nextjs-full/SKILL.md`
- `plugins/premium-nextjs/skills/premium-nextjs-init/SKILL.md`
- `plugins/premium-nextjs/skills/premium-nextjs-configure/SKILL.md`
- `plugins/premium-nextjs/skills/premium-nextjs-create/SKILL.md`
- `plugins/premium-nextjs/skills/premium-nextjs-refactor/SKILL.md`
- `plugins/premium-nextjs/skills/premium-nextjs-audit/SKILL.md`
- `plugins/premium-nextjs/skills/premium-nextjs-research/SKILL.md`

- [ ] **Step 2: Create Next.js workflow reference docs**

For each of the 7 skills, create `plugins/premium-web/references/nextjs/<name>.md` containing the skill body. The research skill content should be merged into the full orchestrator or kept as a separate reference — check if the full orchestrator already invokes `/premium-core research` (if so, research may not need its own reference here; the full orchestrator's reference can call `/premium-core research` directly).

- [ ] **Step 3: Move existing Next.js reference docs**

```bash
mkdir -p plugins/premium-web/references/nextjs
cp plugins/premium-nextjs/references/architecture-decisions.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/billing-abstraction.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/cms-content-link.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/detection-rules.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/drizzle-schema.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/email-marketing.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/nova-assets.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/realtime-push.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/scaling-cost-matrix.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/service-layer-pattern.md plugins/premium-web/references/nextjs/
cp plugins/premium-nextjs/references/turborepo-config.md plugins/premium-web/references/nextjs/
```

- [ ] **Step 4: Move shared references to shared/**

Identify references that are duplicated between nextjs and astro. Move them to `plugins/premium-web/references/shared/`:

```bash
mkdir -p plugins/premium-web/references/shared
# These are duplicated (or nearly so) between nextjs and astro:
cp plugins/premium-nextjs/references/premium-design-system.md plugins/premium-web/references/shared/design-system.md
cp plugins/premium-nextjs/references/observability-stack.md plugins/premium-web/references/shared/observability.md
# billing-abstraction.md and service-layer-pattern.md may also be shared — check content
```

- [ ] **Step 5: Move scripts and data**

```bash
cp -r plugins/premium-nextjs/scripts plugins/premium-web/
cp -r plugins/premium-nextjs/data plugins/premium-web/
```

- [ ] **Step 6: Create the Next.js router SKILL.md**

Create `plugins/premium-web/skills/nextjs/SKILL.md` following the router pattern:

```markdown
---
name: nextjs
description: Use when building or improving a Next.js web app. Accepts sub-commands: full, init, configure, create, refactor, audit. Run without args for guided selection.
---
```

Router body: sub-command table mapping to `references/nextjs/<name>.md`, interactive menu for no-args, execution instructions.

- [ ] **Step 7: Update internal cross-references**

Search all newly created reference docs for references to old skill names (e.g., `/premium-nextjs-init`, `/premium-nextjs-configure`) and update them:
- `/premium-nextjs-*` → tell user to run the sub-command (e.g., "run `/premium-web:nextjs init`")
- `/premium-core:*` or `/premium-research` etc. → "invoke `/premium-core research`"

- [ ] **Step 8: Validate and commit**

```bash
head -3 plugins/premium-web/skills/nextjs/SKILL.md
ls plugins/premium-web/references/nextjs/ | wc -l  # should be ~17 (6 workflow + 11 platform refs)
ls plugins/premium-web/references/shared/ | wc -l  # should be 2+
git add plugins/premium-web/
git commit -m "feat(premium-web): add Next.js router and migrate references"
```

### Task 4: Create Astro router and migrate references

**Files:**
- Create: `plugins/premium-web/skills/astro/SKILL.md`
- Create: `plugins/premium-web/references/astro/full.md`
- Create: `plugins/premium-web/references/astro/init.md`
- Create: `plugins/premium-web/references/astro/configure.md`
- Create: `plugins/premium-web/references/astro/create.md`
- Create: `plugins/premium-web/references/astro/refactor.md`
- Create: `plugins/premium-web/references/astro/audit.md`
- Move: Astro-specific references → `plugins/premium-web/references/astro/`

- [ ] **Step 1: Read all 7 premium-astro skill SKILL.md files**

Same process as Task 3 Step 1, reading from `plugins/premium-astro/skills/premium-astro-*/SKILL.md`.

- [ ] **Step 2: Create Astro workflow reference docs**

Create `plugins/premium-web/references/astro/<name>.md` from each skill body.

- [ ] **Step 3: Move Astro-specific reference docs**

```bash
mkdir -p plugins/premium-web/references/astro
cp plugins/premium-astro/references/architecture-decisions.md plugins/premium-web/references/astro/
cp plugins/premium-astro/references/astro-config.md plugins/premium-web/references/astro/
cp plugins/premium-astro/references/cms-content-link.md plugins/premium-web/references/astro/
cp plugins/premium-astro/references/detection-rules.md plugins/premium-web/references/astro/
cp plugins/premium-astro/references/service-layer-pattern.md plugins/premium-web/references/astro/
```

Note: `premium-design-system.md` and `observability-stack.md` are already in `shared/` from Task 3.

- [ ] **Step 4: Add shared references (bedrock-assets, billing)**

Check if `nova-assets.md` / `bedrock-assets.md` content overlaps between nextjs and astro. If so, move to `shared/bedrock-assets.md`.

- [ ] **Step 5: Create Astro router SKILL.md**

Create `plugins/premium-web/skills/astro/SKILL.md` following same router pattern as nextjs, but with Astro-specific sub-command descriptions.

- [ ] **Step 6: Update internal cross-references**

Replace `/premium-astro-*` references with `/premium-web:astro <sub-command>` format.

- [ ] **Step 7: Validate and commit**

```bash
head -3 plugins/premium-web/skills/astro/SKILL.md
ls plugins/premium-web/references/astro/ | wc -l  # should be ~11 (6 workflow + 5 platform refs)
git add plugins/premium-web/
git commit -m "feat(premium-web): add Astro router and migrate references"
```

---

## Chunk 3: Create premium-web API Domain

### Task 5: Create API router and all reference docs

**Files:**
- Create: `plugins/premium-web/skills/api/SKILL.md`
- Create: `plugins/premium-web/references/api/full.md`
- Create: `plugins/premium-web/references/api/notifications.md`
- Create: `plugins/premium-web/references/api/webhooks.md`
- Create: `plugins/premium-web/references/api/jobs.md`
- Create: `plugins/premium-web/references/api/realtime.md`
- Create: `plugins/premium-web/references/api/auth.md`
- Create: `plugins/premium-web/references/api/media.md`
- Create: `plugins/premium-web/references/api/deeplinks.md`
- Create: `plugins/premium-web/references/api/receipts.md`
- Create: `plugins/premium-web/references/api/email.md`
- Create: `plugins/premium-web/references/api/flags.md`

- [ ] **Step 1: Create API router SKILL.md**

Create `plugins/premium-web/skills/api/SKILL.md`:

```markdown
---
name: api
description: Use when building backend API services — push notification hubs, webhook receivers, background jobs, realtime, auth, media uploads, deep links, receipt validation, email, or feature flags. Run without args for guided selection.
---
```

Router body with 11 sub-commands + interactive menu.

- [ ] **Step 2: Create the full orchestrator reference**

Create `plugins/premium-web/references/api/full.md` — brainstorms the full backend architecture, then chains the individual sub-commands in logical order: auth → webhooks → jobs → notifications → realtime → media → deeplinks → receipts → email → flags.

- [ ] **Step 3: Create notifications reference**

Create `plugins/premium-web/references/api/notifications.md` — brainstorming walkthrough for backend push notification hub:
- Provider comparison (direct APNs+FCM, OneSignal API, Amazon SNS, Novu)
- Architecture: webhook receiver → event router → notification builder → multi-provider dispatcher → delivery tracker
- Queue/job integration (references `/premium-web:api jobs`)
- Code templates for the dispatcher service

- [ ] **Step 4: Create webhooks reference**

Create `plugins/premium-web/references/api/webhooks.md`:
- Signature verification patterns (Stripe, Clerk, GitHub, custom HMAC)
- Retry handling and idempotency
- Event fan-out architecture
- Dead letter queue
- Code templates

- [ ] **Step 5: Create jobs reference**

Create `plugins/premium-web/references/api/jobs.md`:
- Provider comparison (Inngest, BullMQ + Redis, Trigger.dev, AWS SQS + Lambda)
- Scheduling patterns (cron, delayed, event-driven)
- Retry and failure handling
- Observability

- [ ] **Step 6: Create realtime reference**

Create `plugins/premium-web/references/api/realtime.md`:
- Provider comparison (Pusher, Ably, Supabase Realtime, SSE, raw WebSockets)
- Presence and channels
- Auth patterns for realtime connections

- [ ] **Step 7: Create auth reference**

Create `plugins/premium-web/references/api/auth.md`:
- API key management
- JWT issuance and validation
- OAuth2 flows (authorization code, PKCE for mobile)
- Rate limiting (token bucket, sliding window)
- CORS configuration

- [ ] **Step 8: Create media reference**

Create `plugins/premium-web/references/api/media.md`:
- Upload patterns (presigned URLs to S3/R2 vs proxy upload)
- Image processing pipeline (sharp, Cloudinary, Imgix)
- CDN configuration
- File type validation and size limits

- [ ] **Step 9: Create deeplinks reference**

Create `plugins/premium-web/references/api/deeplinks.md`:
- Apple App Site Association (AASA) file hosting
- Android assetlinks.json hosting
- .well-known directory setup
- Universal link routing service
- Deferred deep links (for install → open → route)

- [ ] **Step 10: Create receipts reference**

Create `plugins/premium-web/references/api/receipts.md`:
- Server-side StoreKit 2 receipt validation (App Store Server API v2)
- Server-side Play Billing receipt validation (Google Play Developer API)
- Subscription status tracking
- Server notifications (App Store Server Notifications v2, RTDN)
- Fraud detection patterns

- [ ] **Step 11: Create email reference**

Create `plugins/premium-web/references/api/email.md`:
- Provider comparison (Resend, SendGrid, Amazon SES, Postmark)
- Template patterns (React Email, MJML)
- Transactional vs marketing email separation
- Deliverability best practices (SPF, DKIM, DMARC)

- [ ] **Step 12: Create flags reference**

Create `plugins/premium-web/references/api/flags.md`:
- Provider comparison (PostHog flags, LaunchDarkly, Unleash, custom)
- Feature flag patterns (boolean, percentage rollout, user targeting)
- Remote config for mobile (key-value config without flag logic)
- Kill switch patterns

- [ ] **Step 13: Validate and commit**

```bash
head -3 plugins/premium-web/skills/api/SKILL.md
ls plugins/premium-web/references/api/ | wc -l  # should be 11
git add plugins/premium-web/
git commit -m "feat(premium-web): add API router with 11 backend service skills"
```

---

## Chunk 4: Convert premium-ios to Router Pattern

### Task 6: Convert premium-ios to single router skill

**Files:**
- Create: `plugins/premium-ios/skills/premium-ios/SKILL.md`
- Create: `plugins/premium-ios/references/full.md` (from skill)
- Create: `plugins/premium-ios/references/init.md` (from skill)
- Create: `plugins/premium-ios/references/configure.md` (from skill)
- Create: `plugins/premium-ios/references/create.md` (from skill)
- Create: `plugins/premium-ios/references/refactor.md` (from skill)
- Create: `plugins/premium-ios/references/audit.md` (from skill)
- Create: `plugins/premium-ios/references/research.md` (from skill)
- Create: `plugins/premium-ios/references/ui-kit.md` (from skill)
- Create: `plugins/premium-ios/references/chrome-theming.md` (from skill)
- Existing: `plugins/premium-ios/references/notifications.md` (already a reference)
- Delete: all `plugins/premium-ios/skills/premium-ios-*/` directories (9 skill dirs)
- Modify: `plugins/premium-ios/.claude-plugin/plugin.json` — remove mcpServers, bump version

- [ ] **Step 1: Read all 10 existing iOS skill SKILL.md files**

Read each to extract content for reference docs. Note: `premium-ios-notifications/SKILL.md` content goes to a new `references/notifications-skill.md` (since `references/notifications.md` already exists as a code template reference — the skill content is the brainstorming/architecture workflow, distinct from the code templates).

Actually, check if the existing `references/notifications.md` is the code templates and the skill has the brainstorming workflow. If so, rename existing to `references/notifications-templates.md` and create `references/notifications.md` from the skill content, which can reference `notifications-templates.md`.

- [ ] **Step 2: Create reference docs from skills**

For each of the 10 skills, create the corresponding reference doc. Handle the notifications naming collision as described above. The `premium-ios-ui-kit` skill becomes `references/ui-kit.md`. The `premium-ios-chrome-theming` skill becomes `references/chrome-theming.md`.

Existing reference docs that don't collide stay as-is:
- `references/mvi-pattern.md` — keep
- `references/tuist-config.md` — keep
- `references/storekit-config.md` — keep
- `references/native-animations.md` — keep
- `references/native-chrome-theming.md` — keep (separate from chrome-theming workflow)
- `references/native-components.md` — keep
- `references/native-design-tokens.md` — keep
- `references/native-theme-engine.md` — keep
- `references/native-ui-kit.md` — keep (separate from ui-kit workflow)
- `references/premium-design-system.md` — keep
- `references/bedrock-assets.md` — keep
- `references/detection-rules.md` — keep

- [ ] **Step 3: Create the router SKILL.md**

Create `plugins/premium-ios/skills/premium-ios/SKILL.md`:

```markdown
---
name: premium-ios
description: Use when building or improving an iOS app. Accepts sub-commands: full, init, configure, create, refactor, audit, notifications, ui-kit, chrome. Run without args for guided selection.
---
```

Router body with 9 sub-commands + interactive menu.

- [ ] **Step 4: Delete old skill directories**

```bash
rm -rf plugins/premium-ios/skills/premium-ios-audit
rm -rf plugins/premium-ios/skills/premium-ios-chrome-theming
rm -rf plugins/premium-ios/skills/premium-ios-configure
rm -rf plugins/premium-ios/skills/premium-ios-create
rm -rf plugins/premium-ios/skills/premium-ios-full
rm -rf plugins/premium-ios/skills/premium-ios-init
rm -rf plugins/premium-ios/skills/premium-ios-notifications
rm -rf plugins/premium-ios/skills/premium-ios-refactor
rm -rf plugins/premium-ios/skills/premium-ios-research
rm -rf plugins/premium-ios/skills/premium-ios-ui-kit
```

- [ ] **Step 5: Update plugin.json**

Remove `mcpServers` from `plugins/premium-ios/.claude-plugin/plugin.json` (premium-core now owns them). Bump version.

- [ ] **Step 6: Update cross-references in reference docs**

Replace `/premium-ios-*` with sub-command format throughout all reference docs. Replace `/premium-core research` etc. with `/premium-core research`.

- [ ] **Step 7: Validate and commit**

```bash
ls plugins/premium-ios/skills/  # should only contain premium-ios/
head -3 plugins/premium-ios/skills/premium-ios/SKILL.md
ls plugins/premium-ios/references/*.md | wc -l  # should be ~22
grep -r "mcpServers" plugins/premium-ios/.claude-plugin/plugin.json  # should find nothing
git add plugins/premium-ios/
git commit -m "refactor(premium-ios): convert to router pattern, remove mcpServers"
```

---

## Chunk 5: Convert premium-android to Router Pattern

### Task 7: Convert premium-android to single router skill

**Files:**
- Create: `plugins/premium-android/skills/premium-android/SKILL.md`
- Create: `plugins/premium-android/references/full.md` (from skill)
- Create: `plugins/premium-android/references/init.md` (from skill)
- Create: `plugins/premium-android/references/configure.md` (from skill)
- Create: `plugins/premium-android/references/create.md` (from skill)
- Create: `plugins/premium-android/references/refactor.md` (from skill)
- Create: `plugins/premium-android/references/audit.md` (from skill)
- Create: `plugins/premium-android/references/research.md` (from skill)
- Existing: `plugins/premium-android/references/notifications.md` (handle same as iOS)
- Delete: all `plugins/premium-android/skills/premium-android-*/` directories (8 skill dirs)
- Modify: `plugins/premium-android/.claude-plugin/plugin.json` — remove mcpServers, bump version

- [ ] **Step 1: Read all 8 existing Android skill SKILL.md files**

Same process as iOS. Handle notifications naming collision.

- [ ] **Step 2: Create reference docs from skills**

Same process as iOS. Existing refs that stay:
- `references/mvi-orbit-pattern.md` — keep
- `references/gradle-config.md` — keep
- `references/compose-animations.md` — keep
- `references/play-billing.md` — keep
- `references/premium-material3-theme.md` — keep
- `references/bedrock-assets.md` — keep
- `references/detection-rules.md` — keep

- [ ] **Step 3: Create the router SKILL.md**

Create `plugins/premium-android/skills/premium-android/SKILL.md`:

```markdown
---
name: premium-android
description: Use when building or improving an Android app. Accepts sub-commands: full, init, configure, create, refactor, audit, notifications. Run without args for guided selection.
---
```

Router body with 7 sub-commands + interactive menu.

- [ ] **Step 4: Delete old skill directories**

```bash
rm -rf plugins/premium-android/skills/premium-android-audit
rm -rf plugins/premium-android/skills/premium-android-configure
rm -rf plugins/premium-android/skills/premium-android-create
rm -rf plugins/premium-android/skills/premium-android-full
rm -rf plugins/premium-android/skills/premium-android-init
rm -rf plugins/premium-android/skills/premium-android-notifications
rm -rf plugins/premium-android/skills/premium-android-refactor
rm -rf plugins/premium-android/skills/premium-android-research
```

- [ ] **Step 5: Update plugin.json**

Remove `mcpServers`, bump version.

- [ ] **Step 6: Update cross-references**

Same as iOS.

- [ ] **Step 7: Validate and commit**

```bash
ls plugins/premium-android/skills/  # should only contain premium-android/
head -3 plugins/premium-android/skills/premium-android/SKILL.md
ls plugins/premium-android/references/*.md | wc -l  # should be ~14
git add plugins/premium-android/
git commit -m "refactor(premium-android): convert to router pattern, remove mcpServers"
```

---

## Chunk 6: Marketplace Cleanup

### Task 8: Remove old plugins and update marketplace

**Files:**
- Delete: `plugins/premium-nextjs/` (entire directory)
- Delete: `plugins/premium-astro/` (entire directory)
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Remove old plugin directories**

```bash
rm -rf plugins/premium-nextjs
rm -rf plugins/premium-astro
```

- [ ] **Step 2: Update marketplace.json**

Remove the `premium-nextjs` and `premium-astro` entries from `.claude-plugin/marketplace.json`. Add a `premium-web` entry:

```json
{
  "name": "premium-web",
  "source": "./plugins/premium-web",
  "description": "Premium web skills — Next.js, Astro, and backend API. Router-based invocation with brainstorming walkthroughs and guided setup.",
  "version": "1.0.0",
  "category": "web",
  "keywords": ["nextjs", "astro", "api", "premium", "daisyui", "framer-motion", "vercel", "notifications", "webhooks"]
}
```

Update existing entries:
- `premium-core`: bump version, update description to mention MCP servers and cross-plugin orchestration
- `premium-ios`: bump version
- `premium-android`: bump version

- [ ] **Step 3: Update ios-to-android-port references**

Check `plugins/ios-to-android-port/` for any references to old skill names and update them.

- [ ] **Step 4: Final validation**

```bash
# All plugins discovered
cat .claude-plugin/marketplace.json | grep '"name"' | sort

# No orphan references to old plugins
grep -r "premium-nextjs\|premium-astro" plugins/ --include="*.md" --include="*.json" -l
# Should return nothing (or only historical docs/plans)

# Plugin counts
find plugins -name "plugin.json" -path "*/.claude-plugin/*" | wc -l  # should match marketplace count

# Each plugin has exactly one skill directory
for p in premium-core premium-web premium-ios premium-android; do
  echo "$p: $(ls plugins/$p/skills/ | wc -l) skill dirs"
done
# premium-core: 1, premium-web: 3, premium-ios: 1, premium-android: 1
```

- [ ] **Step 5: Commit and push**

```bash
git add .
git commit -m "chore: remove premium-nextjs/premium-astro, update marketplace for premium-web"
git push
```

- [ ] **Step 6: Clear plugin caches and reload**

```bash
rm -rf ~/.claude/plugins/cache/feeling-mindful-plugins/
```

Then run `/reload-plugins` to verify all plugins load correctly.
