# File Upload, Image Processing, and CDN

Handling user-generated media: uploads, processing pipelines, and CDN delivery.

> **CMS-backed media:** For uploading and managing images through Sanity Studio, use `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (sanity-import mode) or `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (sanity-import mode). See `references/shared/sanity-media-import.md` for the full photo import pipeline (AI analysis, Bedrock editing, WebP conversion, Sanity upload).

---

## Upload Patterns

### Option 1: Presigned URL (recommended for large files)
Client uploads directly to storage — bypasses your server, no bandwidth costs.

```
Client → GET /api/upload/presign (your API issues a presigned URL)
Client → PUT [presigned URL] (direct upload to S3/R2)
Client → POST /api/upload/complete (notify your API, trigger processing job)
```

**Advantages**: no file size limits on your server, no bandwidth cost, parallel uploads
**Disadvantages**: slightly more complex client code, CORS config on bucket required

### Option 2: Proxy upload through API
Client sends file to your server, which forwards to storage.

```
Client → POST /api/upload (multipart form data)
Server → PUT S3/R2 (stream the file)
```

**Advantages**: simpler client code, can validate before storing
**Disadvantages**: ties up server bandwidth, Vercel has 4.5MB body limit (use Edge Functions or proxy to avoid)

---

## Storage Providers

| Provider | Egress | S3-compatible | CDN included | Best for |
|----------|--------|---------------|--------------|---------|
| **Cloudflare R2** | Free | Yes | Via Cloudflare | Most apps — zero egress fees |
| **AWS S3** | $0.09/GB | Native | Via CloudFront | AWS stacks, legacy |
| **UploadThing** | Abstraction | No | Yes | DX-first, handles everything |
| **Supabase Storage** | Via Supabase | Yes | Yes | Supabase users |

**Recommendation**: Cloudflare R2 for most new apps (no egress fees, S3-compatible API).

---

## Presigned URL Flow (Cloudflare R2)

### Setup
```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

```typescript
// lib/storage.ts
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function createPresignedUploadUrl(key: string, contentType: string) {
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(r2, command, { expiresIn: 300 }); // 5 minutes to upload
}

export function getPublicUrl(key: string) {
  return `https://${process.env.R2_PUBLIC_DOMAIN}/${key}`;
}
```

### Presign API route
```typescript
// app/api/upload/presign/route.ts
import { auth } from '@clerk/nextjs/server';
import { randomUUID } from 'crypto';
import { createPresignedUploadUrl } from '@/lib/storage';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
  const { userId } = auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { contentType, fileSize, filename } = await request.json();

  // Validate
  if (!ALLOWED_TYPES.includes(contentType)) {
    return NextResponse.json({ error: 'File type not allowed' }, { status: 400 });
  }
  if (fileSize > MAX_SIZE) {
    return NextResponse.json({ error: 'File too large' }, { status: 400 });
  }

  const ext = contentType.split('/')[1];
  const key = `uploads/${userId}/${randomUUID()}.${ext}`;
  const uploadUrl = await createPresignedUploadUrl(key, contentType);

  return NextResponse.json({ uploadUrl, key });
}
```

### Complete upload + trigger processing
```typescript
// app/api/upload/complete/route.ts
export async function POST(request: NextRequest) {
  const { userId } = auth();
  const { key, type } = await request.json(); // type = 'avatar', 'document', etc.

  // Store reference in DB
  const media = await db.media.create({
    data: { userId, key, type, status: 'processing' },
  });

  // Trigger image processing job if it's an image
  if (type === 'avatar') {
    await inngest.send({ name: 'media/process-image', data: { mediaId: media.id, key } });
  }

  return NextResponse.json({ mediaId: media.id, url: getPublicUrl(key) });
}
```

---

## Image Processing Pipeline

### sharp (server-side, recommended for self-hosted)
```bash
npm install sharp
```

```typescript
// inngest/functions/process-image.ts
import sharp from 'sharp';

export const processImage = inngest.createFunction(
  { id: 'process-image', retries: 3 },
  { event: 'media/process-image' },
  async ({ event }) => {
    const { mediaId, key } = event.data;

    // Download original from R2
    const response = await r2.send(new GetObjectCommand({ Bucket: process.env.R2_BUCKET_NAME!, Key: key }));
    const originalBuffer = Buffer.from(await response.Body!.transformToByteArray());

    // Generate variants
    const variants = [
      { suffix: 'thumb', width: 150, height: 150, fit: 'cover' as const },
      { suffix: 'medium', width: 600, height: 600, fit: 'inside' as const },
    ];

    for (const variant of variants) {
      const processed = await sharp(originalBuffer)
        .resize(variant.width, variant.height, { fit: variant.fit })
        .webp({ quality: 85 })
        .toBuffer();

      const variantKey = key.replace(/\.[^.]+$/, `-${variant.suffix}.webp`);
      await r2.send(new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: variantKey,
        Body: processed,
        ContentType: 'image/webp',
      }));
    }

    await db.media.update({ where: { id: mediaId }, data: { status: 'ready' } });
  }
);
```

### Cloudinary (managed, transformation URL API)
```typescript
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({ cloud_name: '...', api_key: '...', api_secret: '...' });

// Upload to Cloudinary (they handle processing)
const result = await cloudinary.uploader.upload(filePath, {
  folder: 'avatars',
  transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
});

// Transformation URLs (resize on-the-fly via URL params)
const thumbUrl = cloudinary.url(result.public_id, { width: 150, height: 150, crop: 'fill' });
```

---

## File Validation

Never trust client-provided MIME types — check magic bytes.

```typescript
import { fileTypeFromBuffer } from 'file-type';

async function validateFileType(buffer: Buffer, declaredType: string): Promise<boolean> {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected) return false;

  // Map allowed declared types to actual MIME types
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  return allowed.includes(detected.mime) && detected.mime === declaredType;
}
```

---

## CDN Configuration

### Cloudflare R2 with public access
1. In R2 dashboard: enable "Public Access" on the bucket
2. Add custom domain: `cdn.yourapp.com` → R2 bucket
3. Set cache rules in Cloudflare: cache all `/cdn.yourapp.com/*` for 1 year

### Cache headers for media
```typescript
// When serving media URLs, set long cache headers on the storage object
await r2.send(new PutObjectCommand({
  Bucket: process.env.R2_BUCKET_NAME!,
  Key: key,
  Body: processed,
  ContentType: 'image/webp',
  CacheControl: 'public, max-age=31536000, immutable', // 1 year, immutable
}));
```

### Size limits by layer
| Layer | Config |
|-------|--------|
| Vercel API routes | 4.5MB body limit (use presigned URLs to bypass) |
| Next.js Edge Functions | No body size limit for streaming |
| Cloudflare R2 presigned | Up to 5TB per object |
| Client-side pre-validation | Check `file.size` before upload, show error early |
