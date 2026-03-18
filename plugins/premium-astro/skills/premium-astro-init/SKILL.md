---
name: premium-astro-init
description: Use when scaffolding a new Astro project or adding missing infrastructure. Detects what's missing (Astro project, integrations, Vercel link, project structure, Content Collections scaffold) and sets it up. Triggers on 'init Astro project', 'scaffold Astro app', 'start Astro project', 'setup Astro', 'new Astro site'
---

# Astro Init

Scaffold missing infrastructure for an Astro project. Detection-first: only creates what doesn't exist.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing`.

Present findings:
```
Missing infrastructure:

  infra:              ✗ No Astro project found
  content-collections:✗ No content config
  design-tokens:      ✗ No Tailwind theme
  monetization:       ✗ No billing setup

Already exists:
  output-mode:        ✓ hybrid mode configured
  islands-hydration:  ⚠ (use /premium-astro-configure to fix)

Init all missing? Or pick areas.
```

## Step 2: Astro Project Init

If `infra` is missing:

### 2.1 Create Astro Project

```bash
npm create astro@latest -- --template minimal --install --git --typescript strict
```

### 2.2 Install Core Integrations

```bash
npx astro add react tailwind vercel sitemap
npm install @clerk/astro
```

This configures in `astro.config.mjs`:
- `@astrojs/react` — for interactive islands
- `@astrojs/tailwind` — Tailwind v4 styling
- `@astrojs/vercel` — deployment adapter
- `@astrojs/sitemap` — SEO sitemap generation
- `@clerk/astro` — authentication

### 2.3 Project Structure

Create the standard directory layout:

```
src/
├── actions/           # Astro Actions (server mutations)
├── components/
│   ├── astro/         # Static .astro components (zero JS)
│   └── react/         # React islands (interactive, client:*)
├── content/
│   └── config.ts      # Content Collections schema
├── layouts/
│   └── BaseLayout.astro
├── lib/
│   ├── db/            # Drizzle ORM + migrations
│   ├── billing/       # Payment abstraction
│   ├── email/         # Transactional email templates
│   └── trpc/          # tRPC router definitions
├── pages/
│   ├── api/           # API routes + tRPC handler
│   └── index.astro
└── styles/
    └── app.css        # Tailwind v4 + theme tokens
```

### 2.4 Verify

```bash
npm run build
```

Must exit 0 before proceeding.

## Step 3: Vercel Connection

If Vercel not linked:

```bash
vercel link
vercel env pull .env.local
```

Verify: `vercel deploy --prebuilt` succeeds or `vercel dev` starts correctly.

## Step 4: Content Collections Scaffold

If `content-collections` is missing:

Create `src/content/config.ts` with placeholder schema:

```typescript
import { defineCollection, z } from 'astro:content';

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
```

Create a sample content file in `src/content/blog/` to verify the pipeline.

## Step 5: Design Tokens Scaffold

If `design-tokens` is missing:

Create the **scaffold only** — placeholder tokens. Actual design choices are made by `/premium-astro-create`.

In `src/styles/app.css`:
```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(0.6 0.2 250);
  --color-secondary: oklch(0.7 0.15 200);
  --color-accent: oklch(0.65 0.25 330);
  --color-background: oklch(0.98 0 0);
  --color-surface: oklch(1 0 0);
  --color-foreground: oklch(0.15 0 0);
  --color-muted: oklch(0.55 0 0);
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
}
```

## Step 6: Base Layout

Create `src/layouts/BaseLayout.astro` with View Transitions:

```astro
---
import { ViewTransitions } from 'astro:transitions';
import '../styles/app.css';

interface Props {
  title: string;
  description?: string;
}

const { title, description } = Astro.props;
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content={description} />
    <title>{title}</title>
    <ViewTransitions />
  </head>
  <body>
    <slot />
  </body>
</html>
```

## Step 7: CLAUDE.md

If no CLAUDE.md exists or build commands section is missing:

```markdown
## Build Commands
- Install dependencies: npm install
- Dev server: npm run dev
- Build: npm run build (or astro build)
- Preview build: npm run preview

## Architecture Rules
- .astro files for ALL static content (zero JS shipped)
- React components (.tsx) ONLY inside client:* islands
- DaisyUI 5 classes for static components in .astro files (CSS-only, zero JS)
- Tailwind UI headless components + Framer Motion ONLY inside React islands
- All business logic in src/lib/ services, never in Actions or API routes directly
- Content Collections for all structured content, always typed with Zod schemas
```

## Step 8: Verify

Run `npm run build` to confirm everything works together. Report what was created.
