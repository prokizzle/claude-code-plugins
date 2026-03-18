# Webhook Receiver Infrastructure

Receiving, verifying, and processing webhooks from third-party services reliably.

---

## Core Principles

1. **Verify first** — always validate the signature before trusting the payload
2. **Return 200 fast** — acknowledge receipt immediately, process async via jobs
3. **Deduplicate** — use event IDs to safely handle retries
4. **Fan-out** — route event types to specific handlers

---

## Signature Verification Patterns

### Stripe (`stripe-signature` header)
```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

// CRITICAL: must use raw body (Buffer), not parsed JSON
export async function POST(request: NextRequest) {
  const rawBody = await request.arrayBuffer();
  const signature = request.headers.get('stripe-signature')!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      Buffer.from(rawBody),
      signature,
      webhookSecret
    );
  } catch (err) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // Process async — see fan-out section below
  await enqueueWebhookEvent(event.id, event.type, event.data.object);
  return NextResponse.json({ received: true });
}
```

### Clerk / Svix
```typescript
import { Webhook } from 'svix';

const webhookSecret = process.env.CLERK_WEBHOOK_SECRET!; // starts with whsec_

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const headers = {
    'svix-id': request.headers.get('svix-id')!,
    'svix-timestamp': request.headers.get('svix-timestamp')!,
    'svix-signature': request.headers.get('svix-signature')!,
  };

  const wh = new Webhook(webhookSecret);
  let event: any;
  try {
    event = wh.verify(rawBody, headers);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  await enqueueWebhookEvent(event.id, event.type, event.data);
  return NextResponse.json({ received: true });
}
```

### GitHub (HMAC-SHA256)
```typescript
import { createHmac, timingSafeEqual } from 'crypto';

function verifyGitHubSignature(rawBody: string, signature: string, secret: string): boolean {
  const expected = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-hub-signature-256')!;

  if (!verifyGitHubSignature(rawBody, signature, process.env.GITHUB_WEBHOOK_SECRET!)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  const eventType = request.headers.get('x-github-event')!;
  const deliveryId = request.headers.get('x-github-delivery')!;

  await enqueueWebhookEvent(deliveryId, eventType, event);
  return NextResponse.json({ received: true });
}
```

### Custom HMAC (for your own webhooks)
```typescript
// Signing outbound webhooks you send to customers
function signPayload(payload: object, secret: string): string {
  const body = JSON.stringify(payload);
  return 't=' + Date.now() + ',v1=' + createHmac('sha256', secret).update(body).digest('hex');
}

// Verifying signature on received webhooks
function verifyCustomSignature(rawBody: string, signatureHeader: string, secret: string): boolean {
  const parts = Object.fromEntries(signatureHeader.split(',').map(p => p.split('=')));
  const timestamp = parts['t'];
  // Reject if older than 5 minutes (replay attack protection)
  if (Math.abs(Date.now() - Number(timestamp)) > 5 * 60 * 1000) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeEqual(Buffer.from(expected), Buffer.from(parts['v1']));
}
```

---

## Raw Body Preservation

The most common mistake: body parsers consume the raw bytes, making signature verification impossible.

### Next.js App Router
```typescript
// No config needed — request.arrayBuffer() and request.text() always give raw bytes
// Never call request.json() before verification
const rawBody = await request.arrayBuffer(); // for Stripe (needs Buffer)
const rawBody = await request.text();        // for svix, GitHub (needs string)
```

### Express
```javascript
// Must use express.raw() for specific routes, not express.json() globally
app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), stripeHandler);
app.post('/webhooks/clerk', express.raw({ type: 'application/json' }), clerkHandler);
```

---

## Idempotency (Deduplication)

Third-party services retry on non-2xx responses. Use event IDs to deduplicate:

```typescript
async function enqueueWebhookEvent(eventId: string, type: string, data: unknown) {
  // Upsert to deduplicate — second attempt is a no-op
  const result = await db.webhookEvent.upsert({
    where: { eventId },
    create: { eventId, type, data: JSON.stringify(data), status: 'pending' },
    update: {}, // no-op if already exists
  });

  // Only enqueue if newly created
  if (result.status === 'pending') {
    await inngest.send({ name: `webhook/${type}`, data: { eventId, type, payload: data } });
  }
}
```

```sql
CREATE TABLE webhook_events (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id   TEXT UNIQUE NOT NULL,   -- provider's event ID
  type       TEXT NOT NULL,
  data       JSONB,
  status     TEXT DEFAULT 'pending', -- pending, processing, done, failed
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Event Fan-out

Route to typed handlers based on event type:

```typescript
// inngest/functions/webhook-router.ts
export const webhookRouter = inngest.createFunction(
  { id: 'webhook-router' },
  { event: 'webhook/*' },  // matches any webhook/* event
  async ({ event }) => {
    const { type, payload } = event.data;

    const handlers: Record<string, (data: any) => Promise<void>> = {
      'customer.subscription.created': handleSubscriptionCreated,
      'customer.subscription.deleted': handleSubscriptionDeleted,
      'invoice.payment_failed': handlePaymentFailed,
      'user.created': handleUserCreated,
    };

    const handler = handlers[type];
    if (handler) {
      await handler(payload);
    } else {
      console.log(`Unhandled webhook type: ${type}`);
    }
  }
);
```

---

## Dead Letter Queue

When processing fails repeatedly, move to DLQ for manual inspection:

```typescript
export const webhookProcessor = inngest.createFunction(
  {
    id: 'process-webhook',
    retries: 5,
    onFailure: async ({ event, error }) => {
      // After all retries exhausted
      await db.webhookEvent.update({
        where: { eventId: event.data.eventId },
        data: {
          status: 'dead_letter',
          lastError: error.message,
          updatedAt: new Date(),
        },
      });
      // Alert via email or Slack
      await alertTeam(`Webhook permanently failed: ${event.data.type} / ${event.data.eventId}`);
    },
  },
  { event: 'webhook/process' },
  async ({ event, attempt }) => {
    // ... processing logic
  }
);
```
