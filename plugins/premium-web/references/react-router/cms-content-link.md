# CMS Integration with Preview Mode

Reference for integrating a headless CMS with preview/draft mode in a premium React Router v7 application.

## CMS Decision Matrix

| CMS | Visual Editing | Self-Hosted | Free Tier | MCP | Lock-in | Best For |
|-----|---------------|-------------|-----------|-----|---------|----------|
| Payload CMS | Yes (live preview) | Yes (MIT) | Unlimited | Yes | None | Full ownership, standalone or co-deployed |
| Sanity | Yes (Content Source Maps) | No | 200K API/mo, 20 users | Yes | Medium | Best managed editing experience |
| TinaCMS | Yes (visual editing) | Yes | 2 users free | No | Low | Git-backed, markdown/MDX heavy sites |

## Draft Mode Setup via Cookie

React Router v7 uses a cookie-based approach for draft/preview mode. A resource
route toggles the cookie, and loaders check it to decide which content to fetch.

### Enable Draft Mode

```typescript
// app/routes/api.draft.ts
import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret");
  const slug = url.searchParams.get("slug") ?? "/";

  if (secret !== process.env.DRAFT_MODE_SECRET) {
    return new Response("Invalid secret", { status: 401 });
  }

  return redirect(slug, {
    headers: {
      "Set-Cookie": "draft=true; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600",
    },
  });
}
```

### Disable Draft Mode

```typescript
// app/routes/api.draft.disable.ts
export async function loader() {
  return new Response("Draft mode disabled", {
    headers: {
      "Set-Cookie": "draft=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    },
  });
}
```

### Check Draft Mode in Loaders

```typescript
// app/lib/draft.server.ts
export function isDraftMode(request: Request): boolean {
  const cookieHeader = request.headers.get("Cookie") ?? "";
  return cookieHeader.includes("draft=true");
}
```

```typescript
// app/routes/$slug.tsx
import type { LoaderFunctionArgs } from "react-router";
import { isDraftMode } from "~/lib/draft.server";

export async function loader({ params, request }: LoaderFunctionArgs) {
  const draft = isDraftMode(request);

  const page = draft
    ? await fetchPageDraft(params.slug!)   // fetch draft content
    : await fetchPagePublished(params.slug!) // fetch published, cacheable

  return { page, isDraft: draft };
}
```

## Payload CMS Setup (Default for Owned Infrastructure)

Payload CMS can run as a standalone service or alongside your React Router v7
app in the same monorepo. It uses its own Express/Vite server and connects
to the same Neon database.

### Installation

```bash
npx create-payload-app@latest   # select "blank" template
# Place in apps/cms if using a monorepo alongside apps/web
```

### Schema Definition

Define collections in `payload.config.ts`:

```typescript
import { buildConfig } from 'payload/config'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

export default buildConfig({
  editor: lexicalEditor(),
  db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL } }),
  collections: [
    {
      slug: 'pages',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'slug', type: 'text', required: true, unique: true },
        { name: 'content', type: 'richText' },
        { name: 'status', type: 'select', options: ['draft', 'published'] },
      ],
    },
    {
      slug: 'posts',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'slug', type: 'text', required: true, unique: true },
        { name: 'author', type: 'relationship', relationTo: 'users' },
        { name: 'body', type: 'richText' },
        { name: 'publishedAt', type: 'date' },
      ],
    },
  ],
})
```

### Multi-Tenant Support

Add a `tenantId` field to every collection that requires tenant isolation:

```typescript
{
  name: 'tenantId',
  type: 'text',
  required: true,
  index: true,
  access: { read: () => true, update: () => false },
  defaultValue: ({ req }) => req.user?.tenantId,
}
```

Apply a global access control hook that filters by `tenantId` so tenants never see each other's data.

## Sanity Setup (Managed Alternative)

Use Sanity when you prefer a managed backend with a polished Studio editing experience.

### GROQ Queries in Loaders

```typescript
// app/lib/sanity.server.ts
import { createClient } from '@sanity/client'

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID!,
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
  stega: { enabled: false }, // enable in draft mode only
})

const draftClient = createClient({
  projectId: process.env.SANITY_PROJECT_ID!,
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: false,
  token: process.env.SANITY_READ_TOKEN!,
  stega: { enabled: true, studioUrl: '/studio' },
  perspective: 'previewDrafts',
})

export function getSanityClient(isDraft: boolean) {
  return isDraft ? draftClient : client;
}

export async function getPage(slug: string, isDraft: boolean) {
  const c = getSanityClient(isDraft);
  return c.fetch(
    `*[_type == "page" && slug.current == $slug][0]{ title, body }`,
    { slug }
  );
}
```

```typescript
// app/routes/$slug.tsx
import type { LoaderFunctionArgs } from "react-router";
import { isDraftMode } from "~/lib/draft.server";
import { getPage } from "~/lib/sanity.server";

export async function loader({ params, request }: LoaderFunctionArgs) {
  const draft = isDraftMode(request);
  const page = await getPage(params.slug!, draft);

  if (!page) throw new Response("Not Found", { status: 404 });
  return { page, isDraft: draft };
}
```

### Sanity Visual Editing

Install the visual editing package:

```bash
npm install @sanity/visual-editing
```

Add the `VisualEditing` component conditionally in your root layout:

```typescript
// app/root.tsx
import { VisualEditing } from "@sanity/visual-editing/react-router";

export default function App() {
  const { isDraft } = useLoaderData<typeof loader>();
  return (
    <html>
      <head><Meta /><Links /></head>
      <body>
        <Outlet />
        {isDraft && <VisualEditing />}
        <ScrollRestoration /><Scripts />
      </body>
    </html>
  );
}
```

### Sanity Studio

Sanity Studio can be embedded as a route in your RR7 app or hosted
separately at `<project>.sanity.studio`.

## On-Demand Revalidation Webhook Pattern

When content is published, a webhook triggers cache invalidation via TanStack
Query. Use an action on a resource route to receive the webhook.

```typescript
// app/routes/api.revalidate.ts
import type { ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  const secret = request.headers.get("x-webhook-secret");
  if (secret !== process.env.REVALIDATION_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { tag } = await request.json();

  // Broadcast a realtime event so connected clients invalidate their TanStack Query cache
  // The client-side listener calls queryClient.invalidateQueries({ queryKey: [tag] })
  await broadcastRealtime("cms-updates", { type: "REVALIDATE", tag });

  return Response.json({ revalidated: true });
}
```

Configure the webhook in your CMS:

- **Payload CMS**: Add an `afterChange` hook to each collection that calls the revalidate endpoint.
- **Sanity**: Create a GROQ-powered webhook in Manage -> API -> Webhooks targeting `/api/revalidate`.
- **TinaCMS**: Use the `onPut` webhook in `.tina/config.ts`.

Tag queries consistently (e.g., `["page", slug]`, `["post", slug]`) so invalidation is granular.
