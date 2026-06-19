# Next.js Configure

Fix configuration issues in an existing Next.js project. Detection-first: only fixes what's broken.

## Step 1: Detection

Scan the project using `references/nextjs/detection-rules.md`. Filter to areas with status `⚠ needs-work` that are configuration-related (not code-level refactors).

Configuration areas:
- **infra** (⚠): Turborepo exists but build fails — missing deps or bad pipeline
- **security** (⚠): Missing headers, CORS not configured, rate limiting absent
- **events** (⚠): Inngest partially configured
- **cms** (⚠): CMS connected but no draft mode or revalidation

Present findings:
```
Configuration issues:

  vercel-env:    ⚠ Missing required environment variables
  CLAUDE.md:     ⚠ Missing build commands section
  middleware:    ⚠ No auth + rate limiting middleware chain
  security:     ⚠ No CSP headers in next.config
  cms:          ⚠ No draft mode handler

Fix all? Or pick areas.
```

## Step 2: Vercel Environment

If env configuration needs work:
First follow `references/shared/tool-first-auth-gates.md` to verify Vercel auth and choose the correct team/scope.

- Run `vercel env pull` to sync environment variables
- Audit `.env.local` for required keys (DATABASE_URL, CLERK keys, STRIPE keys)
- Verify server-only secrets are NOT prefixed with `NEXT_PUBLIC_`
- Create `.env.example` with placeholder keys for team onboarding
- Configure Vercel environment variable groups (Production, Preview, Development)

### Backend-owner alignment

Keep Vercel as the default frontend deployment layer, then align config by backend owner:
- **Firebase:** keep server routes thin, pull Firebase env keys, and prefer Firebase Auth/Firestore/Storage as the owned backend surface.
- **Supabase / Postgres:** keep relational credentials server-only, wire migrations cleanly, and centralize DB ownership in shared packages.
- **AWS:** keep the Vercel frontend unless network/compliance constraints force AWS frontend hosting; isolate AWS credentials and clients to server boundaries.

For Firebase/gcloud, Supabase, Neon, AWS, or Sentry work, authenticate and list project/org/profile context first instead of guessing from local env files.

Rule: prefer the simplest efficient pair. Do not add Vercel-native services just to keep the stack Vercel-only.

## Step 3: Middleware Configuration

If middleware needs work:

Create or update `apps/web/middleware.ts`:
- Clerk auth middleware (`clerkMiddleware()`)
- Rate limiting via `@upstash/ratelimit` for API routes
- Security headers injection
- Redirect rules (www → non-www, etc.)

Chain order: rate limit → auth → headers → next.

## Step 4: Security Headers

If security headers missing:

Update `next.config.ts` with security headers:
- `Content-Security-Policy` — restrict sources
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` — restrict browser features
- CORS configuration for API routes

## Step 5: CMS Configuration

If CMS needs setup (see `references/nextjs/cms-content-link.md`):

### 5.1 CMS Selection
If no CMS chosen yet, evaluate per `references/nextjs/cms-content-link.md`:
- Payload CMS (self-hosted, full control)
- Sanity (hosted, real-time collaboration)
- TinaCMS (git-backed, markdown-first)

### 5.2 Sanity Studio Setup
If Sanity is the chosen CMS, follow `references/shared/sanity.md` for the full setup walkthrough:
- Install `@sanity/client` + `next-sanity`
- Scaffold `sanity.config.ts` with project ID, dataset, and schema
- Embed Studio at `/studio` route via Next.js App Router
- Configure Visual Editing and draft mode (`/api/draft` route handler)
- Pull env vars from Vercel: `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`

To import existing photos into Sanity, use `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (sanity-import mode) (see `references/shared/sanity-media-import.md`).

### 5.3 Draft Mode
- Create `/api/draft` route handler
- Configure revalidation (ISR interval or on-demand via webhook)
- Set up Vercel Content Link for visual editing

## Step 6: Inngest Setup

If event bus needs configuration:

- Install `inngest` package
- Create `/api/inngest` route handler
- Configure Inngest client with event schemas
- Set up dev server: `npx inngest-cli@latest dev`
- Wire first function (e.g., `user.signed-up` → welcome email)
- See `references/nextjs/architecture-decisions.md` for event patterns

## Step 7: CLAUDE.md Update

If CLAUDE.md is missing or incomplete:
- Check existing CLAUDE.md for build commands section
- Add missing sections (build commands, architecture rules, forbidden patterns)
- Add service layer rules from `references/nextjs/service-layer-pattern.md`
- Do NOT overwrite existing user content

## Step 8: Build Configurations

Ensure proper configs for all environments:
- `next.config.ts` — images, redirects, headers, experimental features
- `turbo.json` — pipeline dependencies, remote caching
- `tsconfig.json` — strict mode, path aliases, composite projects
- `.eslintrc` — Next.js + TypeScript rules

## Step 9: Verify

```bash
turbo build
```

Report what was configured. If build still fails, diagnose and suggest next steps.
