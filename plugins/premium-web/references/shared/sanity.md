# Sanity Studio Setup

A step-by-step setup workflow. Follow each step in order, adapting to the framework (Next.js or Astro).

## Step 1: Install packages

**Next.js (App Router):**
```bash
npm install @sanity/client next-sanity @sanity/image-url
npx sanity@latest init --env --create-project "My Project" --dataset production
```

**Astro:**
```bash
npm install @sanity/client @sanity/astro @sanity/image-url
npx sanity@latest init --env --create-project "My Project" --dataset production
```

`npx sanity init` creates `.env.local` with `NEXT_PUBLIC_SANITY_PROJECT_ID` and
`NEXT_PUBLIC_SANITY_DATASET` (or `PUBLIC_SANITY_*` for Astro). Add a write token
manually: Sanity dashboard → Manage → API → Tokens → Add API token (Editor
permissions). Save as `SANITY_API_WRITE_TOKEN`.

Push all env vars to Vercel:
```bash
vercel env add SANITY_PROJECT_ID
vercel env add SANITY_DATASET
vercel env add SANITY_API_READ_TOKEN
vercel env add SANITY_API_WRITE_TOKEN
```

## Step 2: Create sanity.config.ts

Place at the project root (or `apps/web/` in a monorepo):

```ts
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './sanity/schema'

export default defineConfig({
  name: 'default',
  title: 'My Project',
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production',
  plugins: [structureTool(), visionTool()],
  schema: { types: schemaTypes },
})
```

## Step 3: Embed Studio

**Next.js — embed at /studio:**
```ts
// app/studio/[[...tool]]/page.tsx
'use client'
import { NextStudio } from 'next-sanity/studio'
import config from '../../../sanity.config'

export const dynamic = 'force-static'

export default function StudioPage() {
  return <NextStudio config={config} />
}
```

Add `/studio` to `middleware.ts` exclusions so it bypasses auth.

**Astro — embed or deploy standalone:**

Embed via integration:
```ts
// astro.config.mjs
import { defineConfig } from 'astro/config'
import sanity from '@sanity/astro'

export default defineConfig({
  integrations: [
    sanity({
      projectId: import.meta.env.PUBLIC_SANITY_PROJECT_ID,
      dataset: import.meta.env.PUBLIC_SANITY_DATASET ?? 'production',
      useCdn: false,
      studioBasePath: '/studio',
    }),
  ],
})
```

Or deploy standalone: `npx sanity deploy` → `https://your-project.sanity.studio`

## Step 4: Define schema types

Create `sanity/schema/index.ts` with these four document types. They are used
by the photo import pipeline (`references/shared/sanity-media-import.md`) and
cover the common content needs: hero images, team members, galleries, and
before/after comparisons.

```ts
import { defineType, defineField } from 'sanity'

export const heroImage = defineType({
  name: 'heroImage',
  title: 'Hero Image',
  type: 'document',
  fields: [
    defineField({ name: 'slug', type: 'slug', options: { source: 'alt' } }),
    defineField({ name: 'image', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'alt', type: 'string', validation: r => r.required() }),
    defineField({ name: 'caption', type: 'string' }),
  ],
})

export const person = defineType({
  name: 'person',
  title: 'Person',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: r => r.required() }),
    defineField({ name: 'role', type: 'string' }),
    defineField({ name: 'headshot', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'bio', type: 'text' }),
  ],
})

export const gallery = defineType({
  name: 'gallery',
  title: 'Gallery',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'category', type: 'string' }),
    defineField({
      name: 'images',
      type: 'array',
      of: [{ type: 'image', options: { hotspot: true } }],
    }),
  ],
})

export const beforeAfter = defineType({
  name: 'beforeAfter',
  title: 'Before / After',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'before', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'after', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'beforeLabel', type: 'string', initialValue: 'Before' }),
    defineField({ name: 'afterLabel', type: 'string', initialValue: 'After' }),
  ],
})

export const schemaTypes = [heroImage, person, gallery, beforeAfter]
```

Register in `sanity.config.ts` (already done above via `schema: { types: schemaTypes }`).

## Step 5: Enable Visual Editing (Next.js)

Visual Editing lets editors click any text or image on the page to open it in
Sanity Studio.

Install the live content loader:
```bash
npm install @sanity/visual-editing
```

Create the draft mode route:
```ts
// app/api/draft/route.ts
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')
  const slug = searchParams.get('slug') ?? '/'

  if (secret !== process.env.DRAFT_MODE_SECRET) {
    return new Response('Invalid secret', { status: 401 })
  }

  ;(await draftMode()).enable()
  redirect(slug)
}
```

Add `DRAFT_MODE_SECRET` to env vars (generate with `openssl rand -hex 32`).

For full Content Source Maps setup (stega encoding, Vercel toolbar pencil
icons), see `references/nextjs/cms-content-link.md`.

## Step 6: Import existing photos

To bulk-import a folder of photos into Sanity — with AI categorization, Amazon
Bedrock image editing, and WebP conversion — run:

> `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (sanity-import mode) or `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (sanity-import mode)

See `references/shared/sanity-media-import.md` for the full pipeline.
