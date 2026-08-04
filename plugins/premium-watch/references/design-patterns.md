# watchOS Design Patterns

Category-specific UX patterns for watchOS apps. Loaded by `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (create mode) and `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (design-patterns mode).

## Universal Principles

### Glanceability Budget

Every watch interaction has a strict time budget:

| Tier | Duration | Use case |
|------|----------|----------|
| Glance | ≤2 seconds | Complication, notification peek, raise-to-wake |
| Interaction | ≤15 seconds | Single-screen task, quick reply, action confirmation |
| Session | 1–5 minutes | Workout control, navigation turn-by-turn, guided breathing |

**Rule:** If an action requires more than 1 tap to complete, move it to the companion iOS app or provide a shortcut.

### Digital Crown Rules

1. **Primary axis = vertical scroll** — never override for horizontal movement
2. **Precision input** — use for value pickers (time, weight, temperature)
3. **Volume/intensity** — map Crown rotation to continuous values (volume, zoom)
4. **Haptic detents** — enable `.rotationMatchesScrollView` for list scrolling
5. **Never require Crown** — always provide tap alternatives

### Haptic Strategy

| Event | WKHapticType | When |
|-------|-------------|------|
| Action confirmed | `.success` | Purchase, save, workout started |
| Error / failure | `.failure` | Connection lost, invalid input |
| Warning | `.retry` | Low battery, approaching limit |
| Navigation tick | `.click` | Crown scroll detent, page change |
| Notification | `.notification` | Incoming alert |
| Direction change | `.directionUp` / `.directionDown` | Value crossing threshold |
| Countdown beat | `.start` / `.stop` | Timer tick, workout interval |

**Rule:** Max 3 haptics per 10-second window. Over-haptic desensitizes the user.

### Navigation Patterns

| Pattern | Best for | Structure |
|---------|----------|-----------|
| Hierarchical (NavigationStack) | Deep content, settings | Push/pop drill-down |
| Vertical page (TabView + .page) | Peer screens, dashboards | Swipe up/down between pages |
| Horizontal page | Onboarding, detail cards | Swipe left/right |
| TabView (watchOS 10+) | 2–5 top-level sections | Tab bar at bottom |

**Selection rule:** If the app has ≤3 primary views, use vertical paging. If 4–5, use TabView. If deep content trees, use hierarchical.

### Input Priority

Ranked by speed on the wrist:

1. **Tap** — single target, ≥44pt hit area
2. **Digital Crown** — continuous value adjustment
3. **Dictation** — text input (always offer as primary text method)
4. **Scribble** — character-by-character fallback
5. **Keyboard** — watchOS 9+ compact keyboard, last resort

### Always-On Display

- Show last-known data, never a loading spinner
- Reduce update frequency to per-minute in always-on state
- Dim colors to ~70% brightness, remove animations
- Hide sensitive data (balances, messages) — show redacted placeholder
- Use `TimelineView(.everyMinute)` for clock-like updates

## Category Patterns

### Fitness / Workout

**Primary action:** Start/stop workout with single tap
**Layout:** Full-screen metric with 1–3 supporting stats; live ring/progress arc
**Crown usage:** Scroll between metric pages during active workout
**Haptics:** `.start` on workout begin, `.stop` on end, `.directionUp` on milestone (km, calories)
**Complication:** Circular gauge showing daily progress ring; tapping opens workout picker
**Key rule:** During active workout, lock screen to prevent accidental taps — show "Water Lock" option

```
┌─────────────────────┐
│     02:34:15        │  ← elapsed time (hero, 36pt+)
│                     │
│   ●●●●●●○○○  67%   │  ← progress ring
│                     │
│  156 BPM   4.2 km  │  ← supporting metrics
│     [Pause] [End]  │  ← 2-button control
└─────────────────────┘
```

### Health / Medical

**Primary action:** Log measurement (blood pressure, glucose, mood) in ≤3 taps
**Layout:** Current reading as hero number, trend arrow, sparkline for last 7 entries
**Crown usage:** Adjust measurement value with haptic detents per unit
**Haptics:** `.success` on logged entry, `.notification` for medication reminder
**Complication:** Latest reading + trend arrow in circular family
**Key rule:** Never provide medical diagnoses or alarming language on the watch — direct to iOS app for detailed analysis

