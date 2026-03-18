# Real-time Infrastructure

WebSockets, SSE, and managed real-time services for live updates, presence, and collaborative features.

---

## Provider Comparison

| Provider | Model | Free tier | Vercel-friendly | Best for |
|----------|-------|-----------|----------------|---------|
| **Pusher** | Managed WebSocket channels | 200 connections, 200k messages/day | Yes | Most apps — simplest setup |
| **Ably** | Managed WebSocket | 6M messages/month | Yes | More features: history, presence queues |
| **Supabase Realtime** | Postgres-driven WebSocket | Yes (Supabase free tier) | Yes | Apps already on Supabase |
| **SSE** | HTTP streaming, one-directional | N/A (no external provider) | Yes (Vercel streaming) | Simple one-way updates from server |
| **Raw WebSockets** | Self-managed | N/A | No (needs persistent server) | Full control, VPS only |

**Recommendation**:
- Most apps → **Pusher** (simplest, great docs, works everywhere)
- Already on Supabase → **Supabase Realtime** (no extra provider)
- Simple server-to-client streams on Vercel → **SSE** (no external dependency)
- Need message history or advanced presence → **Ably**

---

## Pusher Setup

### Install
```bash
npm install pusher pusher-js
```

### Environment variables
```env
PUSHER_APP_ID=your_app_id
NEXT_PUBLIC_PUSHER_KEY=your_key
PUSHER_SECRET=your_secret
NEXT_PUBLIC_PUSHER_CLUSTER=us2
```

### Server-side: trigger events
```typescript
// lib/pusher.ts
import Pusher from 'pusher';

export const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS: true,
});

// Trigger an event from an API route
await pusher.trigger(`private-user-${userId}`, 'notification', {
  message: 'Your order has shipped!',
  orderId: '123',
});
```

### Client-side: subscribe
```typescript
// hooks/use-pusher.ts
import Pusher from 'pusher-js';
import { useEffect } from 'react';

const pusherClient = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
});

export function usePusherChannel(channelName: string, event: string, handler: (data: any) => void) {
  useEffect(() => {
    const channel = pusherClient.subscribe(channelName);
    channel.bind(event, handler);
    return () => {
      channel.unbind(event, handler);
      pusherClient.unsubscribe(channelName);
    };
  }, [channelName, event, handler]);
}

// Usage in a component:
usePusherChannel(`private-user-${userId}`, 'notification', (data) => {
  showToast(data.message);
});
```

---

## Private and Presence Channel Auth

Private channels (`private-*`) require server-side auth — Pusher calls your auth endpoint to verify the user has permission.

```typescript
// app/api/pusher/auth/route.ts
import { pusher } from '@/lib/pusher';
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { userId } = auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.text();
  const params = new URLSearchParams(body);
  const socketId = params.get('socket_id')!;
  const channel = params.get('channel_name')!;

  // Only allow user to subscribe to their own private channel
  if (channel !== `private-user-${userId}`) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const authResponse = pusher.authorizeChannel(socketId, channel);
  return NextResponse.json(authResponse);
}
```

```typescript
// Configure client to use your auth endpoint
const pusherClient = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  channelAuthorization: {
    endpoint: '/api/pusher/auth',
    transport: 'ajax',
  },
});
```

### Presence channels (online status, typing indicators)
```typescript
// Subscribe to a presence channel
const channel = pusherClient.subscribe(`presence-room-${roomId}`) as Pusher.PresenceChannel;

channel.bind('pusher:subscription_succeeded', (members: any) => {
  console.log('Online members:', members.count);
});

channel.bind('pusher:member_added', (member: any) => {
  console.log(`${member.info.name} joined`);
});

channel.bind('pusher:member_removed', (member: any) => {
  console.log(`${member.info.name} left`);
});
```

---

## SSE (Server-Sent Events) on Vercel

Best for simple one-way streams: progress updates, live feeds, notifications.

### Server route
```typescript
// app/api/stream/route.ts
import { NextRequest } from 'next/server';

export const runtime = 'edge'; // Required for streaming on Vercel

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      // Send initial data
      sendEvent({ type: 'connected', timestamp: Date.now() });

      // Poll or react to events (example: poll DB every 2s)
      const interval = setInterval(async () => {
        const updates = await getRecentUpdates();
        if (updates.length > 0) {
          sendEvent({ type: 'updates', data: updates });
        }
      }, 2000);

      // Clean up when client disconnects
      request.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
```

### Client-side
```typescript
// hooks/use-sse.ts
import { useEffect } from 'react';

export function useSSE(url: string, onMessage: (data: any) => void) {
  useEffect(() => {
    const es = new EventSource(url);
    es.onmessage = (event) => onMessage(JSON.parse(event.data));
    es.onerror = () => es.close();
    return () => es.close();
  }, [url]);
}
```

---

## Typing Indicators (Pusher example)

```typescript
// Debounce typing events to avoid flooding
import { debounce } from 'lodash';

const sendTyping = debounce(() => {
  fetch('/api/typing', {
    method: 'POST',
    body: JSON.stringify({ channelId, userId }),
  });
}, 500, { leading: true, trailing: false });

// Server triggers Pusher event on other members
await pusher.trigger(`presence-channel-${channelId}`, 'typing', { userId }, {
  socket_id: socketId, // exclude the sender
});
```
