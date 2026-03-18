# Server-Side IAP Receipt Validation

Validating App Store and Google Play purchases server-side to prevent fraud and track subscription status.

---

## Why Server-Side Validation

- Client-side validation can be spoofed
- Subscription status must be authoritative (server is source of truth)
- Required for handling subscription lifecycle events (renewal, expiry, refunds)
- Platform policies require server-side for subscription management

---

## Apple: StoreKit 2 + App Store Server API

### Authentication (JWT for App Store Server API)

```typescript
import * as jose from 'jose';
import { createPrivateKey } from 'crypto';

// Download your .p8 key from App Store Connect → Users and Access → Keys → In-App Purchase
// Store the key content (not the file) in an env var

export async function getAppStoreToken(): Promise<string> {
  const privateKey = createPrivateKey({
    key: process.env.APP_STORE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
    format: 'pem',
  });

  return new jose.SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: process.env.APP_STORE_KEY_ID!, typ: 'JWT' })
    .setIssuer(process.env.APP_STORE_ISSUER_ID!)
    .setAudience('appstoreconnect-v1')
    .setIssuedAt()
    .setExpirationTime('20m')
    .sign(privateKey);
}
```

### Look up a transaction
```typescript
const BUNDLE_ID = process.env.IOS_BUNDLE_ID!;
const BASE_URL = 'https://api.storekit.itunes.apple.com'; // production
// Sandbox: 'https://api.storekit-sandbox.itunes.apple.com'

export async function lookupTransaction(transactionId: string) {
  const token = await getAppStoreToken();

  const response = await fetch(`${BASE_URL}/inApps/v1/lookup/${transactionId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error(`App Store API error: ${response.status}`);
  const { signedTransactions } = await response.json();

  // Decode and verify JWS transaction
  return Promise.all(signedTransactions.map(decodeJWSTransaction));
}
```

### Decode a JWS transaction
```typescript
export async function decodeJWSTransaction(jws: string) {
  // Apple signs with their own certificates — use jose to decode without verification for now
  // For production: verify against Apple's public key via JWKS
  const [headerB64, payloadB64] = jws.split('.');
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString());
  return payload as {
    transactionId: string;
    originalTransactionId: string;
    bundleId: string;
    productId: string;
    purchaseDate: number;      // milliseconds
    expiresDate?: number;      // milliseconds, subscriptions only
    type: 'Auto-Renewable Subscription' | 'Non-Consumable' | 'Consumable';
    environment: 'Production' | 'Sandbox';
    inAppOwnershipType: 'PURCHASED' | 'FAMILY_SHARED';
  };
}
```

### Get subscription status
```typescript
export async function getSubscriptionStatus(originalTransactionId: string) {
  const token = await getAppStoreToken();

  const response = await fetch(
    `${BASE_URL}/inApps/v1/subscriptions/${originalTransactionId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  const data = await response.json();
  return data.data; // array of subscription groups
}
```

### App Store Server Notifications v2

Webhook that Apple calls for subscription lifecycle events. Configure the endpoint URL in App Store Connect → App Information → App Store Server Notifications.

```typescript
// app/api/webhooks/apple/route.ts
export async function POST(request: NextRequest) {
  const body = await request.text();
  const { signedPayload } = JSON.parse(body);

  // Decode the signed notification (JWS)
  const [, payloadB64] = signedPayload.split('.');
  const notification = JSON.parse(Buffer.from(payloadB64, 'base64url').toString());

  const { notificationType, subtype, data } = notification;
  const transaction = await decodeJWSTransaction(data.signedTransactionInfo);

  // Handle events
  await handleAppleSubscriptionEvent(notificationType, subtype, transaction);

  return NextResponse.json({ received: true });
}
```

### Events to handle
| notificationType | subtype | Meaning |
|-----------------|---------|---------|
| `SUBSCRIBED` | `INITIAL_BUY` | New subscription |
| `DID_RENEW` | — | Successful auto-renewal |
| `EXPIRED` | `VOLUNTARY` | User cancelled and expired |
| `EXPIRED` | `BILLING_RETRY` | Billing retry period ended |
| `DID_FAIL_TO_RENEW` | — | Payment failed, in grace period |
| `GRACE_PERIOD_EXPIRED` | — | Grace period ended without payment |
| `REFUND` | — | Apple issued refund |
| `REVOKE` | — | Family sharing revoked |

---

## Google Play: Billing API v3

### Setup: Service Account
1. Create a service account in Google Cloud Console
2. Grant it "Service Account User" + "Financial Data" roles in Play Console
3. Download the JSON key file

```typescript
import { google } from 'googleapis';

const auth = new google.auth.GoogleAuth({
  credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY!),
  scopes: ['https://www.googleapis.com/auth/androidpublisher'],
});

const androidpublisher = google.androidpublisher({ version: 'v3', auth });
const PACKAGE_NAME = process.env.ANDROID_PACKAGE_NAME!;
```

### Validate a subscription purchase
```typescript
export async function validateGoogleSubscription(productId: string, purchaseToken: string) {
  const response = await androidpublisher.purchases.subscriptions.get({
    packageName: PACKAGE_NAME,
    subscriptionId: productId,
    token: purchaseToken,
  });

  const subscription = response.data;
  const isActive = subscription.paymentState === 1 && // 1 = payment received
    (!subscription.expiryTimeMillis || Number(subscription.expiryTimeMillis) > Date.now());

  return { subscription, isActive };
}
```

### Acknowledge a purchase (required within 3 days or Google refunds it)
```typescript
export async function acknowledgePurchase(productId: string, purchaseToken: string) {
  await androidpublisher.purchases.subscriptions.acknowledge({
    packageName: PACKAGE_NAME,
    subscriptionId: productId,
    token: purchaseToken,
    requestBody: {},
  });
}
```

### Real-Time Developer Notifications (RTDN)
Google sends notifications via Pub/Sub. Set up:
1. Create a Pub/Sub topic in Google Cloud
2. Create a push subscription pointing to your webhook endpoint
3. Configure in Play Console → Monetize → Subscriptions → Real-time developer notifications

```typescript
// app/api/webhooks/google/route.ts
export async function POST(request: NextRequest) {
  const body = await request.json();

  // Pub/Sub wraps the message in base64
  const messageData = Buffer.from(body.message.data, 'base64').toString();
  const notification = JSON.parse(messageData) as {
    version: string;
    packageName: string;
    eventTimeMillis: string;
    subscriptionNotification?: {
      version: string;
      notificationType: number;
      purchaseToken: string;
      subscriptionId: string;
    };
    oneTimeProductNotification?: {
      version: string;
      notificationType: number;
      purchaseToken: string;
      sku: string;
    };
  };

  if (notification.subscriptionNotification) {
    const { notificationType, purchaseToken, subscriptionId } = notification.subscriptionNotification;
    await handleGoogleSubscriptionEvent(notificationType, purchaseToken, subscriptionId);
  }

  return NextResponse.json({ received: true });
}
```

### Google subscription notification types
| notificationType | Meaning |
|-----------------|---------|
| 1 | SUBSCRIPTION_RECOVERED |
| 2 | SUBSCRIPTION_RENEWED |
| 3 | SUBSCRIPTION_CANCELED |
| 4 | SUBSCRIPTION_PURCHASED |
| 5 | SUBSCRIPTION_ON_HOLD |
| 6 | SUBSCRIPTION_IN_GRACE_PERIOD |
| 12 | SUBSCRIPTION_REVOKED |
| 13 | SUBSCRIPTION_EXPIRED |

---

## Subscription Status Tracking (Unified DB Schema)

```sql
CREATE TABLE subscriptions (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES users(id),
  platform               TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
  product_id             TEXT NOT NULL,            -- e.g., 'premium_monthly'
  status                 TEXT NOT NULL DEFAULT 'active',
                                                   -- active, expired, cancelled, grace_period, paused
  original_transaction_id TEXT,                    -- iOS: originalTransactionId; Android: purchaseToken
  expires_at             TIMESTAMPTZ,
  cancelled_at           TIMESTAMPTZ,
  latest_receipt         TEXT,                     -- raw receipt/token for re-validation
  environment            TEXT DEFAULT 'production',-- sandbox or production
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX subscriptions_user_platform ON subscriptions(user_id, platform);
```

---

## Fraud Detection

- **Sandbox receipts in production**: transaction `environment` field is `'Sandbox'` — reject in production
- **Duplicate transaction IDs**: check if `originalTransactionId` already exists for a different user before granting access
- **Jailbroken device signatures**: validate that the JWS signature chain goes to Apple's root certificate
- **Refund monitoring**: handle `REFUND` notifications immediately to revoke access
- **Grace period handling**: keep access active during grace period (`DID_FAIL_TO_RENEW`) — Apple gives users a few days to fix payment
