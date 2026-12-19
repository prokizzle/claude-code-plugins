# Sanity Studio + Photo Import Pipeline Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Add Sanity Studio setup and a Bedrock-powered photo import pipeline to premium-web as shared reference docs surfaced via new `sanity-import` sub-commands on the nextjs and astro routers.

**Architecture:** Two new reference docs in `references/shared/` (sanity.md and sanity-media-import.md). The nextjs and astro routers each get one new sub-command. The configure workflows for both frameworks get an expanded Sanity section. No new SKILL.md files — everything routes through the existing router pattern.

**Tech Stack:** Claude Code plugin system (SKILL.md, plugin.json, markdown reference docs), @sanity/client, next-sanity, @sanity/astro, @aws-sdk/client-bedrock-runtime, ImageMagick CLI, Vercel CLI

**Design doc:** `docs/plans/2026-03-18-sanity-media-import-design.md`

---

## Task 1: Create `references/shared/sanity.md`

**Files:**
- Create: `plugins/premium-web/references/shared/sanity.md`

**Step 1: Create the Sanity Studio setup reference doc**

Create `plugins/premium-web/references/shared/sanity.md` with the following content. This is the walkthrough Claude follows when a user runs `/premium-web:nextjs configure` or `/premium-web:astro configure` and chooses Sanity.

Structure:
- **Section 1: Installation** — framework-specific packages, sanity.config.ts scaffold, embedded vs standalone Studio
- **Section 2: Environment variables** — which vars are needed, how to pull from Vercel
- **Section 3: Schema design** — four document types used by the photo import pipeline
- **Section 4: Visual Editing + Content Link** — draft mode route handler, Vercel toolbar integration
- **Section 5: Next steps** — point to `references/shared/sanity-media-import.md` for photo import

Content to include:

```markdown
# Sanity Studio Setup

## Step 1: Install packages

**Next.js:**
\`\`\`bash
npm install @sanity/client next-sanity @sanity/image-url
npx sanity@latest init --env --create-project "My Project" --dataset production
\`\`\`

**Astro:**
\`\`\`bash
npm install @sanity/client @sanity/astro @sanity/image-url
npx sanity@latest init --env --create-project "My Project" --dataset production
\`\`\`

`npx sanity init` creates `.env.local` with `NEXT_PUBLIC_SANITY_PROJECT_ID`,
`NEXT_PUBLIC_SANITY_DATASET`, and optionally a read token. Add a write token
manually in the Sanity dashboard (Manage > API > Tokens > Add API token, with
Editor permissions) and add it as `SANITY_API_WRITE_TOKEN`.

Push env vars to Vercel:
\`\`\`bash
vercel env add SANITY_PROJECT_ID
vercel env add SANITY_DATASET
vercel env add SANITY_API_READ_TOKEN
vercel env add SANITY_API_WRITE_TOKEN
\`\`\`

## Step 2: Create sanity.config.ts

\`\`\`ts
// sanity.config.ts (repo root or apps/web/)
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './sanity/schema'

export default defineConfig({
  name: 'default',
  title: 'My Project',
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  plugins: [structureTool(), visionTool()],
  schema: { types: schemaTypes },
})
\`\`\`

## Step 3: Embed Studio

**Next.js (App Router) — embed at /studio:**
\`\`\`ts
// app/studio/[[...tool]]/page.tsx
'use client'
import { NextStudio } from 'next-sanity/studio'
import config from '../../../sanity.config'

export default function StudioPage() {
  return <NextStudio config={config} />
}
\`\`\`

**Astro — standalone Studio deploy:**
Sanity Studio can be deployed separately to `studio.yourdomain.com` using
`sanity deploy`. For embedded use in Astro, add the integration:

\`\`\`ts
// astro.config.mjs
import { defineConfig } from 'astro/config'
import sanity from '@sanity/astro'

export default defineConfig({
  integrations: [
    sanity({
      projectId: import.meta.env.PUBLIC_SANITY_PROJECT_ID,
      dataset: import.meta.env.PUBLIC_SANITY_DATASET,
      useCdn: false,
      studioBasePath: '/studio',
    }),
  ],
})
\`\`\`

## Step 4: Schema types

Create `sanity/schema/index.ts` and define these four types used by the photo
import pipeline:

\`\`\`ts
import { defineType, defineField } from 'sanity'

export const heroImage = defineType({
  name: 'heroImage',
  title: 'Hero Image',
  type: 'document',
  fields: [
    defineField({ name: 'slug', type: 'slug', options: { source: 'alt' } }),
    defineField({ name: 'image', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'alt', type: 'string' }),
    defineField({ name: 'caption', type: 'string' }),
  ],
})

export const person = defineType({
  name: 'person',
  title: 'Person',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string' }),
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
    defineField({ name: 'beforeLabel', type: 'string' }),
    defineField({ name: 'afterLabel', type: 'string' }),
  ],
})

export const schemaTypes = [heroImage, person, gallery, beforeAfter]
\`\`\`

## Step 5: Visual Editing (Next.js)

Enable draft mode for Vercel Content Link:

\`\`\`ts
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
\`\`\`

Install `next-sanity` live content loader for real-time Visual Editing:
\`\`\`bash
npm install @sanity/visual-editing
\`\`\`

See `references/nextjs/cms-content-link.md` for full Content Source Maps setup.

## Step 6: Photo import

To import existing photos into Sanity, run `/premium-web:nextjs sanity-import`
(or `/premium-web:astro sanity-import`). See
`references/shared/sanity-media-import.md` for the full pipeline.
```

