---
name: premium-watch
description: Use when designing or building watchOS apps, implementing WatchKit/SwiftUI watch interfaces, choosing watch interaction patterns, designing complications, or optimizing for wrist-worn glanceability across any app category
---

# watchOS Design Patterns

> **Core Law:** Faster is more. 2-second glance, 15-second interaction, 1-tap to act.
> **Operating Rule:** The watch answers ONE question or completes ONE action per wrist raise.

## Universal Principles

### Glanceability Budget

| Constraint | Limit |
|---|---|
| Glance time | 2 seconds to comprehend |
| Interaction budget | 15 seconds max per session |
| Navigation depth | 2 levels max (list → detail) |
| Primary metric font | 72pt+ for workout/vitals |
| Body text minimum | 12pt (larger than iOS minimum) |
| Metrics per screen | 1-4 max during active sessions |
| Taps to primary action | 1 (zero-tap via complication) |

### Digital Crown Rules

- **Scroll** between pages/content — primary use
- **Adjust** continuous values (volume, brightness) — secondary use
- **Never** for precise discrete selection mid-activity
- **Never** for picker lists during active sessions (workouts, navigation)

### Haptic Strategy

| Use Haptics For | Avoid Haptics For |
|---|---|
| Action confirmation (task added, payment confirmed) | Every data refresh |
| State transitions (zone change, turn approaching) | Minor value changes |
| Milestone events (goal reached, timer done) | Constant heartbeat/tick |
| Failure/error alerts | Decorative feedback |
| Differentiated notification importance | Background sync events |

### Navigation Patterns

```
Choose ONE per app:

Hierarchical:  List → Detail → Back
               Best for: task lists, device lists, message lists

Vertical Page: Page 1 ↕ Page 2 ↕ Page 3 (Digital Crown)
               Best for: workout metrics, dashboard views

Horizontal Page: Page 1 ↔ Page 2 ↔ Page 3 (swipe)
                 Best for: workout controls, onboarding

TabView:       Tab 1 | Tab 2 | Tab 3
               Best for: top-level app sections (use sparingly)
```

### Input Priority

1. **Single tap** — predefined options, toggles, confirmations
2. **Voice dictation** — text entry (fastest for most users)
3. **Scribble** — text entry in quiet environments
4. **Keyboard** — last resort, slowest on watch

### Always-On Display

- Show only the most critical single metric dimmed
- No animations in always-on state
- Ensure text readable at reduced brightness
- Update at most 1x/minute in always-on

## Category-Specific Patterns

### Fitness / Workout

| Aspect | Pattern |
|---|---|
| **Primary action** | One-tap start workout (full screen, no scrolling) |
| **Active layout** | 1 hero metric (72pt+), swipe for more views |
| **Crown** | Scroll between metric pages, NOT adjust values |
| **Haptics** | Zone transitions, interval changes, milestones only |
| **Complication** | Activity rings, daily calorie/step progress |
| **Key rule** | Each view: 1-4 metrics max. Don't cram. |

Workout view pattern (watchOS 26):
- Page 1: Primary metrics (HR, pace, distance)
- Page 2: Zone distribution / power
- Page 3: Media controls / pause / end
- Use `.verticalPage` TabView style

### Health / Medical

| Aspect | Pattern |
|---|---|
| **Primary action** | Log medication (single tap "Log All as Taken") |
| **Data display** | Large number + color-coded range indicator |
| **Entry** | 3-5 predefined options, voice for custom text |
| **Haptics** | Medication reminder, abnormal reading alert |
| **Complication** | Next medication due, resting HR, blood oxygen |
| **Key rule** | Alert only on multi-metric deviation, not individual fluctuations |

### Productivity / Tasks

| Aspect | Pattern |
|---|---|
| **Primary action** | Quick capture via voice dictation |
| **Layout** | Text input + 3-5 category buttons |
| **Crown** | Scroll task list only |
| **Haptics** | Task creation confirmation, deadline approaching |
| **Complication** | Task count or next task due |
| **Key rule** | Capture on watch, organize on phone |

