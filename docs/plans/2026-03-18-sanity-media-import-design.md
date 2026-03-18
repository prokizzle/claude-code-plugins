# Sanity Studio + Photo Import Pipeline Design

**Date:** 2026-03-18
**Scope:** `plugins/premium-web` — new shared Sanity references, updated configure workflows, new `sanity-import` sub-command

---

## Goal

Add two capabilities to `premium-web`:

1. **Sanity Studio setup** — install, schema, Visual Editing, env vars
2. **Photo import pipeline** — process a drop folder of photos through AI analysis, Bedrock image editing, ImageMagick conversion, and Sanity asset upload

Both capabilities surface through the existing router pattern: new reference docs in `references/shared/`, new sub-commands on the nextjs and astro routers, and updated configure workflows.

---

## Architecture

### New files

```
plugins/premium-web/references/shared/
  sanity.md               — Studio setup and configuration
  sanity-media-import.md  — Photo processing pipeline

plugins/premium-web/skills/nextjs/SKILL.md   — add sanity-import sub-command
plugins/premium-web/skills/astro/SKILL.md    — add sanity-import sub-command
plugins/premium-web/references/nextjs/configure.md  — add Sanity section
plugins/premium-web/references/astro/configure.md   — add Sanity section
plugins/premium-web/references/api/media.md  — add callout to sanity-import
```

---

## Reference Doc 1: `sanity.md` — Studio Setup

Covers setup for both Next.js and Astro. Content:

**Installation**
- `@sanity/client`, `next-sanity` (Next.js) or `@sanity/astro` (Astro)
- `sanity.config.ts` scaffold with project ID, dataset, title
- Studio embedded at `/studio` route (Next.js App Router) or standalone deploy (Astro)

**Schema design** — four document types for the photo import workflow:
- `heroImage` — page hero with alt, caption, focal point
- `person` — name, role, headshot, bio (for About page)
- `gallery` — ordered image collection with category tag
- `beforeAfter` — paired images with labels

**Environment variables**
- `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`
- Pattern for Vercel: add via dashboard or `vercel env add`, then `vercel env pull .env.local`

**Visual Editing + Content Link**
- Enable Vercel Content Source Maps via `@sanity/next-loader` / `@sanity/astro`
- Draft mode route handler (`/api/draft/route.ts`)
- Vercel toolbar integration for in-context editing

---

## Reference Doc 2: `sanity-media-import.md` — Photo Pipeline

A step-by-step workflow. The user drops photos into a local folder, then runs this skill.

### Step 1 — Analyze (Claude vision)

Read every image in the drop folder. For each image, produce a JSON record:

```json
{
  "path": "photos/team-retreat-01.jpg",
  "category": "people",
  "tags": ["team", "outdoor", "candid"],
  "isPersonPhoto": true,
  "isPair": false,
  "pairId": null,
  "suggestedSlug": "team-retreat-01",
  "suggestedAlt": "Team members gathered outdoors at company retreat"
}
```

Categories: `hero`, `people`, `gallery`, `product`, `before-after`, `vibe`, `background`.

Write the full manifest to `photos/manifest.json`.

### Step 2 — Sequential review

Using the manifest, identify:
- **Pairs**: images with matching subjects at different times → set `isPair: true`, assign shared `pairId`
- **People photos**: candidates for the About page → flag `isPersonPhoto: true`
- **Hero candidates**: strong wide-format images → flag `category: hero`

Present the manifest to the user for confirmation before processing.

### Step 3 — Bedrock processing (per-image, based on category)

| Category | Model | Operation |
|----------|-------|-----------|
| `hero` / `background` | Nova Canvas (`amazon.nova-canvas-v1:0`) | Outpainting to widescreen + color conditioning with brand hex palette |
| `people` | Titan v2 (`amazon.titan-image-generator-v2:0`) | Background removal |
| `product` | Nova Canvas | Background removal + clean white/brand backdrop via inpainting |
| `vibe` / `gallery` | Stability Image Core | Style transfer or light enhancement |
| `before-after` | Titan v2 | Normalize both images (background, lighting) |

**Credentials:** `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` from env.
**SDK:** `@aws-sdk/client-bedrock-runtime` — `InvokeModelCommand`.

**Pre-processing constraints (required by Bedrock):**
- Nova Canvas: strip transparency, dimensions must be multiples of 16
- Titan: prompt ≤ 512 chars, mask must be pure black/white PNG
- Stable Image Ultra: input 640–1536 px per side

### Step 4 — ImageMagick post-processing

For each processed image:

```bash
# Convert to WebP, generate three size variants
magick input.png -resize 1920x1080^ -gravity Center -extent 1920x1080 hero.webp
magick input.png -resize 800x600^  -gravity Center -extent 800x600  card.webp
magick input.png -resize 400x300^  -gravity Center -extent 400x300  thumb.webp
magick input.png -strip  # remove EXIF
```

Output structure: `photos/processed/<slug>/hero.webp`, `card.webp`, `thumb.webp`.

### Step 5 — Pull Sanity credentials from Vercel

```bash
vercel env pull .env.local
```

Reads `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_WRITE_TOKEN` from Vercel project env vars into `.env.local`.

### Step 6 — Upload to Sanity

For each image in the manifest:

```ts
import { createClient } from '@sanity/client'
import fs from 'fs'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET,
  token: process.env.SANITY_API_WRITE_TOKEN,
  apiVersion: '2024-01-01',
  useCdn: false,
})

// Upload each variant
const asset = await client.assets.upload(
  'image',
  fs.createReadStream('photos/processed/hero.webp'),
  { filename: 'hero.webp' }
)
```

### Step 7 — Create Sanity documents

After uploading assets, create the matching documents:

- `people` photos → `person` documents with headshot asset reference
- `hero` photos → `heroImage` documents
- `before-after` pairs → `beforeAfter` documents with both asset references
- Everything else → `gallery` documents grouped by category

Present a summary to the user: documents created, any failures, Sanity Studio URL.

---

## Router changes

### nextjs/SKILL.md and astro/SKILL.md

Add one row to the sub-command table:

```
| sanity-import | references/shared/sanity-media-import.md | Process photo drop folder → Sanity |
```

Add one line to the interactive menu:

```
N. sanity-import  — Process a photo folder through AI analysis, Bedrock editing, and Sanity upload
```

### configure.md (nextjs and astro)

Add a **Sanity CMS** section to the existing Step 5 (CMS Configuration) pointing to `references/shared/sanity.md` for setup. Replaces the current bullet that just lists Sanity as an option with a full walkthrough reference.

### api/media.md

Add a callout near the top:

> **CMS-backed media:** For uploading and managing images through Sanity Studio, use `/premium-web:nextjs sanity-import` or `/premium-web:astro sanity-import`.

---

## Dependencies

| Tool | Purpose |
|------|---------|
| `@sanity/client` | Asset upload and document creation |
| `next-sanity` / `@sanity/astro` | Framework integration |
| `@aws-sdk/client-bedrock-runtime` | Bedrock InvokeModel |
| `imagemagick` (CLI) | Resize, crop, WebP conversion, EXIF strip |
| `vercel` (CLI) | `vercel env pull` for credentials |

---

## Out of scope

- Sanity MCP server integration (future)
- Video asset handling
- Automated re-import on drop folder changes
- Sanity webhook → CDN cache invalidation