**Step 2: Validate the file**

```bash
# File exists and is non-empty
wc -l plugins/premium-web/references/shared/sanity.md

# No dead skill references
grep -n "premium-nextjs\|premium-astro" plugins/premium-web/references/shared/sanity.md
# Expected: no output
```

**Step 3: Commit**

```bash
git add plugins/premium-web/references/shared/sanity.md
git commit -m "feat(premium-web): add Sanity Studio setup reference"
```

---

## Task 2: Create `references/shared/sanity-media-import.md`

**Files:**
- Create: `plugins/premium-web/references/shared/sanity-media-import.md`

**Step 1: Create the photo import pipeline reference doc**

Create `plugins/premium-web/references/shared/sanity-media-import.md`.

This is the workflow Claude follows step-by-step when the user runs
`/premium-web:nextjs sanity-import` or `/premium-web:astro sanity-import`.
Write it as an interactive walkthrough — Claude asks for the drop folder path,
then executes each phase in sequence.

Content to include (write the full document):

```markdown
# Sanity Photo Import Pipeline

An interactive workflow. Follow each step in order. Ask for confirmation before
the Bedrock processing step — it incurs AWS charges.

## Prerequisites

Before starting, confirm these tools are available:
\`\`\`bash
which magick       # ImageMagick 7+ (install: brew install imagemagick)
which vercel       # Vercel CLI (install: npm i -g vercel)
aws --version      # AWS CLI configured with bedrock:InvokeModel permission
\`\`\`

Required env vars (will be pulled in Step 5):
- `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_WRITE_TOKEN`
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` (e.g. us-east-1)

## Step 1: Identify the drop folder

Ask the user: "Where is the photo folder? (default: ./photos)"

List all image files (jpg, jpeg, png, webp, heic) in the folder. Report the
count to the user before proceeding.

## Step 2: Analyze — build the manifest

For each image file, use your vision capability to read the image and produce
a JSON record. Accumulate all records into a manifest array.

For each image, determine:
- `category`: one of `hero`, `people`, `gallery`, `product`, `before-after`,
  `vibe`, `background`
- `tags`: 3–6 descriptive tags
- `isPersonPhoto`: true if a human face is clearly visible
- `isPair`: true if this image looks like it pairs with another (before/after)
- `pairId`: assign a shared string ID to matched pairs (e.g. "pair-kitchen-01")
- `suggestedSlug`: kebab-case filename without extension
- `suggestedAlt`: descriptive alt text

Write the manifest to `<drop-folder>/manifest.json`.

After writing, display a summary table to the user:
| File | Category | Person? | Pair? | Alt |
|------|----------|---------|-------|-----|
| ...  | ...      | ...     | ...   | ... |

Ask: "Does this categorization look correct? (y/edit/skip-processing)"

If the user wants to edit, they can update `manifest.json` directly and re-run
this step.

## Step 3: Bedrock processing

> ⚠️ This step calls AWS Bedrock and incurs charges (~$0.01–$0.08 per image).
> Ask the user to confirm before proceeding.

For each image, select the model based on category:

