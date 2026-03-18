---
name: premium-ios-notifications
description: Use when setting up push or local notifications for an iOS app. Brainstorms notification provider (native APNs, Firebase Cloud Messaging, OneSignal, Amazon SNS), local notification patterns, rich notifications, and notification service extensions. Triggers on 'add push notifications', 'setup notifications', 'notification architecture', 'APNs setup'
---

# iOS Notifications

Set up push and local notification architecture for an iOS app. Brainstorm-first: choose provider and patterns before writing code.

## Phase 1: Brainstorm Notification Strategy

Walk the user through choosing their notification stack. Present trade-offs for each option.

### Push Notification Providers

| Provider | Pros | Cons | Best For |
|----------|------|------|----------|
| Native APNs (direct) | Zero deps, full control, no cost | Must build own server, no analytics, no cross-platform | Simple apps, privacy-first |
| Firebase Cloud Messaging (FCM) | Free, cross-platform, analytics, topics/conditions | Google dependency, large SDK, privacy concerns | Apps already using Firebase |
| OneSignal | Free tier, dashboard, segments, A/B testing, journeys | Third-party dependency, data sharing | Marketing-heavy apps |
| Amazon SNS | AWS ecosystem, scalable, pay-per-use | Complex setup, requires backend | Apps already on AWS |

Present as a comparison and ask the user which fits their app. Consider:
- Does the app already use Firebase or AWS?
- Is cross-platform support needed?
- How important is notification analytics?
- Privacy stance of the app?

### Local Notification Patterns

Ask which local notification patterns the app needs:
- **Scheduled reminders** — daily/weekly recurring notifications (e.g., habit trackers, meditation apps)
- **Location-based triggers** — geofenced notifications (e.g., store proximity, arriving at gym)
- **Calendar-based triggers** — date/time specific events
- **Provisional authorization** — trial notifications that appear quietly in Notification Center (iOS 12+)

### Architecture Decisions

Guide the user through these decisions:

1. **Rich notifications** — does the app need images, video, or custom UI in notifications?
   - Yes → requires Notification Service Extension + optionally Notification Content Extension
   - No → standard notifications only

2. **Notification categories and actions** — does the app need actionable buttons on notifications?
   - Reply, Mark as Read, Accept/Decline, custom actions

3. **Silent push for background refresh** — does the app need to update content in the background?
   - Content-available push to wake the app silently

4. **Permission request timing** — when should the app ask for notification permission?
   - Provisional first (quiet trial) then upgrade to full
   - Pre-permission screen explaining value before system prompt
   - Contextual request after user takes an action that benefits from notifications

Present a summary of chosen architecture:
```
Notification Architecture
=========================

  Provider:     Native APNs
  Local:        Scheduled reminders, location triggers
  Rich push:    Yes (image attachments)
  Categories:   MESSAGE (reply, mark read), REMINDER (complete, snooze)
  Silent push:  Yes (content sync)
  Permission:   Provisional → upgrade after Day 3

Proceed to implementation?
```

## Phase 2: Implement Architecture

Based on the brainstorm choices, implement the notification system. Use code templates from `references/notifications.md`.

### Step 1: Entitlements and Capabilities

Add to the Xcode project / Tuist config:
- **Push Notifications** capability
- **Background Modes** capability with `remote-notifications` enabled
- Update `.entitlements` file with `aps-environment` key

If using Tuist, add to `Project.swift`:
```swift
.capability(.pushNotifications),
.capability(.backgroundModes([.remoteNotifications]))
```

### Step 2: NotificationManager

Create a centralized `NotificationManager` class. Use the template from `references/notifications.md` — NotificationManager section.

Key responsibilities:
- Authorization request (provisional and full)
- Status tracking via `@Published` property
- Remote notification registration
- Wire with Factory DI (`@Injected`)

### Step 3: Permission Flow

Implement the chosen permission strategy:
- **Provisional:** Request on first launch with `.provisional` option
- **Pre-permission:** Show custom in-app screen before system prompt
- **Contextual:** Request when user enables a feature that needs notifications

Add deep link to Settings if permission was denied:
```swift
if let url = URL(string: UIApplication.openNotificationSettingsURLString) {
    await UIApplication.shared.open(url)
}
```

### Step 4: APNs Registration

Set up token handling using the AppDelegate template from `references/notifications.md`.

If using a third-party provider (FCM, OneSignal), follow their SDK setup instead:
- FCM: `Messaging.messaging().apnsToken = deviceToken`
- OneSignal: handled automatically by SDK

### Step 5: Local Notification Helpers

Add scheduling, cancellation, and update methods using templates from `references/notifications.md` — Local Notification Scheduling section.

Create convenience methods for the chosen trigger patterns (daily, location, calendar).

### Step 6: Notification Categories

If actionable notifications were chosen, register categories on app launch. Use the template from `references/notifications.md` — Notification Categories section.

Register categories in `application(_:didFinishLaunchingWithOptions:)` or app init.

### Step 7: Rich Notifications

If rich notifications were chosen:

1. Create a **Notification Service Extension** target
2. Implement media download and attachment using template from `references/notifications.md` — Notification Service Extension section
3. Add the extension target to Tuist config
4. Ensure App Groups are shared between main app and extension if needed

### Step 8: Deep Linking

Set up notification tap handling to route to specific screens:

```swift
func userNotificationCenter(_ center: UNUserNotificationCenter,
                           didReceive response: UNNotificationResponse) async {
    let userInfo = response.notification.request.content.userInfo
    // Extract deep link and route
    if let screen = userInfo["screen"] as? String {
        await DeepLinkRouter.shared.navigate(to: screen)
    }
}
```

### Step 9: CLAUDE.md Updates

Add notification architecture rules to the project CLAUDE.md:

```markdown
## Notifications
- All notification logic goes through NotificationManager
- Never call UNUserNotificationCenter directly from views
- Register categories in AppDelegate before requesting authorization
- Notification Service Extension has 30-second time limit for media downloads
- Test notifications with StoreKit-style .storekit config is not available — use simulator or device
```

## Phase 3: Wire into Orchestrator

After implementation:

- If entitlements were not already configured, tell the user: "Run `/premium-ios-configure` to verify all entitlements and capabilities are properly set up."
- The `/premium-ios-full` orchestrator will invoke this skill as part of the full premium transformation flow.
- Verify the notification system works:
  - Local notification fires on simulator
  - Permission prompt appears correctly
  - Categories and actions respond to taps
