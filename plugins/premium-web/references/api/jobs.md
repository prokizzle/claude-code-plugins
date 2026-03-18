# Background Job Infrastructure

Reliable async processing: retries, cron jobs, delayed execution, fan-out.

---

## Provider Comparison

| Provider | Model | Retries | Cron | Hosting | Best for |
|----------|-------|---------|------|---------|---------|
| **Inngest** | Event-driven, serverless functions | Built-in, configurable | Yes | Vercel, any serverless | Vercel-hosted apps |
| **BullMQ + Redis** | Queue-based, worker processes | Built-in, exponential backoff | Via `cron` option | Self-hosted, Railway, Fly | VPS/container apps |
| **Trigger.dev** | Code-first, similar to Inngest | Built-in | Yes | Serverless | Inngest alternative, great DX |
| **AWS SQS + Lambda** | Queue + serverless workers | Via visibility timeout | Via EventBridge | AWS | AWS-native, infinite scale |

**Recommendation**:
- Vercel / serverless → **Inngest** (no persistent connections needed, free tier generous)
- Railway / Fly.io / VPS → **BullMQ** (battle-tested, feature-rich, Redis already available)

---

## Inngest Setup (Vercel / Serverless)

### Install
```bash
npm install inngest
```

### Client
```typescript
// lib/inngest.ts
import { Inngest } from 'inngest';

export const inngest = new Inngest({ id: 'my-app' });
```

### API route (required)
```typescript
// app/api/inngest/route.ts
import { serve } from 'inngest/next';
import { inngest } from '@/lib/inngest';
import { sendNotificationJob } from '@/inngest/functions/send-notification';
import { processWebhookJob } from '@/inngest/functions/process-webhook';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [sendNotificationJob, processWebhookJob],
});
```

### Function patterns

**Simple event-driven job**
```typescript
export const sendWelcomeEmail = inngest.createFunction(
  { id: 'send-welcome-email', retries: 3 },
  { event: 'user/created' },
  async ({ event }) => {
    await sendEmail({ to: event.data.email, subject: 'Welcome!', template: 'welcome' });
  }
);
```

**Delayed job**
```typescript
// Trigger from elsewhere
await inngest.send({
  name: 'subscription/trial-ending',
  data: { userId, email },
  delay: '6d',  // fire 6 days from now
});
```

**Cron job**
```typescript
export const dailyDigest = inngest.createFunction(
  { id: 'daily-digest' },
  { cron: '0 9 * * *' },  // 9am UTC daily
  async () => {
    const users = await db.user.findMany({ where: { digestEnabled: true } });
    for (const user of users) {
      await inngest.send({ name: 'email/send-digest', data: { userId: user.id } });
    }
  }
);
```

**Fan-out (process list in parallel)**
```typescript
export const processNewsletter = inngest.createFunction(
  { id: 'process-newsletter' },
  { event: 'newsletter/send' },
  async ({ event, step }) => {
    const subscribers = await step.run('get-subscribers', async () => {
      return db.subscriber.findMany({ where: { active: true } });
    });

    // Fan out — each runs as separate job with its own retries
    await Promise.all(
      subscribers.map(sub =>
        step.run(`send-to-${sub.id}`, () =>
          sendEmail({ to: sub.email, ...event.data })
        )
      )
    );
  }
);
```

---

## BullMQ Setup (Self-hosted / VPS)

### Install
```bash
npm install bullmq ioredis
# Optional: Bull Board for UI dashboard
npm install @bull-board/express @bull-board/api
```

### Setup
```typescript
// lib/queue.ts
import { Queue, Worker, QueueEvents } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL!, { maxRetriesPerRequest: null });

// Create queues
export const notificationQueue = new Queue('notifications', { connection });
export const emailQueue = new Queue('emails', { connection });
export const webhookQueue = new Queue('webhooks', { connection });
```

### Worker
```typescript
// workers/notification-worker.ts
import { Worker } from 'bullmq';
import { connection } from '@/lib/queue';

const worker = new Worker(
  'notifications',
  async (job) => {
    const { userIds, title, body } = job.data;
    await sendPushNotification({ userIds, title, body });
  },
  {
    connection,
    concurrency: 10,
    limiter: { max: 100, duration: 1000 },  // 100 jobs/second max
  }
);

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});
```

### Enqueue with options
```typescript
// Immediate job
await notificationQueue.add('send', { userIds: ['abc'], title: 'Hello' }, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 1000 },  // 1s, 2s, 4s, 8s, 16s
  removeOnComplete: 100,  // keep last 100 completed jobs
  removeOnFail: 500,
});

// Delayed job
await emailQueue.add('welcome', { userId }, { delay: 60_000 });  // 60 seconds

// Cron job (scheduled from a separate cron worker)
await notificationQueue.add('daily-digest', {}, {
  repeat: { cron: '0 9 * * *' },
});
```

---

## Retry and Failure Handling

### Exponential backoff (both providers)

| Attempt | Inngest default | BullMQ exponential (1s base) |
|---------|----------------|------------------------------|
| 1 | immediate | 1s |
| 2 | ~30s | 2s |
| 3 | ~5m | 4s |
| 4 | ~30m | 8s |
| 5 | ~2h | 16s |

### Permanent failure callbacks

**Inngest**
```typescript
inngest.createFunction(
  {
    id: 'critical-job',
    retries: 3,
    onFailure: async ({ event, error }) => {
      await alertSlack(`Job failed permanently: ${error.message}`);
    },
  },
  ...
)
```

**BullMQ**
```typescript
worker.on('failed', async (job, err) => {
  if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    // Move to dead letter queue
    await deadLetterQueue.add('failed', { originalJob: job.name, data: job.data, error: err.message });
  }
});
```

---

## Observability

- **Inngest**: built-in dashboard at https://app.inngest.com — view all function runs, retries, logs
- **BullMQ + Bull Board**: mount at `/admin/queues` (protect behind auth middleware)
- **Logging**: always log `jobId`, `jobType`, `userId` at job start and end
- **Metrics**: track queue depth (jobs waiting) — alert if > threshold (indicates worker backlog)

```typescript
// Log pattern for BullMQ workers
const worker = new Worker('emails', async (job) => {
  console.log({ jobId: job.id, type: job.name, userId: job.data.userId, status: 'started' });
  try {
    await processJob(job.data);
    console.log({ jobId: job.id, status: 'completed' });
  } catch (err) {
    console.error({ jobId: job.id, status: 'error', error: err });
    throw err; // re-throw so BullMQ handles retry
  }
});
```
