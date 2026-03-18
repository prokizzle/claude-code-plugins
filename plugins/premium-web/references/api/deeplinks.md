# Universal Links and App Links Server Configuration

Serving the static files that iOS and Android require for deep link verification.

---

## Overview

Both platforms require a verification file hosted at `/.well-known/` on your domain. iOS calls it AASA (Apple App Site Association); Android calls it `assetlinks.json`. Both must be served over HTTPS without redirects.

---

## Apple App Site Association (AASA)

### File location
```
https://yourdomain.com/.well-known/apple-app-site-association
```
No `.json` extension. Content-Type must be `application/json`.

### File format
```json
{
  "applinks": {
    "apps": [],
    "details": [
      {
        "appID": "TEAMID.com.yourcompany.yourapp",
        "paths": [
          "/invite/*",
          "/share/*",
          "/product/*",
          "NOT /api/*",
          "NOT /admin/*"
        ]
      }
    ]
  },
  "webcredentials": {
    "apps": ["TEAMID.com.yourcompany.yourapp"]
  }
}
```

**Fields**:
- `appID`: Your 10-character Apple Team ID + `.` + Bundle ID (e.g., `A1B2C3D4E5.com.example.app`)
- `paths`: Array of path patterns that Universal Links will handle. `NOT /path` excludes patterns. `*` is a wildcard.
- `webcredentials`: Optional — enables shared web credentials / password autofill

### Requirements
- Must be served over HTTPS (no HTTP fallback)
- No redirects (CDN must not redirect to www or strip paths)
- Apple fetches the file when the app is installed — must be publicly accessible without auth
- File size < 128KB

### Verification
Use Apple's tool: https://branch.io/resources/aasa-validator/
Or: `curl -I https://yourdomain.com/.well-known/apple-app-site-association`

---

## Android assetlinks.json

### File location
```
https://yourdomain.com/.well-known/assetlinks.json
```

### File format
```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.yourcompany.yourapp",
      "sha256_cert_fingerprints": [
        "AB:CD:EF:12:34:56:78:90:..."
      ]
    }
  }
]
```

### Getting the SHA-256 fingerprint
```bash
# From your keystore (release key)
keytool -list -v -keystore release.keystore -alias your-alias | grep SHA256

# From a signed APK
keytool -printcert -jarfile your-app.apk

# For Play App Signing (Google-managed keys)
# Find in: Play Console → Setup → App Integrity → App signing key certificate
```

**Important**: Use your release signing certificate, not your debug certificate. If using Google Play App Signing, use the certificate fingerprint from Play Console.

---

## Serving from Next.js App Router

```typescript
// app/.well-known/apple-app-site-association/route.ts
import { NextResponse } from 'next/server';

const AASA = {
  applinks: {
    apps: [],
    details: [
      {
        appID: `${process.env.APPLE_TEAM_ID}.${process.env.IOS_BUNDLE_ID}`,
        paths: ['/invite/*', '/share/*', '/product/*', 'NOT /api/*'],
      },
    ],
  },
  webcredentials: {
    apps: [`${process.env.APPLE_TEAM_ID}.${process.env.IOS_BUNDLE_ID}`],
  },
};

export async function GET() {
  return new NextResponse(JSON.stringify(AASA), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
```

```typescript
// app/.well-known/assetlinks.json/route.ts
import { NextResponse } from 'next/server';

const ASSETLINKS = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: process.env.ANDROID_PACKAGE_NAME!,
      sha256_cert_fingerprints: [process.env.ANDROID_SHA256_FINGERPRINT!],
    },
  },
];

export async function GET() {
  return new NextResponse(JSON.stringify(ASSETLINKS), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
```

---

## Universal Link Routing (Web Fallback)

When a user clicks a deep link but doesn't have the app installed, they land on your website. Serve useful content or an app download prompt.

```typescript
// app/invite/[code]/page.tsx
export default async function InvitePage({ params }: { params: { code: string } }) {
  const invite = await db.invite.findUnique({ where: { code: params.code } });

  if (!invite) return notFound();

  // Detect if mobile — show app download CTA
  // If desktop — show web equivalent of the invite
  return (
    <div>
      <h1>You've been invited by {invite.inviterName}</h1>
      <p>Download the app to accept your invitation</p>
      <a href="https://apps.apple.com/app/id...">Download on App Store</a>
      <a href="https://play.google.com/store/apps/details?id=...">Get on Google Play</a>
    </div>
  );
}
```

---

## Deferred Deep Links

The install → open → route flow: user clicks a deep link, gets sent to App Store, installs the app, opens it, and should land on the originally requested content.

### Option A: Branch.io (managed)
Full-featured deferred deep linking, attribution, and analytics. Add Branch SDK to iOS/Android apps.

### Option B: Firebase Dynamic Links (being deprecated — avoid for new apps)

### Option C: Simple server-side approach
```typescript
// 1. When user clicks a universal link and doesn't have the app:
//    Store the intended destination in a short-lived cookie before redirecting to App Store
// app/invite/[code]/page.tsx (server component with redirect logic)

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function InvitePage({ params, searchParams }: any) {
  if (searchParams.redirect === 'store') {
    // Store destination before redirecting to store
    cookies().set('deferred_deep_link', `/invite/${params.code}`, {
      maxAge: 60 * 60 * 24 * 7, // 7 days
      httpOnly: false, // needs to be readable by app's in-app browser
    });
    redirect('https://apps.apple.com/app/id...');
  }

  // 2. App on first launch calls GET /api/deferred-link
  // Server reads the cookie (sent automatically) and returns the destination
}

// app/api/deferred-link/route.ts
export async function GET(request: NextRequest) {
  const link = request.cookies.get('deferred_deep_link')?.value;
  if (link) {
    // Clear the cookie
    const response = NextResponse.json({ link });
    response.cookies.delete('deferred_deep_link');
    return response;
  }
  return NextResponse.json({ link: null });
}
```

---

## Common Gotchas

- **Redirects break Universal Links**: if `/.well-known/` redirects (e.g., www → apex), Apple won't find the file. Configure your CDN to serve it without redirects.
- **Entitlements must match**: the domain in `Associated Domains` entitlement in your iOS project must exactly match the domain serving the AASA.
- **Apple caches aggressively**: after updating AASA, users may not see changes for days. Use Apple's CDN cache purge: https://app-site-association.cdn-apple.com/a/v1/yourdomain.com
- **Android link verification takes time**: can take up to 20 seconds after app install before App Links work. Test by waiting or force-triggering verification via ADB.
