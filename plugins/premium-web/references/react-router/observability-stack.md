# Observability Stack Reference -- Premium React Router v7 on Vercel

This reference covers the full observability setup for a premium React Router v7
application deployed on Vercel: error tracking, product analytics, performance
monitoring, and audit tooling.

---

## 1. Sentry Setup (@sentry/react + Vite Plugin)

### Installation

```bash
npm install @sentry/react @sentry/vite-plugin
```

### Vite Plugin Configuration

```typescript
// vite.config.ts
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    sourcemap: true, // Required for Sentry source maps
  },
  plugins: [
    reactRouter(),
    sentryVitePlugin({
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
});
```

### Client-Side Initialization

```typescript
// app/lib/sentry.client.ts
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
});
```

Import in your entry client file:

```typescript
// app/entry.client.tsx
import "./lib/sentry.client";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

hydrateRoot(document, <HydratedRouter />);
```

### Server-Side Initialization

```typescript
// app/lib/sentry.server.ts
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 1.0,
});
```

Import in your entry server file:

```typescript
// app/entry.server.tsx
import "./lib/sentry.server";
// ... rest of server entry
```

### ErrorBoundary Integration

React Router v7 has built-in `ErrorBoundary` support per route. Wire Sentry
into the root error boundary:

```typescript
// app/root.tsx
import * as Sentry from "@sentry/react";
import { isRouteErrorResponse, useRouteError } from "react-router";

export function ErrorBoundary() {
  const error = useRouteError();

  if (!isRouteErrorResponse(error)) {
    Sentry.captureException(error);
  }

  return (
    <html>
      <head><title>Error</title></head>
      <body>
        <h1>Something went wrong</h1>
        {isRouteErrorResponse(error) ? (
          <p>{error.status} {error.statusText}</p>
        ) : (
          <p>An unexpected error occurred</p>
        )}
      </body>
    </html>
  );
}
```

### Source Maps

Source maps upload automatically during `vite build` when `SENTRY_AUTH_TOKEN` is
set. On Vercel, add the token in environment variables.

---

## 2. PostHog Setup (Product Analytics + Feature Flags)

### Client-Side Provider

```typescript
// app/components/posthog-provider.tsx
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useEffect } from "react";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    posthog.init(import.meta.env.VITE_POSTHOG_KEY!, {
      api_host: import.meta.env.VITE_POSTHOG_HOST ?? "https://us.i.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: false, // handled manually for SPA navigation
      session_recording: {
        recordCrossOriginIframes: true,
      },
    });
  }, []);

  return <PHProvider client={posthog}>{children}</PHProvider>;
}
```

### Initialize in Root Loader + Layout

Pass PostHog config from the root loader so environment variables stay server-side:

```typescript
// app/root.tsx
export async function loader() {
  return {
    posthogKey: process.env.VITE_POSTHOG_KEY,
    posthogHost: process.env.VITE_POSTHOG_HOST ?? "https://us.i.posthog.com",
  };
}

export default function App() {
  return (
    <html>
      <head><Meta /><Links /></head>
      <body>
        <PostHogProvider>
          <Outlet />
        </PostHogProvider>
        <ScrollRestoration /><Scripts />
      </body>
    </html>
  );
}
```

### Server-Side Tracking

```typescript
// lib/posthog-server.ts
import { PostHog } from "posthog-node";

const posthogServer = new PostHog(process.env.POSTHOG_API_KEY!, {
  host: process.env.POSTHOG_HOST ?? "https://us.i.posthog.com",
  flushAt: 1,
  flushInterval: 0,
});

export { posthogServer };
```

Use in loaders and actions:

```typescript
import { posthogServer } from "~/lib/posthog-server";

posthogServer.capture({
  distinctId: userId,
  event: "checkout_completed",
  properties: { plan: "pro", amount: 2999 },
});
```

### Feature Flags (A/B Testing)

```typescript
const showNewCheckout = posthog.isFeatureEnabled("new-checkout");
```

Server-side flag evaluation:

```typescript
const flagValue = await posthogServer.getFeatureFlag("new-checkout", userId);
```

### Hosting and Pricing

- **Cloud free tier**: 1M events/mo, 5K session recordings/mo
- **Self-hosted option**: Docker Compose deployment, approximately $5/mo on Railway

---

## 3. Vercel Analytics + Speed Insights

### Setup

```typescript
// app/root.tsx
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

export default function App() {
  return (
    <html>
      <head><Meta /><Links /></head>
      <body>
        <Outlet />
        <Analytics />
        <SpeedInsights />
        <ScrollRestoration /><Scripts />
      </body>
    </html>
  );
}
```

- Zero-config: works automatically on all Vercel deployments
- Free for all Vercel teams (Pro and Hobby)
- Core Web Vitals monitoring included out of the box
- Page view and custom event tracking via `track()` from `@vercel/analytics`

---

## 4. Firebase Option (If Firebase Ecosystem Chosen)

If the project uses Firebase for auth, database, or hosting, use the Firebase
observability stack instead of or alongside the above:

- **Firebase Analytics**: automatic screen tracking, custom events
- **Crashlytics**: crash reporting (primarily mobile, limited web support)
- **Remote Config**: server-driven feature flags and A/B testing

Prefer Firebase CLI plus any available MCP support for Firebase-specific setup, and follow `references/shared/tool-first-auth-gates.md` before any mutation. If the needed automation surface is missing, use `/find-skills` before falling back to manual console work.

---

## 5. Performance Audit Checklist

### Lighthouse CI

```bash
npm install -D @lhci/cli
```

Add to your CI pipeline (e.g., GitHub Actions):

```yaml
- name: Lighthouse CI
  run: |
    npx lhci autorun --config=lighthouserc.json
```

### Bundle Analysis

Use `rollup-plugin-visualizer` for Vite-based bundle analysis:

```bash
npm install -D rollup-plugin-visualizer
```

```typescript
// vite.config.ts
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  plugins: [
    reactRouter(),
    process.env.ANALYZE === "true" &&
      visualizer({ open: true, gzipSize: true, brotliSize: true }),
  ].filter(Boolean),
});
```

Run with `ANALYZE=true vite build` to generate bundle reports.

### Drizzle Query Logging

Enable query logging in development to detect slow queries:

```typescript
import { drizzle } from "drizzle-orm/neon-http";

const db = drizzle(sql, {
  logger: process.env.NODE_ENV === "development",
});
```

Monitor queries exceeding 100ms and add database indexes accordingly.

### Core Web Vitals Targets

| Metric | Target    | Description                    |
| ------ | --------- | ------------------------------ |
| LCP    | < 2.5s    | Largest Contentful Paint       |
| INP    | < 200ms   | Interaction to Next Paint      |
| CLS    | < 0.1     | Cumulative Layout Shift        |

### Bundle Size Budget

- Main chunk: < 100KB gzipped
- Total first-load JS: < 200KB gzipped
- Enforce with `performance.budgets` in Lighthouse CI config
