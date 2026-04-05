# Realtime Updates, Push Notifications, and Cache Invalidation

Reference for premium React Router v7 apps. Covers realtime transport selection,
zero-vendor web push, unified notification infrastructure, TanStack Query
invalidation tied to an event bus, SSE streaming, and self-hosted alternatives.

---

## 1. Realtime Strategy Decision Matrix

| Path | Realtime Solution | Push (Web+Mobile) | Self-Hosted Option |
|------|------------------|-------------------|-------------------|
| Composable | Ably LiveSync (Neon partnership) | Novu (open-source) | Soketi + Novu Docker |
| Supabase | Supabase Realtime (Broadcast) | Novu | Supabase self-host + Novu |
| Firebase | Firestore/Realtime DB | FCM (built-in) | N/A |
| Collaborative | PartyKit (Cloudflare) | OneSignal or Novu | Soketi + custom |

Pick one realtime transport per project. Do not mix WebSocket providers.

---

## 2. Web Push Setup (Zero Vendor, Free)

Uses the `web-push` npm package with VAPID keys. No third-party service required.

### Generate VAPID Keys

```bash
npx web-push generate-vapid-keys
```

Store `VITE_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` in `.env`.

### Service Worker (`public/sw.js`)

```typescript
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? { title: "Notification", body: "" };
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon ?? "/icon-192.png",
      data: { url: data.url ?? "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(clients.openWindow(url));
});
```

### Client-Side Subscription

```typescript
// lib/push/subscribe.ts
export async function subscribeToPush(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return null;
  }
  const registration = await navigator.serviceWorker.register("/sw.js");
  const subscription = await registration.pushManager.subscribe({
    userAgentAuthentication: true,
    applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,
  });
  // Persist subscription to database via action call
  await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  return subscription;
}
```

### Action Handler to Send Push

```typescript
// app/routes/api.push.send.ts
import type { ActionFunctionArgs } from "react-router";
import webpush from "web-push";

webpush.setVapidDetails(
  "mailto:team@example.com",
  process.env.VITE_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export async function action({ request }: ActionFunctionArgs) {
  const { subscription, payload } = await request.json();
  await webpush.sendNotification(subscription, JSON.stringify(payload));
  return new Response("OK", { status: 200 });
}
```

---

## 3. Novu Unified Notifications (Recommended for Multi-Channel)

MIT-licensed, self-hostable via Docker. Provides in-app, email, push
(APNs/FCM), SMS, and Slack from a single workflow definition.

### Drop-In Inbox Component

```typescript
// app/components/notification-inbox.tsx
import { Inbox } from "@novu/react";

export function NotificationInbox({ subscriberId }: { subscriberId: string }) {
  return (
    <Inbox
      applicationIdentifier={import.meta.env.VITE_NOVU_APP_ID!}
      subscriberId={subscriberId}
    />
  );
}
```

### Code-First Workflow Definition

```typescript
// packages/notifications/workflows/order-shipped.ts
import { workflow } from "@novu/framework";

export const orderShipped = workflow("order-shipped", async ({ step, payload }) => {
  await step.inApp("in-app-alert", () => ({
    body: `Order ${payload.orderId} has shipped.`,
  }));

  await step.email("email-notification", () => ({
    subject: `Your order ${payload.orderId} shipped`,
    body: renderShippedEmail(payload),
  }));

  await step.push("mobile-push", () => ({
    title: "Order Shipped",
    body: `Order ${payload.orderId} is on its way.`,
  }));
});
```

### Provider-Agnostic Interface

```typescript
// packages/notifications/index.ts
export interface NotificationSender {
  send(userId: string, event: string, payload: Record<string, unknown>): Promise<void>;
}

export class NovuNotificationSender implements NotificationSender {
  async send(userId: string, event: string, payload: Record<string, unknown>) {
    await novu.trigger(event, { to: { subscriberId: userId }, payload });
  }
}
```

Place this in `packages/notifications/` so the rest of the app never imports
Novu directly.

---

## 4. Cache Invalidation Strategy with TanStack Query

React Router v7 uses TanStack Query for client-side cache management. Wire
invalidation to the event bus from day one.

| Mechanism | When to Use |
|-----------|------------|
| `queryClient.invalidateQueries({ queryKey })` | Invalidate after mutations or realtime events |
| Loader prefetch + TanStack Query | SSR data hydrated into query cache on page load |
| Optimistic updates via `useMutation` | Immediate UI feedback, rollback on error |
| Realtime event -> `invalidateQueries` | Server-pushed updates trigger client refetch |

### Mutation -> Event Bus -> Invalidation + Realtime + Push