```
┌─────────────────────┐
│      120/80 ↗       │  ← current reading + trend
│   ▁▂▃▂▄▃▅          │  ← 7-day sparkline
│                     │
│  Last: 2h ago       │
│    [Log New]        │  ← single-tap entry
└─────────────────────┘
```

### Productivity / Tasks

**Primary action:** Complete task with swipe or tap
**Layout:** Scrollable list, ≤5 visible items, checkmark leading action
**Crown usage:** Scroll task list
**Haptics:** `.success` on task completion, `.click` on scroll
**Complication:** Count of remaining tasks in circular/rectangular family
**Key rule:** Show only today's tasks or "Next 5" — never the full backlog

```
┌─────────────────────┐
│  Today (3 left)     │
│  ☑ Buy groceries    │
│  ☐ Call dentist     │
│  ☐ Review PR        │
│                     │
│    [Add Task] 🎤    │  ← dictation for quick add
└─────────────────────┘
```

### Communication / Messaging

**Primary action:** Read message, reply with quick response
**Layout:** Conversation list → message detail → quick reply sheet
**Crown usage:** Scroll messages
**Haptics:** `.notification` on new message, `.success` on sent reply
**Complication:** Unread count in circular family
**Key rule:** Offer 3–5 smart replies + dictation + emoji. Never show a compose screen for long text.

```
┌─────────────────────┐
│  Sarah              │
│  "Are you coming?"  │
│                     │
│  [Yes] [On my way]  │
│  [No]  [🎤 Reply]  │
└─────────────────────┘
```

### Navigation / Maps

**Primary action:** Start navigation, show next turn
**Layout:** Single upcoming turn with distance, simplified map optional
**Crown usage:** Zoom map (if shown), scroll turn list
**Haptics:** `.directionUp` for left turn, `.directionDown` for right turn, `.success` on arrival
**Complication:** ETA or next turn distance in rectangular family
**Key rule:** Haptic-first navigation — user should not need to look at the watch for routine turns

```
┌─────────────────────┐
│     ↰ Left          │  ← large turn arrow
│   in 200m           │
│                     │
│   ETA 3:42 PM       │
│   12 min remaining  │
└─────────────────────┘
```

### Finance / Payments

**Primary action:** Check balance, authorize payment
**Layout:** Balance as hero number, last 3 transactions below
**Crown usage:** Scroll transaction list
**Haptics:** `.success` on payment confirmed, `.failure` on declined
**Complication:** Balance in rectangular family (redacted in always-on)
**Key rule:** Always redact financial data in always-on display. Require authentication (passcode or biometric) before showing balances.

```
┌─────────────────────┐
│     $1,234.56       │  ← balance (redacted in AOD)
│                     │
│  -$4.50  Coffee     │
│  -$32.00 Gas        │
│  +$500   Transfer   │
└─────────────────────┘
```

### Media / Music

**Primary action:** Play/pause with single tap
**Layout:** Now-playing with album art, title, play controls
**Crown usage:** Volume control (system default)
**Haptics:** `.click` on track change, `.start`/`.stop` on play/pause
**Complication:** Now-playing title in rectangular family, play state in circular
**Key rule:** Defer to system Now Playing if no custom audio session. Only build custom controls if offering unique playback features.

```
┌─────────────────────┐
│   🎵 Album Art      │
│  "Song Title"       │
│   Artist Name       │
│                     │
│  [⏮] [⏯] [⏭]     │
│   🔊 Crown=Volume  │
└─────────────────────┘
```

### Smart Home / IoT

**Primary action:** Toggle device state with single tap
**Layout:** Grid of device tiles (2×2 or 2×3), each showing state + icon
**Crown usage:** Adjust continuous values (brightness, thermostat)
**Haptics:** `.success` on toggle, `.click` on Crown adjustment detent
**Complication:** Primary device state (lock status, thermostat temp) in circular family
**Key rule:** Limit to 6 favorite devices on watch. Full device management belongs on iOS.

```
┌─────────────────────┐
│ [💡 On] [🔒 Lock]  │
│ [🌡 72°] [🚪 Open] │
│                     │
│   All Devices →     │
└─────────────────────┘
```

## Pattern Selection Guide

When the user describes their app, match to a category above. If the app spans multiple categories (e.g., fitness + health), combine patterns but respect the primary action rule: the single most-used action must be reachable in ≤1 tap from the main screen.
