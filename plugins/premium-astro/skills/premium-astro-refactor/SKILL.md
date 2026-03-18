---
name: premium-astro-refactor
description: Use when detecting and fixing issues in an existing Astro project — islands hydration audit (fix over-hydration), service layer extraction, Astro Actions + tRPC cleanup, cache strategy, View Transitions, copy cleanup. Triggers on 'refactor Astro app', 'fix hydration', 'audit islands', 'extract service layer', 'optimize Astro'
---

# Astro Refactor

Detect and fix code-level issues. Detection-first: only refactors what needs work.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work`.

Present findings with specifics:
```
Refactoring opportunities:

  islands-hydration: ⚠ Over-hydrated — 8 components use client:load unnecessarily
    - HeroSection.astro: <Newsletter client:load /> (static form, should be .astro)
    - BlogList.astro: <PostCard client:load /> (no interactivity, remove island)
    - Footer.astro: <SocialLinks client:load /> (static links, should be .astro)
    - ...

  service-layer:     ⚠ Business logic in 3 API routes
    - src/pages/api/subscribe.ts:12  — Stripe logic inline
    - src/actions/createPost.ts:8    — DB queries inline
    - ...

  view-transitions:  ⚠ ViewTransitions imported but no transition:name usage

  copy:              ⚠ 6 AI-isms detected
    (delegate to premium-humanize)

Refactor all? Or pick areas: [islands, service-layer, actions, cache, transitions, copy]
```

## Step 2: Islands Hydration Refactor

If `islands-hydration` is ⚠:

### 2.1 Audit Every Island

For each `client:*` directive in `.astro` files, evaluate:

| Question | If No → Action |
|----------|---------------|
| Does this component need client-side JavaScript? | Convert to `.astro` component (zero JS) |
| Does it need to run on page load? | Change `client:load` to `client:visible` or `client:idle` |
| Is it above the fold AND interactive? | Keep `client:load` |
| Is it below the fold? | Use `client:visible` |
| Is it non-critical interactivity? | Use `client:idle` |
| Does it only run on specific screen sizes? | Use `client:media` |

### 2.2 Convert Over-Hydrated Components

For each component that should be `.astro`:
1. Create equivalent `.astro` component (server-rendered, zero JS)
2. Move any data fetching to the frontmatter fence (`---`)
3. Replace JSX with Astro template syntax
4. Remove the `client:*` directive from parent
5. Verify: component renders identically without JS

### 2.3 Fix Hydration Directives

For components that DO need interactivity but have wrong directive:
- Move `client:load` → `client:visible` for below-fold islands
- Move `client:load` → `client:idle` for non-critical interactions
- Keep `client:load` ONLY for above-fold, immediately interactive elements

### 2.4 Verify Zero-JS on Static Pages

After refactoring, check pages that should be fully static:
- View page source: no `<script>` tags (aside from analytics)
- Network tab: no JS bundles loaded for static content pages

## Step 3: Service Layer Refactor

If `service-layer` is ⚠:

### 3.1 Extract Business Logic

For each API route or Astro Action with inline logic:
1. Create service in `src/lib/services/` (e.g., `billing.service.ts`, `post.service.ts`)
2. Move business logic to service functions
3. API route / Action becomes a thin wrapper: validate input → call service → return response

### 3.2 Astro Actions Cleanup

Ensure all Astro Actions in `src/actions/` follow the pattern:
```typescript
import { defineAction } from 'astro:actions';
import { z } from 'astro:schema';
import { postService } from '../lib/services/post.service';

export const createPost = defineAction({
  accept: 'form',
  input: z.object({
    title: z.string().min(1),
    content: z.string().min(10),
  }),
  handler: async (input, context) => {
    return postService.create(input, context.locals.auth());
  },
});
```

### 3.3 tRPC Router Cleanup

If tRPC is used, ensure routers delegate to the same service layer:
- Procedures validate with Zod (via tRPC input)
- Procedures call services, not inline DB queries
- Error handling uses `TRPCError` wrapping service errors

## Step 4: Cache Strategy Refactor

If cache needs work:

### 4.1 Static Asset Caching
Ensure `Cache-Control` headers via Vercel config:
- Static assets (`/_astro/*`): `public, max-age=31536000, immutable`
- HTML pages: `public, max-age=0, must-revalidate` (or `s-maxage=3600` for CDN)

### 4.2 On-Demand Revalidation
For hybrid/server mode, set up `vercel purgeCache` for content updates:
- CMS webhook triggers purge of affected paths
- API route for manual cache invalidation

### 4.3 Content Collections Caching
Ensure `getCollection()` calls are in page frontmatter (built at build time for static) or cached appropriately for server mode.

## Step 5: View Transitions Refactor

If `view-transitions` is ⚠:

1. Verify `<ViewTransitions />` is in the base layout `<head>`
2. Add `transition:name` to key persistent elements:
   - Site header/nav: `transition:name="nav"`
   - Hero images: `transition:name="hero"`
   - Page titles: `transition:name="title"`
3. Add `transition:animate` for custom animations where appropriate
4. Test: navigate between pages, verify smooth transitions without flicker
5. Important: View Transitions are Astro-native. Motion library only inside React islands.

## Step 6: Copy Refactor

If `copy` is ⚠:

Delegate to `premium-humanize`. Do not duplicate humanizer logic here.

## Step 7: Verify

Run `npm run build` to ensure refactored code builds. Check static pages ship zero JS. Report what was changed.