| Category | Model ID | Operation |
|----------|----------|-----------|
| `hero` | `amazon.nova-canvas-v1:0` | Outpaint to 1920×1080, color-condition with brand palette |
| `background` | `amazon.nova-canvas-v1:0` | Outpaint to 1920×1080 |
| `people` | `amazon.titan-image-generator-v2:0` | Background removal |
| `product` | `amazon.nova-canvas-v1:0` | Background removal + clean backdrop |
| `before-after` | `amazon.titan-image-generator-v2:0` | Background removal for both images |
| `vibe` / `gallery` | `stability.stable-image-core-v1:0` | Light enhancement |

**Pre-processing (required before Bedrock):**
- Strip transparency → flatten onto white background
- Resize so dimensions are multiples of 16 (Nova Canvas requirement)
- For Titan: ensure width/height ≤ 1408px

**AWS SDK call pattern (Node.js):**
\`\`\`ts
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime'

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION })

// Nova Canvas — background removal
const body = JSON.stringify({
  taskType: 'BACKGROUND_REMOVAL',
  backgroundRemovalParams: { image: base64Input },
})

const response = await client.send(new InvokeModelCommand({
  modelId: 'amazon.nova-canvas-v1:0',
  body,
  contentType: 'application/json',
  accept: 'application/json',
}))

const result = JSON.parse(Buffer.from(response.body).toString())
const outputBase64 = result.images[0]
\`\`\`

**Titan v2 — background removal:**
\`\`\`ts
const body = JSON.stringify({
  taskType: 'BACKGROUND_REMOVAL',
  backgroundRemovalParams: { image: base64Input },
})
// modelId: 'amazon.titan-image-generator-v2:0'
\`\`\`

**Nova Canvas — outpainting (hero to 1920×1080):**
\`\`\`ts
const body = JSON.stringify({
  taskType: 'OUTPAINTING',
  outPaintingParams: {
    image: base64Input,
    maskPrompt: 'background',
    outPaintingMode: 'DEFAULT',
    text: 'Extend the background naturally, maintaining the same lighting and atmosphere',
    negativeText: 'watermark, text, logo, people',
  },
  imageGenerationConfig: { width: 1920, height: 1080, cfgScale: 6.5, seed: 42 },
})
\`\`\`

If Bedrock returns an error, log it and skip that image. Report failures at
the end.

Save processed images to `<drop-folder>/processed/<slug>/processed.png`.

## Step 4: ImageMagick post-processing

For each processed image (or original if Bedrock was skipped), generate three
WebP variants:

\`\`\`bash
# Hero variant (1920×1080, cropped center)
magick "<input>" -resize 1920x1080^ -gravity Center -extent 1920x1080 \
  -strip -quality 85 "<output-dir>/hero.webp"

# Card variant (800×600)
magick "<input>" -resize 800x600^ -gravity Center -extent 800x600 \
  -strip -quality 85 "<output-dir>/card.webp"

# Thumbnail (400×300)
magick "<input>" -resize 400x300^ -gravity Center -extent 400x300 \
  -strip -quality 85 "<output-dir>/thumb.webp"
\`\`\`

The `-strip` flag removes EXIF metadata (GPS, device info).

Output structure:
\`\`\`
<drop-folder>/
  processed/
    <slug>/
      hero.webp
      card.webp
      thumb.webp
\`\`\`

## Step 5: Pull Sanity credentials from Vercel

\`\`\`bash
vercel env pull .env.local
\`\`\`

This writes `SANITY_PROJECT_ID`, `SANITY_DATASET`, and `SANITY_API_WRITE_TOKEN`
to `.env.local`. If `vercel env pull` fails (not linked to a project), guide
the user to run `vercel link` first.

## Step 6: Upload assets to Sanity

For each slug in the manifest, upload all three variants:

\`\`\`ts
import { createClient } from '@sanity/client'
import fs from 'fs'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET,
  token: process.env.SANITY_API_WRITE_TOKEN,
  apiVersion: '2024-01-01',
  useCdn: false,
})

async function uploadVariants(slug: string, dir: string) {
  const variants: Record<string, string> = {}
  for (const size of ['hero', 'card', 'thumb']) {
    const path = `${dir}/${size}.webp`
    if (!fs.existsSync(path)) continue
    const asset = await client.assets.upload(
      'image',
      fs.createReadStream(path),
      { filename: `${slug}-${size}.webp` }
    )
    variants[size] = asset._id
  }
  return variants
}
\`\`\`

## Step 7: Create Sanity documents

After uploading, create one document per manifest entry based on category:

**people → person document:**
\`\`\`ts
await client.create({
  _type: 'person',
  name: entry.suggestedSlug.replace(/-/g, ' '),
  headshot: { _type: 'image', asset: { _type: 'reference', _ref: variants.hero } },
})
\`\`\`

**hero → heroImage document:**
\`\`\`ts
await client.create({
  _type: 'heroImage',
  slug: { _type: 'slug', current: entry.suggestedSlug },
  image: { _type: 'image', asset: { _type: 'reference', _ref: variants.hero } },
  alt: entry.suggestedAlt,
})
\`\`\`

**before-after pairs → beforeAfter document (one per pair):**
Group manifest entries by `pairId`. Create one document per pair using the
two entries' hero asset IDs.

**gallery, vibe, product, background → gallery document:**
Group by category. Create one `gallery` document per category containing all
images in that group.

## Step 8: Report results

After all documents are created, display a summary:

\`\`\`
✅ Uploaded: 12 images (36 variants)
✅ Created: 3 person documents
✅ Created: 2 heroImage documents
✅ Created: 1 beforeAfter document
✅ Created: 2 gallery documents
❌ Failed: portrait-03.jpg (Bedrock error: image too large)

Open Sanity Studio to review: https://your-project.sanity.studio
Or run the embedded Studio at /studio after starting the dev server.
\`\`\`
```

