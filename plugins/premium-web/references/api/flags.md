# Feature Flags and Remote Config

Controlled rollouts, kill switches, A/B testing, and remote configuration for apps.

---

## Provider Comparison

| Provider | Free tier | Targeting | Self-host | Best for |
|----------|-----------|-----------|-----------|---------|
| **PostHog** | 1M events/month | Users, cohorts, % rollout | Yes | Apps already using PostHog analytics |
| **LaunchDarkly** | 1k context/month | Enterprise-grade, complex rules | No | Enterprise teams, complex targeting |
| **Unleash** | Unlimited (self-hosted) | User, session, IP, custom | Yes | Self-hosted requirement |
| **Custom (JSON in DB/env)** | Free | Simple on/off | N/A | Kill switches, simple toggles |

**Recommendation**:
- Using PostHog for analytics → use PostHog Flags (no extra provider)
- Need simple kill switches → custom implementation (zero overhead)
- Enterprise targeting needs → LaunchDarkly

---

## PostHog Feature Flags

### Setup
```bash
npm install posthog-node   # server-side
npm install posthog-js     # client-side
```

### Server-side evaluation
```typescript
// lib/flags.ts
import { PostHog } from 'posthog-node';

const posthog = new PostHog(process.env.POSTHOG_API_KEY!, {
  host: process.env.POSTHOG_HOST ?? 'https://app.posthog.com',
});

export async function isFeatureEnabled(flagKey: string, userId: string): Promise<boolean> {
  const enabled = await posthog.isFeatureEnabled(flagKey, userId);
  return enabled ?? false;
}

export async function getFeatureFlagPayload(flagKey: string, userId: string) {
  return posthog.getFeatureFlagPayload(flagKey, userId);
}

// Flush on shutdown (important for serverless)
export async function shutdownPostHog() {
  await posthog.shutdown();
}
```

### Usage in API routes
```typescript
export async function GET(request: NextRequest) {
  const { userId } = auth();

  const showNewDashboard = await isFeatureEnabled('new-dashboard', userId!);

  if (showNewDashboard) {
    return NextResponse.json({ dashboard: 'v2', features: [...] });
  }

  return NextResponse.json({ dashboard: 'v1', features: [...] });
}
```

### Client-side (Next.js)
```typescript
// providers/posthog-provider.tsx
'use client';
import posthog from 'posthog-js';
import { PostHogProvider } from 'posthog-js/react';
import { useEffect } from 'react';

export function PHProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
      api_host: '/ingest', // proxy through your domain for ad-blocker resistance
      loaded: (posthog) => {
        if (process.env.NODE_ENV === 'development') posthog.debug();
      },
    });
  }, []);

  return <PostHogProvider client={posthog}>{children}</PostHogProvider>;
}

// Use in components
import { useFeatureFlagEnabled } from 'posthog-js/react';

function MyComponent() {
  const showNewFeature = useFeatureFlagEnabled('new-feature');
  return showNewFeature ? <NewFeature /> : <OldFeature />;
}
```

---

## Custom Feature Flag Implementation

For simple kill switches and boolean toggles without a third-party provider:

### Schema
```sql
CREATE TABLE feature_flags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key         TEXT UNIQUE NOT NULL,     -- 'new_checkout', 'dark_mode'
  enabled     BOOLEAN NOT NULL DEFAULT false,
  rollout_pct INTEGER DEFAULT 100,      -- 0-100, for percentage rollouts
  description TEXT,
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_by  TEXT                      -- who last changed this
);
```

