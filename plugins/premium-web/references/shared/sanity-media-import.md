# Sanity Photo Import Pipeline

An interactive 8-step workflow. Execute each step in sequence. Confirm with
the user before steps that incur costs or make irreversible changes.

## Prerequisites

Check these tools before starting:
```bash
which magick       # ImageMagick 7+ (brew install imagemagick)
which vercel       # Vercel CLI (npm i -g vercel)
aws sts get-caller-identity  # AWS CLI with bedrock:InvokeModel permission
```

Required env vars (pulled in Step 5):
- `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_WRITE_TOKEN`
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`

If schema types are not yet defined, run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (configure mode) (or
`npx skills use feeling-mindful/feeling-mindful-plugins@astro` (configure mode)) and select Sanity — see
`references/shared/sanity.md` for the heroImage, person, gallery, and
beforeAfter document types.

---

## Step 1: Identify the drop folder

Ask the user: "Where is the photo folder?" (default: `./photos`)

List all image files (jpg, jpeg, png, webp, heic) recursively. Report the
count. If empty, stop and ask the user to add photos.

---

## Step 2: Analyze — build the manifest

Read each image using your vision capability. For each image, produce a JSON
record:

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

**Category values:**
| Value | When to use |
|-------|-------------|
| `hero` | Strong wide-format image suitable for a page hero |
| `people` | Clear human face(s) — About page candidates |
| `gallery` | General collection image |
| `product` | Product on a background that should be removed |
| `before-after` | Pairs with matching subject at different times |
| `vibe` | Mood/atmosphere shot (office, location, texture) |
| `background` | Background-only image needing extension or variation |

After analyzing all images, write the full manifest to
`<drop-folder>/manifest.json`.

Display a summary table:
| File | Category | Person? | Pair? | Alt |
|------|----------|---------|-------|-----|

Identify pairs: images with matching subjects → set `isPair: true` and assign
a shared `pairId` (e.g. `"pair-kitchen-01"`).

Ask the user: "Does this look right? (y / edit manifest.json and continue / skip Bedrock processing)"

---

## Step 3: Bedrock image processing

> ⚠️ This step calls AWS Bedrock (~$0.01–$0.08 per image). Confirm with the
> user before proceeding.

For each manifest entry, choose a model and operation by category:

| Category | Model ID | Operation |
|----------|----------|-----------|
| `hero` | `amazon.nova-canvas-v1:0` | Outpaint to 1920×1080, color-condition with brand hex |
| `background` | `amazon.nova-canvas-v1:0` | Outpaint to 1920×1080 |
| `people` | `amazon.titan-image-generator-v2:0` | Background removal |
| `product` | `amazon.nova-canvas-v1:0` | Background removal + clean backdrop |
| `before-after` | `amazon.titan-image-generator-v2:0` | Background removal |
| `vibe` / `gallery` | `stability.stable-image-core-v1:0` | Light enhancement |

**Pre-processing (required by Bedrock):**
```bash
# Flatten transparency and normalize dimensions to multiples of 16
magick "<input>" -background white -flatten \
  -resize "$(magick identify -format '%[fx:int(w/16)*16]x%[fx:int(h/16)*16]!' "$input")" \
  /tmp/bedrock-input.png
```

**AWS SDK pattern (Node.js / TypeScript):**
```ts
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime'
import fs from 'fs'

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION ?? 'us-east-1' })

// Nova Canvas — background removal
async function removeBackground(imagePath: string): Promise<Buffer> {
  const base64 = fs.readFileSync(imagePath).toString('base64')
  const body = JSON.stringify({
    taskType: 'BACKGROUND_REMOVAL',
    backgroundRemovalParams: { image: base64 },
  })
  const response = await client.send(new InvokeModelCommand({
    modelId: 'amazon.nova-canvas-v1:0',
    body,
    contentType: 'application/json',
    accept: 'application/json',
  }))
  const result = JSON.parse(Buffer.from(response.body).toString())
  return Buffer.from(result.images[0], 'base64')
}

// Nova Canvas — outpainting to target dimensions
async function outpaint(imagePath: string, width: number, height: number): Promise<Buffer> {
  const base64 = fs.readFileSync(imagePath).toString('base64')
  const body = JSON.stringify({
    taskType: 'OUTPAINTING',
    outPaintingParams: {
      image: base64,
      maskPrompt: 'background',
      outPaintingMode: 'DEFAULT',
      text: 'Extend the background naturally, matching existing lighting and atmosphere',
      negativeText: 'watermark, text, logo, artifacts',
    },
    imageGenerationConfig: { width, height, cfgScale: 6.5, seed: 42 },
  })
  const response = await client.send(new InvokeModelCommand({
    modelId: 'amazon.nova-canvas-v1:0',
    body,
    contentType: 'application/json',
    accept: 'application/json',
  }))
  const result = JSON.parse(Buffer.from(response.body).toString())
  return Buffer.from(result.images[0], 'base64')
}