**Step 2: Validate**

```bash
wc -l plugins/premium-web/references/shared/sanity-media-import.md
# Expected: 100+ lines

grep -n "premium-nextjs\|premium-astro" plugins/premium-web/references/shared/sanity-media-import.md
# Expected: no output (no dead skill refs)
```

**Step 3: Commit**

```bash
git add plugins/premium-web/references/shared/sanity-media-import.md
git commit -m "feat(premium-web): add Sanity photo import pipeline reference"
```

---

## Task 3: Update nextjs router SKILL.md

**Files:**
- Modify: `plugins/premium-web/skills/nextjs/SKILL.md`

**Step 1: Read the current file**

Read `plugins/premium-web/skills/nextjs/SKILL.md` to see the exact current content.

**Step 2: Add `sanity-import` sub-command**

Make two edits:

1. In the sub-command table, add a new row after `research`:
   ```
   | sanity-import | `references/shared/sanity-media-import.md` | Process photo folder → Bedrock → Sanity |
   ```

2. In the interactive menu, add a new numbered item after `research`:
   ```
   8. sanity-import — Process a photo folder through AI analysis, Bedrock editing, and Sanity upload
   ```

3. Update the `description` frontmatter to add `sanity-import` to the accepts list:
   - Before: `Accepts sub-commands: full, init, configure, create, refactor, audit, research.`
   - After: `Accepts sub-commands: full, init, configure, create, refactor, audit, research, sanity-import.`

**Step 3: Validate**

```bash
# Frontmatter has only name and description
head -4 plugins/premium-web/skills/nextjs/SKILL.md

# Description starts with "Use when"
grep "^description:" plugins/premium-web/skills/nextjs/SKILL.md

# Under 300 lines
wc -l plugins/premium-web/skills/nextjs/SKILL.md
# Expected: <50 lines

# sanity-import sub-command present
grep "sanity-import" plugins/premium-web/skills/nextjs/SKILL.md
# Expected: 3 matches (table row, menu item, description)
```

**Step 4: Commit**

```bash
git add plugins/premium-web/skills/nextjs/SKILL.md
git commit -m "feat(premium-web): add sanity-import sub-command to nextjs router"
```

---

## Task 4: Update astro router SKILL.md

**Files:**
- Modify: `plugins/premium-web/skills/astro/SKILL.md`

**Step 1: Read the current file**

Read `plugins/premium-web/skills/astro/SKILL.md`.

**Step 2: Apply the same changes as Task 3**

Same three edits — add `sanity-import` row to sub-command table, add to interactive menu, update description frontmatter.

**Step 3: Validate**

```bash
head -4 plugins/premium-web/skills/astro/SKILL.md
grep "sanity-import" plugins/premium-web/skills/astro/SKILL.md
# Expected: 3 matches
wc -l plugins/premium-web/skills/astro/SKILL.md
# Expected: <50 lines
```

**Step 4: Commit**

```bash
git add plugins/premium-web/skills/astro/SKILL.md
git commit -m "feat(premium-web): add sanity-import sub-command to astro router"
```

---

## Task 5: Expand Sanity section in configure.md (nextjs and astro)