### Communication / Messaging

| Aspect | Pattern |
|---|---|
| **Primary action** | Notification triage (glance → dismiss or reply) |
| **Layout** | Sender name prominent, 2-line preview, quick reply buttons |
| **Replies** | 3-5 predefined responses ("Yes", "No", "On my way") |
| **Haptics** | Differentiate sender importance via haptic patterns |
| **Complication** | Unread count |
| **Key rule** | Two-stage notifications: short look → long look on tap |

### Navigation / Maps

| Aspect | Pattern |
|---|---|
| **Primary action** | Follow haptic turn-by-turn (eyes on road) |
| **Layout** | Next turn direction (large arrow + street name + distance) |
| **Crown** | Minimal — not used during active navigation |
| **Haptics** | PRIMARY guidance mechanism: approach → imminent → completed patterns |
| **Complication** | ETA during active nav, dormant otherwise |
| **Key rule** | Haptics are the UI. Screen is backup confirmation only. |

### Finance / Payments

| Aspect | Pattern |
|---|---|
| **Primary action** | Double-click side button → hold near terminal |
| **Layout** | Merchant + amount + confirmation |
| **Crown** | Not used for transactions |
| **Haptics** | Payment success/failure confirmation |
| **Complication** | Balance or today's transaction count |
| **Key rule** | Leverage Apple Pay APIs, never store card data locally |

### Media / Music

| Aspect | Pattern |
|---|---|
| **Primary action** | Play/pause current audio |
| **Layout** | Large transport controls, artist/title secondary |
| **Crown** | Volume adjustment (primary crown use case) |
| **Haptics** | Volume increment feedback only |
| **Complication** | Now Playing status, launches Now Playing app |
| **Key rule** | Control playback here, browse library on phone |

### Smart Home / IoT

| Aspect | Pattern |
|---|---|
| **Primary action** | One-tap scene activation or device toggle |
| **Layout** | Devices grouped by room or category, status at glance |
| **Crown** | Scroll device/room list |
| **Haptics** | Command success/failure confirmation |
| **Complication** | Lock status, temperature, "All Locked" badge |
| **Key rule** | Show status, enable toggle. Complex config on phone. |

## Platform Integration

### Complications (WidgetKit)

- Use WidgetKit, not ClockKit (deprecated)
- Up to 4 refreshes/hour for watch face complications
- Show summative data (counts, status, next action)
- Tap launches app to relevant context
- Keep text large, information minimal

### Smart Stack & Live Activities

- Smart Stack auto-suggests widgets by context (time, location, usage)
- Live Activities persist for ongoing events (workout, timer, navigation, delivery)
- iOS Live Activities auto-appear on watch via Smart Stack (watchOS 11+)
- Update frequently enough to stay relevant, not so often as to drain battery

### watchOS 26 Features

- **Wrist flick gesture** — dismiss notifications/calls by flicking wrist away and back
- **Hypertension detection** — 30-day optical sensor monitoring (use native, don't duplicate)
- **Auto volume** — adjusts alerts based on ambient noise (leverage, don't override)
- **Workout Buddy** — Apple Intelligence contextual encouragement

## Anti-Patterns

| Don't | Do Instead |
|---|---|
| Cram 6+ metrics on one screen | 1-4 per page, swipe for more |
| Use Crown for picker lists mid-activity | Pre-configure on phone or pre-workout |
| Buzz on every data refresh | Reserve haptics for meaningful state changes |
| Build complex multi-step flows | Capture/act on watch, detail on phone |
| Show scrolling text paragraphs | Large numbers + visual indicators |
| Require keyboard input as primary | Default to voice, keyboard as fallback |
| Duplicate phone app feature-for-feature | Identify the ONE wrist action, nail it |
| Store sensitive data locally | Use Secure Element / Apple Pay APIs |
| Use ClockKit complications | Migrate to WidgetKit |
| Ignore always-on display state | Design dimmed state showing critical info |