// Titan v2 — background removal
async function titanRemoveBackground(imagePath: string): Promise<Buffer> {
  const base64 = fs.readFileSync(imagePath).toString('base64')
  const body = JSON.stringify({
    taskType: 'BACKGROUND_REMOVAL',
    backgroundRemovalParams: { image: base64 },
  })
  const response = await client.send(new InvokeModelCommand({
    modelId: 'amazon.titan-image-generator-v2:0',
    body,
    contentType: 'application/json',
    accept: 'application/json',
  }))
  const result = JSON.parse(Buffer.from(response.body).toString())
  return Buffer.from(result.images[0], 'base64')
}
```

Save processed output to `<drop-folder>/processed/<slug>/processed.png`.

If Bedrock returns an error, log it and continue. Report all failures at Step 8.

---

## Step 4: ImageMagick post-processing

For each image (use Bedrock output if available, original otherwise), generate
three WebP variants:

```bash
INPUT="<drop-folder>/processed/<slug>/processed.png"  # or original path
OUT="<drop-folder>/processed/<slug>"

# Hero — 1920×1080, center-cropped
magick "$INPUT" -resize 1920x1080^ -gravity Center -extent 1920x1080 \
  -strip -quality 85 "$OUT/hero.webp"

# Card — 800×600
magick "$INPUT" -resize 800x600^ -gravity Center -extent 800x600 \
  -strip -quality 85 "$OUT/card.webp"

# Thumbnail — 400×300
magick "$INPUT" -resize 400x300^ -gravity Center -extent 400x300 \
  -strip -quality 85 "$OUT/thumb.webp"
```

The `-strip` flag removes all EXIF metadata (GPS, device info, timestamps).

---

## Step 5: Pull Sanity credentials from Vercel

```bash
vercel env pull .env.local
```

This writes `SANITY_PROJECT_ID`, `SANITY_DATASET`, and `SANITY_API_WRITE_TOKEN`
to `.env.local`.

If the project is not linked: run `vercel link` first, then re-run `vercel env pull`.

If credentials are not on Vercel yet, add them:
```bash
vercel env add SANITY_API_WRITE_TOKEN
# paste the write token from Sanity dashboard → Manage → API → Tokens
```

---

## Step 6: Upload assets to Sanity

For each manifest entry, upload all three WebP variants:

```ts
import { createClient } from '@sanity/client'
import fs from 'fs'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID!,
  dataset: process.env.SANITY_DATASET ?? 'production',
  token: process.env.SANITY_API_WRITE_TOKEN!,
  apiVersion: '2024-01-01',
  useCdn: false,
})

async function uploadVariants(
  slug: string,
  dir: string
): Promise<Record<string, string>> {
  const variants: Record<string, string> = {}
  for (const size of ['hero', 'card', 'thumb'] as const) {
    const filePath = `${dir}/${size}.webp`
    if (!fs.existsSync(filePath)) continue
    const asset = await client.assets.upload(
      'image',
      fs.createReadStream(filePath),
      { filename: `${slug}-${size}.webp` }
    )
    variants[size] = asset._id
  }
  return variants
}
```

Store the returned asset IDs (e.g. `image-abc123-800x600-webp`) — you need
them in Step 7 to build Sanity image references.

---

## Step 7: Create Sanity documents

After uploading, create documents based on category. Use the asset IDs from
Step 6 as `_ref` values.

**`people` → person document:**
```ts
await client.create({
  _type: 'person',
  name: entry.suggestedSlug.replace(/-/g, ' '),
  headshot: {
    _type: 'image',
    asset: { _type: 'reference', _ref: variants.hero },
  },
})
```

**`hero` / `background` → heroImage document:**
```ts
await client.create({
  _type: 'heroImage',
  slug: { _type: 'slug', current: entry.suggestedSlug },
  image: {
    _type: 'image',
    asset: { _type: 'reference', _ref: variants.hero },
  },
  alt: entry.suggestedAlt,
})
```

**`before-after` pairs → beforeAfter document (one per pair):**
Group manifest entries by `pairId`. For each pair, the first entry is "before"
and the second is "after":
```ts
await client.create({
  _type: 'beforeAfter',
  title: pairId.replace(/-/g, ' '),
  before: { _type: 'image', asset: { _type: 'reference', _ref: beforeVariants.hero } },
  after:  { _type: 'image', asset: { _type: 'reference', _ref: afterVariants.hero } },
  beforeLabel: 'Before',
  afterLabel: 'After',
})
```

**Everything else → gallery document (one per category):**
Group remaining entries by category. Create one gallery document per group:
```ts
await client.create({
  _type: 'gallery',
  title: category.charAt(0).toUpperCase() + category.slice(1),
  category,
  images: entries.map(e => ({
    _type: 'image',
    _key: e.suggestedSlug,
    asset: { _type: 'reference', _ref: variantMap[e.suggestedSlug].hero },
  })),
})
```

---

## Step 8: Report results

Display a summary after all documents are created:

```
✅ Uploaded: N images (N×3 variants)
✅ Created: N person document(s)
✅ Created: N heroImage document(s)
✅ Created: N beforeAfter document(s)
✅ Created: N gallery document(s)
❌ Failed: <filename> — <error message>

Open Sanity Studio to review:
  Embedded: http://localhost:3000/studio
  Deployed: https://<project>.sanity.studio

To add more photos, drop them in the folder and re-run this workflow.
Existing assets will not be duplicated (Sanity deduplicates by content hash).
```