**Files:**
- Modify: `plugins/premium-web/references/nextjs/configure.md`
- Modify: `plugins/premium-web/references/astro/configure.md`

**Step 1: Read both configure.md files**

Read both files in full to understand the current Step 5 CMS section.

**Step 2: Update nextjs/configure.md**

Replace the current Step 5 CMS section (the block starting at "## Step 5: CMS Configuration" through the draft mode bullet) with an expanded version that:

- Keeps the CMS selection matrix reference (`cms-content-link.md`)
- Adds a dedicated **Sanity sub-section** that says:
  > For Sanity setup, read `references/shared/sanity.md` — it covers installation, schema types, Studio embedding at `/studio`, draft mode, and Visual Editing with Vercel Content Link.
- Mentions the photo import workflow:
  > To import existing photos into Sanity, run `/premium-web:nextjs sanity-import`.
- Keeps the draft mode and revalidation bullets

**Step 3: Update astro/configure.md**

Apply the same Sanity section addition. In Astro's case, the Studio is deployed standalone (`sanity deploy`) or embedded via `@sanity/astro` integration — note this distinction.

**Step 4: Validate**

```bash
grep -n "sanity.md\|sanity-import\|shared/sanity" \
  plugins/premium-web/references/nextjs/configure.md \
  plugins/premium-web/references/astro/configure.md
# Expected: at least 2 matches per file
```

**Step 5: Commit**

```bash
git add plugins/premium-web/references/nextjs/configure.md \
        plugins/premium-web/references/astro/configure.md
git commit -m "feat(premium-web): expand Sanity section in configure references"
```

---

## Task 6: Add Sanity callout to api/media.md

**Files:**
- Modify: `plugins/premium-web/references/api/media.md`

**Step 1: Read media.md**

Read `plugins/premium-web/references/api/media.md` to find the right insertion point (near the top, before the upload patterns section).

**Step 2: Add callout**

Insert after the first heading/intro paragraph:

```markdown
> **CMS-backed media:** To upload and manage images through Sanity Studio
> (with AI categorization, Bedrock editing, and WebP conversion), use
> `/premium-web:nextjs sanity-import` or `/premium-web:astro sanity-import`.
> The workflow below covers general media upload patterns for user-uploaded content.
```

**Step 3: Validate**

```bash
grep -n "sanity-import\|sanity" plugins/premium-web/references/api/media.md | head -5
# Expected: the callout lines
```

**Step 4: Commit**

```bash
git add plugins/premium-web/references/api/media.md
git commit -m "feat(premium-web): add Sanity callout to media reference"
```

---

## Task 7: Bump versions and push

**Files:**
- Modify: `plugins/premium-web/.claude-plugin/plugin.json`
- Modify: `.claude-plugin/marketplace.json`

**Step 1: Bump premium-web version**

In `plugins/premium-web/.claude-plugin/plugin.json`, change:
- `"version": "1.1.0"` → `"version": "1.2.0"`

Add `sanity` and `imagemagick` to the keywords array.

**Step 2: Sync marketplace.json**

In `.claude-plugin/marketplace.json`, update the `premium-web` entry:
- `"version": "1.1.0"` → `"version": "1.2.0"`
- Bump marketplace metadata version: `"version": "2.5.0"` → `"version": "2.6.0"`

**Step 3: Validate**

```bash
python3 -c "import json; d=json.load(open('.claude-plugin/marketplace.json')); \
  [print(p['name'], p['version']) for p in d['plugins']]"
# Expected: premium-web 1.2.0
```

**Step 4: Commit and push**

```bash
git add plugins/premium-web/.claude-plugin/plugin.json .claude-plugin/marketplace.json
git commit -m "chore: bump premium-web to 1.2.0 for Sanity + photo import skills"
git push
```

**Step 5: Clear plugin cache**

```bash
rm -rf ~/.claude/plugins/cache/feeling-mindful-plugins/
```

Then run `/reload-plugins` to pick up the new sub-commands.

---

## Final validation

```bash
# All new reference files exist
ls plugins/premium-web/references/shared/
# Expected: design-system.md  observability.md  sanity.md  sanity-media-import.md

# Both routers have sanity-import
grep "sanity-import" plugins/premium-web/skills/nextjs/SKILL.md \
                      plugins/premium-web/skills/astro/SKILL.md

# No dead skill references in new files
grep -r "premium-nextjs-\|premium-astro-" plugins/premium-web/references/shared/
# Expected: no output

# Commits present
git log --oneline -8
```
