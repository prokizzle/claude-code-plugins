# watchOS rules

Apply after the general rules, to the watch target only. Read `WATCHOS_DEPLOYMENT_TARGET` first. In the searches, replace `'*.swift'` with the watch target's folder, for example `'Watch App/*.swift'`, so that phone code does not match.

The main tell is the phone app made smaller. A watch screen is read in a few seconds with the arm raised.

## Slop tells

```bash
# Spinners where the last known value would do
git grep -nE --untracked 'ProgressView\(\)' -- '*.swift'
# Cards, shadows and gradients that cost space and contrast
git grep -nE --untracked '\.shadow\(|RoundedRectangle\(cornerRadius|LinearGradient' -- '*.swift'
# Text entry on the wrist
git grep -nE --untracked 'TextField\(|TextEditor\(|SecureField\(' -- '*.swift'
# Haptics on everything
git grep -nE --untracked 'WKInterfaceDevice.*play\(|\.sensoryFeedback' -- '*.swift'
```

- More than about four pieces of data on one screen, or a main value that needs scrolling.
- The phone's full navigation tree, its settings screen, or its sign-up flow.
- A dashboard of small tiles. Show one large value and at most a few supporting ones.
- Labels written for the phone. Use one or two words for an action: "Start", "Log", "Done".
- A light background or gray-on-gray text. The display is black, and outdoor contrast is poor.
- A haptic for each tap, scroll or refresh. Haptics should mark a result the user cares about.

## Modernization

```bash
# ClockKit complications
git grep -nE --untracked 'import ClockKit|CLKComplication' -- '*.swift'
# Observation: @Observable needs watchOS 10
git grep -nE --untracked '@StateObject|@ObservedObject|@EnvironmentObject|ObservableObject|@Published' -- '*.swift'
# Replaced SwiftUI API
git grep -nE --untracked 'NavigationView|\.foregroundColor\(|\.cornerRadius\(' -- '*.swift'
```

- From watchOS 9, build complications with WidgetKit. The ClockKit data source is deprecated.
- From watchOS 10, `.tabViewStyle(.verticalPage)` moves between peer screens with the Digital Crown.

## Quality checks

```bash
# Dimmed always-on state and redaction
git grep -nE --untracked 'isLuminanceReduced|privacySensitive|redactionReasons' -- '*.swift'
# Phone connection
git grep -nE --untracked 'WCSession|sendMessage|transferUserInfo|updateApplicationContext|isReachable' -- '*.swift'
# Background work
git grep -nE --untracked 'scheduleBackgroundRefresh|setTaskCompleted|WKExtendedRuntimeSession|HKWorkoutSession|Timer\.' -- '*.swift'
```

**Reading and reaching**

- [ ] The main value is visible without scrolling, and the main action is one tap from the first screen.
- [ ] Text is at least 12 pt; the default body size is 16 pt. Larger text sizes do not clip.
- [ ] Navigation is at most about three levels deep, and no flow needs many taps.
- [ ] Anything the Digital Crown does can also be done by touch.
- [ ] Check the smallest and the largest supported case sizes.

**Always-on display**

- [ ] The dimmed state shows useful content, with no animation and no seconds that stop updating.
- [ ] Balances, messages and health values are hidden when the wrist is down.

**Phone connection**

- [ ] The app shows the last known data when the phone is away, and says how old it is.
- [ ] `sendMessage` checks that the other side is reachable and handles the error.
- [ ] State that only matters in its latest form uses `updateApplicationContext`. Records that must all arrive use `transferUserInfo`.
- [ ] Frequent small messages are batched.

**Battery and background**

- [ ] Background refresh requests are modest. The system limits them, so nothing depends on an exact time.
- [ ] Every background task is marked complete, on the failure path too.
- [ ] Workouts use a workout session. Extended runtime sessions are used only for the purposes Apple allows.
- [ ] No timers or sensor updates continue after the screen that needs them closes.

**Complications and notifications**

- [ ] Complications show real data, not a static icon, and handle having no data.
- [ ] Each supported family was checked. Text does not truncate to nothing.
- [ ] Notifications have useful actions, so the user does not need to open the app.

**Accessibility and security**

- [ ] Controls have VoiceOver labels, and status does not depend on color alone.
- [ ] Tokens are in the Keychain, not in shared defaults or in messages that are logged.

## Usually not a finding

- System fonts and SF Symbols. On a watch they are usually the most readable choice.
- No complication in an app with nothing to show at a glance.
- Paid features that send the user to the phone to buy.
