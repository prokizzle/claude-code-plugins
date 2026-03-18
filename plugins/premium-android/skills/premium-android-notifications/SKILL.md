---
name: premium-android-notifications
description: Use when setting up push or local notifications for an Android app. Brainstorms notification provider (FCM, OneSignal, Amazon SNS), notification channels, WorkManager scheduling, rich notifications, and notification architecture. Triggers on 'add push notifications', 'setup notifications', 'notification architecture', 'FCM setup', 'notification channels'
---

# Android Notifications

Set up push and local notification infrastructure for an Android app. Brainstorm-first: choose provider and architecture before writing code.

## Phase 1: Brainstorm Notification Strategy

Guide the user through choosing their notification stack. Present trade-offs for each decision.

### Push Notification Providers

| Provider | Pros | Cons | Best For |
|----------|------|------|----------|
| Firebase Cloud Messaging (FCM) | Free, Google ecosystem, topics/conditions, analytics | Google Play Services required, large SDK | Most Android apps |
| OneSignal | Free tier, dashboard, segments, A/B testing, journeys | Third-party dependency, data sharing | Marketing-heavy apps |
| Amazon SNS | AWS ecosystem, scalable, pay-per-use | Complex setup, requires backend | Apps already on AWS |
| Self-hosted (ntfy, Gotify) | Full control, privacy, no vendor lock-in | Must manage infrastructure | Privacy-first, internal apps |

### Local Notification Patterns

- **WorkManager** for reliable scheduled notifications (survives reboot, respects Doze)
- **AlarmManager** for exact-time notifications (alarms, timers)
- **Notification channels** (Android 8+) — required, user-controllable per channel
- **Foreground service notifications** for long-running tasks

### Architecture Decisions

Walk through each decision with the user:

1. **Notification channels strategy** — group by feature (messages, reminders, updates) vs urgency (critical, normal, silent)
2. **Notification styles** — big picture, inbox, messaging, custom layout
3. **Notification actions** — quick actions, direct reply from notification
4. **Full-screen intents** — for high-priority events (calls, alarms)
5. **POST_NOTIFICATIONS permission** (Android 13+) — when to request, rationale strategy
6. **Data-only messages** — silent processing without user-visible notification
7. **Token management** — server registration, refresh handling

Present brainstorm summary:
```
Notification Architecture for {App Name}
=========================================

  Provider:        FCM (free, analytics, topics)
  Channels:        general, messages, reminders
  Local scheduling: WorkManager (periodic + one-time)
  Styles:          Big picture for media, messaging for chat
  Actions:         Reply, mark-read, dismiss
  Permission:      Request on first relevant action, not on launch

Proceed with implementation? [yes / adjust]
```

## Phase 2: Implement Architecture

Based on brainstorm choices, guide implementation step by step. Reference `references/notifications.md` for all code templates.

### 2.1 Permissions

- Add `POST_NOTIFICATIONS` to `AndroidManifest.xml`
- Create Compose permission handler for runtime request (API 33+)
- Implement rationale dialog explaining why notifications matter
- Add settings deep link for users who denied permission

### 2.2 Notification Channels

- Create channels on app startup in `Application.onCreate()`
- Use `NotificationHelper.createChannels()` from reference templates
- Plan migration strategy for channel changes in future versions
- Set appropriate importance levels per channel

### 2.3 NotificationHelper

- Create centralized `NotificationHelper` Kotlin object
- Single `post()` method handles all notification types
- Permission check before every post
- Support for styles, actions, and custom intents

### 2.4 Permission Flow

- Request at contextually relevant moment (not on cold launch)
- Show rationale dialog before system prompt if previously denied
- Provide settings deep link after permanent denial
- Gracefully degrade when permission not granted

### 2.5 FCM Setup (if chosen)

- Add `google-services.json` to `app/` directory
- Add Firebase BOM and Messaging dependency to version catalog
- Create `AppMessagingService` extending `FirebaseMessagingService`
- Handle `onNewToken` — upload to server
- Handle `onMessageReceived` — data messages and foreground notifications
- Register service in `AndroidManifest.xml`

### 2.6 WorkManager Scheduling

- Create `ReminderWorker` extending `CoroutineWorker`
- Schedule one-time notifications with `OneTimeWorkRequestBuilder`
- Schedule periodic notifications with `PeriodicWorkRequestBuilder`
- Use unique work names for cancel/replace capability
- Pass notification content via `inputData`

### 2.7 Rich Notifications

- **Big picture** — for media content, product images
- **Inbox** — for message summaries, email-style
- **Messaging** — for chat with conversation history
- **Actions** — quick reply, mark read, custom actions
- **Direct reply** — `RemoteInput` for inline text responses

### 2.8 Deep Linking

- Create `PendingIntent` with app deep link URI
- Use `NavDeepLink` for Compose Navigation integration
- Set `FLAG_IMMUTABLE` on all PendingIntents (Android 12+ requirement)
- Handle notification tap in `MainActivity` via intent data

### 2.9 CLAUDE.md Updates

Add to project CLAUDE.md:
```markdown
## Notifications
- All notifications go through NotificationHelper.post()
- Create new channels in NotificationHelper.createChannels() only
- Never post notifications without checking POST_NOTIFICATIONS permission
- FCM data messages are handled in AppMessagingService.handleDataMessage()
- Use WorkManager for scheduled notifications, not AlarmManager
```

## Phase 3: Wire into Orchestrator

After implementation:

1. Tell the user to run `/premium-android-configure` to verify permissions are properly declared in the manifest
2. Verify notification channels are created in `Application.onCreate()`
3. Run `./gradlew build` to confirm everything compiles
4. Note that `/premium-android-full` includes this skill in its orchestration flow

Report what was implemented and any remaining setup (e.g., server-side FCM configuration, google-services.json placement).
