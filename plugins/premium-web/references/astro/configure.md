# Astro Configure

Fix configuration issues in an existing Astro project. Detection-first: only fixes what's broken.

## Step 1: Detection

Scan the project using `references/astro/detection-rules.md`. Filter to areas with status `⚠ needs-work` that are configuration-related (not code-level refactors).

Configuration areas:
- **infra** (⚠): Astro project exists but build fails — missing deps or bad config
- **output-mode** (⚠): Output mode set but adapter missing or mismatched
- **security** (⚠): Env vars misconfigured, no rate limiting
- **cms** (⚠): CMS installed but preview mode or webhooks missing
- **inngest** (⚠): Inngest installed but dev server not configured

Present findings:
```
Configuration issues:

  output-mode:  ⚠ server mode but no @astrojs/vercel adapter
  env-vars:     ⚠ Vercel env vars not pulled to .env.local
  CLAUDE.md:    ⚠ Missing build commands section
  cms:          ⚠ Keystatic installed but no preview route
  inngest:      ⚠ Inngest installed but no dev server config

Fix all? Or pick areas.
```

## Step 2: Output Mode Configuration

If output mode needs work:

Evaluate the correct mode based on project needs:
- **`static`** — content-only sites, blogs, docs, marketing pages. No server needed.
- **`server`** — full dynamic app with auth, API, personalization. Every page server-rendered.
- **`hybrid`** (recommended for most) — static by default, opt-in server rendering with `export const prerender = false`.

Update `astro.config.mjs`:
```javascript
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'hybrid',  // or 'static' or 'server'
  adapter: vercel(),  // required for server/hybrid
});
```

Ensure adapter is installed and configured. Verify: `npm run build` succeeds.

### Backend and hosting alignment

Keep Vercel as the default frontend deployment layer, then align Astro configuration by backend owner:
- **Firebase:** keep Astro server/hybrid routes thin and let Firebase own auth/data/storage.
- **Supabase / Postgres:** centralize relational concerns in shared service/db packages and keep secrets server-only.
- **AWS:** keep the Vercel frontend unless policy/network constraints force AWS hosting; isolate AWS clients and credentials to server boundaries.

Rule: prefer the simplest efficient architecture, not a Vercel-only architecture.

## Step 3: Vercel Environment Configuration

If env vars need work:

First follow `references/shared/tool-first-auth-gates.md` to verify Vercel auth and choose the correct team/scope.

```bash
vercel link  # if not already linked
vercel env pull .env.local
```

Verify required env vars are set:
- `PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` — auth
- `DATABASE_URL` — database connection
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — billing
- `SENTRY_DSN` — monitoring
- `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY` — background jobs

Add missing vars to Vercel dashboard, then re-pull.

For Firebase/gcloud, Supabase, Neon, AWS, or Sentry work, authenticate and list project/org/profile context first instead of guessing from local env files.

## Step 4: CMS Configuration

If CMS needs work (see `references/astro/cms-content-link.md`):

### Sanity Studio Setup
If Sanity is the chosen CMS, follow `references/shared/sanity.md` for the full setup walkthrough:
- Install `@sanity/client` + `@sanity/astro`
- Scaffold `sanity.config.ts` with project ID, dataset, and schema
- Deploy Studio standalone or embed via the `@sanity/astro` integration
- Configure Visual Editing with `@sanity/astro` stega support
- Pull env vars from Vercel: `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`

To import existing photos into Sanity, use `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (sanity-import mode) (see `references/shared/sanity-media-import.md`).

### Preview Mode
Configure draft/preview for the chosen CMS:
- Keystatic: add `keystatic()` integration + `/keystatic` admin route
- Sanity: configure preview API route + `sanity.preview` in config — see `references/shared/sanity.md`
- Storyblok: add bridge script + preview mode middleware
- Content Collections only: no CMS config needed

### Webhooks
Set up content change webhooks to trigger Vercel rebuilds:
- CMS → Vercel Deploy Hook URL for static rebuilds
- CMS → custom API route for on-demand ISR (hybrid/server mode)

## Step 5: Inngest Configuration

If Inngest needs work:

### Dev Server
Add Inngest dev server to `astro.config.mjs` or `package.json` scripts:
```json
{
  "scripts": {
    "dev": "astro dev",
    "dev:inngest": "npx inngest-cli@latest dev"
  }
}
```

### API Route
Create `src/pages/api/inngest.ts` to serve Inngest functions:
```typescript
import { serve } from 'inngest/astro';
import { inngest } from '../../lib/inngest/client';
import { functions } from '../../lib/inngest/functions';

export const { GET, POST, PUT } = serve({ client: inngest, functions });
```

## Step 6: CLAUDE.md Update

If CLAUDE.md is missing or incomplete:
- Check existing CLAUDE.md for build commands section
- Add missing sections (build commands, architecture rules, forbidden patterns)
- Do NOT overwrite existing user content

Key rules to include:
- `.astro` files for static content, React `.tsx` only inside `client:*` islands
- DaisyUI 5 classes for all components (CSS-only, works everywhere)
- Tailwind UI headless components + Framer Motion only in React islands
- All business logic in `src/lib/` services
- Content Collections always typed with Zod schemas
- Never use `client:load` for below-fold content

## Step 7: Integration Tuning

Ensure all installed integrations are correctly configured in `astro.config.mjs`:
- All integrations listed in the `integrations` array
- No duplicate integrations
- Integration options match project requirements
- TypeScript `tsconfig.json` extends `astro/tsconfigs/strict`

## Step 8: Verify

```bash
npm run build
```

Report what was configured. If build still fails, diagnose and suggest next steps.
