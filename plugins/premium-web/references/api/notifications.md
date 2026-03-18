# Push Notification Backend Hub

Server-side infrastructure for sending push notifications to iOS (APNs) and Android (FCM).

---

## Provider Comparison

| Provider | Pros | Cons | Best for |
|----------|------|------|---------|
| **OneSignal** | Managed, generous free tier (10k subs), token management, analytics dashboard, segments | Less control, vendor lock-in | Most apps |
| **Direct APNs + FCM** | Full control, no vendor | Complex: separate SDKs, token management, platform differences | High-volume, custom needs |
| **Amazon SNS** | Cheap at scale ($0.50/1M), integrates with SQS | More ops overhead, verbose API | AWS-native stacks |
| **Novu** | Open-source orchestration, multi-channel (push + email + SMS + in-app) | Self-host or paid cloud | Multi-channel notification hub |

**Recommendation**: OneSignal for most apps. Switch to direct APNs+FCM only if you need segment-level control or cost optimization at scale.

---

## Architecture

```
Event source (user action, cron, webhook)
    ↓
Notification builder (assemble payload from user/event data)
    ↓
Background job (Inngest/BullMQ — see jobs.md for retry logic)
    ↓
Provider dispatcher (OneSignal API / APNs / FCM)
    ↓
Delivery tracker (update DB record with sent_at, provider_id, status)
```

---

## Device Token Management

### Storage schema
```sql
CREATE TABLE device_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token       TEXT NOT NULL UNIQUE,
  platform    TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
  app_version TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  last_seen   TIMESTAMPTZ DEFAULT NOW()
);
```

### Token lifecycle
- **Register**: POST from app on launch (upsert on token to handle re-registration)
- **Update**: apps receive new tokens when APNs/FCM rotates them — always upsert
- **Prune**: remove tokens that return `InvalidRegistration` (FCM) or `BadDeviceToken` (APNs) errors
- **Logout**: remove token when user explicitly logs out (don't send to logged-out devices)

### With OneSignal
OneSignal manages tokens internally — you reference users by `external_user_id`. Call `OneSignal.login(userId)` from the SDK on the client. No token table needed.

---

## Code Template: Next.js API Route → OneSignal

```typescript
// app/api/notifications/send/route.ts
import { NextRequest, NextResponse } from 'next/server';

const ONESIGNAL_APP_ID = process.env.ONESIGNAL_APP_ID!;
const ONESIGNAL_API_KEY = process.env.ONESIGNAL_REST_API_KEY!;

interface SendNotificationParams {
  userIds: string[];           // OneSignal external_user_ids
  title: string;
  body: string;
  data?: Record<string, string>; // deep link payload
  imageUrl?: string;
}

export async function sendPushNotification(params: SendNotificationParams) {
  const { userIds, title, body, data, imageUrl } = params;

  const payload = {
    app_id: ONESIGNAL_APP_ID,
    include_aliases: { external_id: userIds },
    target_channel: 'push',
    headings: { en: title },
    contents: { en: body },
    data: data ?? {},
    ...(imageUrl && { big_picture: imageUrl, ios_attachments: { id1: imageUrl } }),
  };

  const response = await fetch('https://onesignal.com/api/v1/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Key ${ONESIGNAL_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`OneSignal error: ${JSON.stringify(error)}`);
  }

  return response.json(); // { id, recipients }
}
```

### Wrap in an Inngest job for reliability
```typescript
// inngest/functions/send-notification.ts
import { inngest } from '../client';
import { sendPushNotification } from '@/lib/notifications';

export const sendNotificationJob = inngest.createFunction(
  { id: 'send-push-notification', retries: 3 },
  { event: 'notification/send' },
  async ({ event }) => {
    const { userIds, title, body, data, imageUrl } = event.data;
    const result = await sendPushNotification({ userIds, title, body, data, imageUrl });

    // Track in DB
    await db.notificationLog.create({
      data: {
        providerNotificationId: result.id,
        userIds,
        title,
        sentAt: new Date(),
        status: 'sent',
      },
    });

    return result;
  }
);
```

---

## Rich Notifications

### iOS
- **Image**: include `ios_attachments: { id1: imageUrl }` (must be HTTPS, < 10MB)
- **Action buttons**: `buttons: [{ id: 'accept', text: 'Accept' }, { id: 'decline', text: 'Decline' }]`
- **Badge count**: `ios_badgeType: 'Increase', ios_badgeCount: 1`
- **Sound**: `ios_sound: 'notification.wav'` (bundle the file in the iOS app)

### Android
- **Image**: `big_picture: imageUrl`
- **Icon**: `large_icon: imageUrl` or `small_icon: 'ic_notification'` (resource name)
- **Channel**: `android_channel_id: 'your_channel_id'` (required Android 8+)
- **Priority**: `priority: 10` for high priority (shows as heads-up notification)

---

## Delivery Tracking Schema

```sql
CREATE TABLE notification_logs (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_notification_id  TEXT,           -- OneSignal/APNs/FCM message ID
  user_ids                  TEXT[],
  title                     TEXT,
  body                      TEXT,
  sent_at                   TIMESTAMPTZ,
  status                    TEXT DEFAULT 'sent', -- sent, failed, delivered
  error                     TEXT,
  created_at                TIMESTAMPTZ DEFAULT NOW()
);
```