```typescript
// app/routes/posts.$postId.publish.ts
import type { ActionFunctionArgs } from "react-router";
import { inngest } from "~/lib/inngest";
import { db } from "@repo/db";

export async function action({ params }: ActionFunctionArgs) {
  const post = await db.post.update({
    where: { id: params.postId },
    data: { status: "published", publishedAt: new Date() },
  });

  // Fire event -- all side effects happen in the handler
  await inngest.send({
    name: "post/published",
    data: { postId: post.id, authorId: post.authorId, slug: post.slug },
  });

  return { success: true };
}
```

```typescript
// inngest/functions/on-post-published.ts
import { inngest } from "~/lib/inngest";
import { broadcastRealtime } from "~/lib/realtime";
import { sendPushToFollowers } from "~/lib/push";

export const onPostPublished = inngest.createFunction(
  { id: "on-post-published" },
  { event: "post/published" },
  async ({ event }) => {
    const { postId, authorId, slug } = event.data;

    // 1. Broadcast realtime update to connected clients
    // Client-side listener calls queryClient.invalidateQueries()
    await broadcastRealtime("feed", {
      type: "NEW_POST",
      postId,
      slug,
    });

    // 2. Send push notifications to followers
    await sendPushToFollowers(authorId, {
      title: "New Post",
      body: "New post published",
      url: `/posts/${slug}`,
    });
  }
);
```

### Client-Side Realtime -> Query Invalidation

```typescript
// app/hooks/use-realtime-invalidation.ts
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { pusherClient } from "~/lib/realtime/pusher";

export function useRealtimeInvalidation(channel: string, queryKeys: string[][]) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const ch = pusherClient.subscribe(channel);
    ch.bind("update", () => {
      for (const key of queryKeys) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    });
    return () => {
      pusherClient.unsubscribe(channel);
    };
  }, [channel, queryKeys, queryClient]);
}
```

---

## 5. Agent Rule

> Every loader that fetches data should hydrate TanStack Query cache. Every mutation
> must emit an Inngest event for downstream processing. Realtime events invalidate
> query keys on the client.

---

## 6. SSE for Lightweight Streaming

Use Server-Sent Events for LLM token streaming, progress bars, or any
unidirectional server-to-client flow.

### Resource Route with ReadableStream

```typescript
// app/routes/api.stream.ts
import type { LoaderFunctionArgs } from "react-router";

export async function loader({ request }: LoaderFunctionArgs) {
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      for await (const token of generateTokens()) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token })}\n\n`));
      }

      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
```

### Vercel Timeout Limits

| Plan | Max Duration |
|------|-------------|
| Hobby | 10 seconds |
| Pro | 60 seconds |
| Enterprise | 300 seconds |

For long-lived SSE connections, consider deploying as a standalone Node.js server
or using a Cloudflare Worker alongside the Vercel deployment.

---

## 7. Soketi (Self-Hosted Pusher Alternative)

Pusher Protocol v7 compatible. Swap the host and port in your Pusher client
config -- the SDK and API remain identical.

### Why Soketi

- A $5 VPS gives unlimited connections vs the $49 Pusher Starter plan (500
  connection cap).
- Built on uWebSockets.js: benchmarked at 8.5x faster than Fastify for
  WebSocket handling.
- Drop-in replacement: same `pusher-js` client SDK, same `pusher` server SDK.

### Configuration Swap

```typescript
// lib/realtime/pusher.ts
import PusherServer from "pusher";
import PusherClient from "pusher-js";

const isSelfHosted = process.env.REALTIME_PROVIDER === "soketi";

export const pusherServer = new PusherServer({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.VITE_PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  ...(isSelfHosted
    ? { host: process.env.SOKETI_HOST!, port: process.env.SOKETI_PORT!, useTLS: false }
    : { cluster: process.env.PUSHER_CLUSTER! }),
});

export const pusherClient = new PusherClient(import.meta.env.VITE_PUSHER_KEY!, {
  ...(isSelfHosted
    ? { wsHost: import.meta.env.VITE_SOKETI_HOST!, wsPort: Number(import.meta.env.VITE_SOKETI_PORT!), forceTLS: false, disableStats: true, enabledTransports: ["ws", "wss"] }
    : { cluster: import.meta.env.VITE_PUSHER_CLUSTER! }),
});
```

### Broadcast Helper

```typescript
// lib/realtime/broadcast.ts
import { pusherServer } from "./pusher";

export async function broadcastRealtime(
  channel: string,
  data: Record<string, unknown>
) {
  await pusherServer.trigger(channel, "update", data);
}
```

This helper is the single call site for all realtime broadcasts, used by
Inngest event handlers as shown in section 4.