### Implementation
```typescript
// lib/flags.ts
import { db } from './db';
import { createHash } from 'crypto';

// Cache flags for 30 seconds to avoid DB hit on every request
let flagCache: Map<string, { enabled: boolean; rolloutPct: number }> = new Map();
let cacheExpiry = 0;

async function getFlags() {
  if (Date.now() > cacheExpiry) {
    const flags = await db.featureFlag.findMany();
    flagCache = new Map(flags.map(f => [f.key, { enabled: f.enabled, rolloutPct: f.rolloutPct }]));
    cacheExpiry = Date.now() + 30_000; // 30 second cache
  }
  return flagCache;
}

export async function isEnabled(flagKey: string, userId?: string): Promise<boolean> {
  const flags = await getFlags();
  const flag = flags.get(flagKey);

  if (!flag || !flag.enabled) return false;
  if (flag.rolloutPct === 100) return true;
  if (!userId) return false;

  // Consistent percentage rollout based on userId + flagKey hash
  const hash = createHash('sha256').update(`${userId}:${flagKey}`).digest('hex');
  const bucket = parseInt(hash.slice(0, 8), 16) % 100;
  return bucket < flag.rolloutPct;
}
```

### Admin API for toggling
```typescript
// app/api/admin/flags/[key]/route.ts
// Protect this with admin auth middleware
export async function PATCH(request: NextRequest, { params }: { params: { key: string } }) {
  const { enabled, rolloutPct } = await request.json();

  await db.featureFlag.upsert({
    where: { key: params.key },
    create: { key: params.key, enabled, rolloutPct: rolloutPct ?? 100 },
    update: { enabled, rolloutPct: rolloutPct ?? 100, updatedAt: new Date() },
  });

  return NextResponse.json({ success: true });
}
```

---

## Remote Config for Mobile Apps

Separate from feature flags — key-value configuration delivered to the app without requiring an app update.

### Common remote config values
| Key | Type | Use |
|-----|------|-----|
| `minimum_app_version` | string | Force update below this version |
| `force_update_required` | boolean | Show blocking update screen |
| `maintenance_mode` | boolean | Show maintenance screen |
| `api_base_url` | string | Switch API endpoints without update |
| `paywall_copy.headline` | string | A/B test paywall text |
| `feature_refresh_interval_ms` | number | Control polling frequency |

### Implementation
```typescript
// app/api/config/route.ts
export async function GET(request: NextRequest) {
  const appVersion = request.headers.get('x-app-version');
  const platform = request.headers.get('x-platform'); // ios or android

  const config = {
    minimumAppVersion: process.env.MIN_APP_VERSION ?? '1.0.0',
    forceUpdateRequired: false,
    maintenanceMode: await isEnabled('maintenance_mode'),
    featureFlags: {
      newCheckout: await isEnabled('new_checkout'),
      darkMode: await isEnabled('dark_mode'),
    },
  };

  // Check if app version is below minimum
  if (appVersion && isVersionBelow(appVersion, config.minimumAppVersion)) {
    config.forceUpdateRequired = true;
  }

  return NextResponse.json(config, {
    headers: { 'Cache-Control': 'no-store' }, // don't cache — always fresh
  });
}
```

---

## Flag Evaluation: Client-side vs Server-side

| | Client-side | Server-side |
|--|-------------|-------------|
| **Speed** | Instant (cached in SDK) | Adds latency per request |
| **Accuracy** | Slight lag when flag changes | Immediate |
| **Flag leakage** | All flags visible in JS bundle | Only evaluated flags returned |
| **Recommendation** | UI experiments, non-sensitive | Access control, pricing, security |

**Rule of thumb**: use server-side evaluation for anything that affects what users can access; client-side for visual experiments and non-sensitive feature toggles.

---

## Kill Switch Pattern

A kill switch is a flag that disables a feature globally without a deploy. Useful for:
- Rolling back a bad feature immediately
- Disabling a third-party integration that's failing
- Maintenance windows

```typescript
// Wrap any feature with a kill switch check
export async function processPayment(userId: string, amount: number) {
  if (await isEnabled('kill_payment_processing')) {
    throw new Error('Payment processing is temporarily disabled. Please try again later.');
  }
  // ... payment logic
}
```

Store kill switches in your custom DB implementation — they need to toggle in seconds, and you want them to work even if PostHog/LaunchDarkly is down.
