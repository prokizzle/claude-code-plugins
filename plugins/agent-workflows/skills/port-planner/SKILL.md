---
name: port-planner
description: Use when planning an iOS-to-Android port. Scans the iOS codebase, maps features to Android-native patterns, identifies reusable backend services, and creates beads epics and issues, or a Markdown plan when beads is not in use. Triggers on 'port to Android', 'iOS to Android', 'Android version of my app', 'cross-platform planning', 'migrate to Android'
---

# iOS to Android Port Planner

Plans an Android port of an existing iOS app. Does NOT write Android code — it analyzes the iOS codebase, maps features to Android-native equivalents, and creates beads epics and issues for implementation, or a Markdown plan when beads is not available.

**Core principle:** This is NOT a 1:1 copy. Every feature gets adapted to Android idioms using Material 3, Compose, and platform-native patterns.

## Prerequisites

- Required: the iOS source code, in the working directory or a sibling directory
- Optional: the `beads-plan` skill and `bd` v1.3.0+. Without either one, Phase 5 writes a Markdown plan.
- Optional: thinking-graph tools. Without them, keep the inventory and decisions as written notes in the conversation.

All Android guidance needed for planning is in `references/pattern-mapping.md` and in the phases below. Library versions and APIs change, so check current Android documentation before naming a version in the plan.

## Orchestration Flow

```dot
digraph phases {
    rankdir=TB;
    "Phase 1: Scan iOS Codebase" -> "Phase 2: Identify Shared Backend";
    "Phase 2: Identify Shared Backend" -> "Phase 3: Map Features";
    "Phase 3: Map Features" -> "Phase 4: Generate Plan";
    "Phase 4: Generate Plan" -> "Phase 5: Create Beads or Markdown Plan";
}
```

---

## Phase 1 — Scan iOS Codebase

Inventory the iOS app systematically. Record each finding with its file path.

### 1.1 Project Structure

Scan for:
- `.xcodeproj` / `.xcworkspace` / `Project.swift` (Tuist)
- Source directories and file counts
- SPM dependencies (`Package.swift` / `Package.resolved`)
- CocoaPods (`Podfile`) if present

### 1.2 Feature Inventory

For each feature/screen, document:
- **Screen name** and purpose
- **Data model** (what state it manages)
- **API calls** (what endpoints it hits)
- **Local storage** (SwiftData, Core Data, UserDefaults, Keychain)
- **System integrations** (push notifications, location, camera, etc.)
- **Monetization touchpoints** (paywalls, feature gates)

### 1.3 Architecture Detection

Identify:
- Current architecture pattern (MVI, MVVM, MVC, none)
- DI approach (Factory, Swinject, manual, none)
- Navigation pattern (NavigationStack, coordinator, UIKit)
- Design system (custom tokens, SwiftUI-Design-System-Pro, vanilla)

### 1.4 Third-Party Dependencies

For each SPM/CocoaPod dependency, classify:
- **Has Android equivalent** — e.g., Lottie, Firebase, Sentry
- **No Android equivalent** — e.g., Pow (use Compose animations instead)
- **iOS-only SDK** — e.g., StoreKit (use Play Billing), CloudKit (use Firebase/Supabase)
- **Backend SDK** — same SDK exists for both platforms (Firebase, Supabase, Amplitude)

---

## Phase 2 — Identify Shared Backend

The Android app should connect to the SAME backend. Do NOT re-implement backend services.

### 2.1 API Endpoints

Scan for:
- `URLSession` / `Alamofire` / networking layer calls
- Base URLs, endpoint paths, auth headers
- GraphQL queries/mutations if applicable
- Document the complete API surface the Android app needs to call

### 2.2 Backend Services

Identify which services are already cross-platform:
- **Firebase** (Auth, Firestore, FCM, Analytics) — reuse directly
- **Supabase** — reuse directly, Kotlin client available
- **Custom REST/GraphQL API** — reuse directly, just need Retrofit/Ktor client
- **CloudKit** — CANNOT reuse. Flag for migration to Firebase/Supabase.
- **RevenueCat** — reuse directly, Android SDK available

### 2.3 Auth Flow

Document the authentication flow:
- Sign in with Apple → map to Sign in with Google through Credential Manager (the older Google Sign-In API is no longer supported)
- Email/password → same backend, different UI
- OAuth providers → same backend
- Token storage: Keychain → DataStore, encrypted with an Android Keystore key and excluded from backup. Do not use EncryptedSharedPreferences: it is deprecated

---

## Phase 3 — Map Features to Android Native

Work through the features one at a time. Read `references/pattern-mapping.md` first: it holds the translation tables.

For EACH feature from the inventory, produce:

```
### Feature: [Name]

**iOS implementation:** [brief description of current approach]

**Android-native adaptation:**
- UI: [Compose equivalent, NOT a copy]
- State: [data class State with Orbit]
- Navigation: [how this screen fits Android nav patterns]
- Backend: [reuse existing API / needs new endpoint]

**What changes from iOS:**
- [specific adaptation, e.g., "bottom sheet instead of full-screen modal"]
- [specific adaptation, e.g., "Material 3 DatePicker instead of custom wheel picker"]

**What stays the same:**
- [e.g., "same API endpoint /api/v1/profile"]
- [e.g., "same Lottie animation files"]
```

### Adaptation Rules

Follow these rules strictly:

1. **Navigation:** iOS uses push/pop stacks. Android uses bottom nav + back button. Redesign navigation hierarchy for Android.
2. **Modals:** iOS uses sheets and full-screen covers. Android prefers bottom sheets and dialogs. Only use full-screen for complex flows (onboarding, checkout).
3. **Design:** Do NOT copy iOS design tokens. Use a customized Material 3 theme, not the default purple one, and do not mirror iOS chrome. Write an Android design direction into the plan: color scheme (and whether to use dynamic color), type, shape and motion. Every UI issue refers to it.
4. **Permissions:** iOS requests permissions at point of use. Android has a different permission flow — adapt timing and rationale dialogs.
5. **Monetization:** StoreKit → Play Billing. Different product types, purchase flow, and verification.
6. **Typography:** iOS custom fonts via file bundling → Android runtime Google Fonts download.
7. **Animations:** Pow effects → Compose animation APIs. Lottie files can be reused.

---

## Phase 4 — Generate Implementation Plan

Organize features into a prioritized implementation plan:

### Priority Tiers

**Tier 1 — Foundation (do first):**
- Foundation: Gradle project, Hilt, Orbit, Material 3 theme from the Android design direction, and baseline app structure
- Set up networking layer (Retrofit/Ktor) pointing to existing backend
- Auth flow implementation
- Core navigation structure (bottom navigation, with Navigation Compose type-safe routes or Navigation 3)

**Tier 2 — Core Features:**
- Main app screens in priority order
- Features that define the app's primary value

**Tier 3 — Secondary Features:**
- Settings, profile, preferences
- Social features, sharing
- Notifications setup (FCM)

**Tier 4 — Monetization & Growth:**
- Play Billing subscriptions: Play Console products, purchase flow, acknowledgment, and backend verification. If the iOS app uses RevenueCat, reuse it through the Android SDK.
- Paywall screens: same offer and entitlements as iOS, laid out in Material 3, with restore through `queryPurchasesAsync`
- Onboarding: keep the steps that lead to the app's primary value, and ask for each Android permission where it is used
- Referral program

**Tier 5 — Polish:**
- Lottie animations integration
- Compose animation recipes for micro-interactions
- Copy pass: use the `humanize` skill if it is installed; otherwise read all copy and rewrite generic or AI-sounding lines
- Widget (Glance) if iOS has WidgetKit
- Accessibility audit

### Shared Assets

List assets that can be reused without modification:
- Lottie animation `.json` files
- Backend API — no changes needed
- Illustrations and other images (same files, load via Coil)
- Product analytics events (same event names, different SDK)

---

## Phase 5 — Create Beads Epics and Issues, or a Markdown Plan

| Situation | Produce |
|---|---|
| `beads-plan` is installed and `bd` works | Beads, as described below |
| `beads-plan` or `bd` is missing, or the user does not want beads | A Markdown plan. See Markdown Plan. |

Do not create beads with your own `bd create` calls when `beads-plan` is missing: its duplicate check is what makes a rerun safe.

Use the `beads-plan` skill to turn the Phase 4 plan into a beads epic with child beads. Pass it the feature inventory and tiers. It has a `port-planner` input contract, previews every bead, and creates nothing until you approve. It never writes to Linear.

### Epic Setup

- Slug: `<app-slug>-android-port`. Stable across reruns, so a rerun creates only the new features.
- Epic: `[App Name] Android Port`, label `port`, description = the port summary
- One sub-epic per tier present: `Tier 1: Foundation` ... `Tier 5: Polish`, label `tier-<n>`
- Keys: `<tier>-<feature-slug>`, e.g. `t1-foundation`, `t2-feed`

### Issue Template

Each feature becomes one bead under its tier sub-epic. The sections below go into the bead's `description`. The Acceptance Criteria list goes into `acceptance_criteria`.

```
Title: [Android] [Feature Name]

## Context
Porting [feature] from iOS. This is NOT a 1:1 copy — adapt to Android-native patterns.

## iOS Reference
- Screen: [iOS screen name/file]
- API endpoints used: [list]
- Backend services: [reuse existing]

## Android Implementation
- UI: [Compose approach from pattern mapping]
- Architecture: MVI with Orbit + Hilt (immutable state data class, intents, side effects)
- Design: Material 3 custom theme tokens from the Android design direction: [summary]

## What changes from iOS
- [specific adaptations]

## What stays the same
- [reusable backend, assets, etc.]

## Acceptance Criteria
- [ ] Feature works with existing backend (no new API endpoints)
- [ ] Uses Compose + Material 3 custom theme that follows the Android design direction (not default purple)
- [ ] Follows MVI pattern with Orbit + Hilt
- [ ] Android-native navigation (not iOS nav copied)
- [ ] Accessibility: contentDescription, 48dp touch targets
- [ ] Copy is specific and plain, with no AI-sounding lines
- [ ] Verified: [test command or manual check that proves the feature works]
```

### Labels, Type and Priority

- Labels: `port`, `tier-<n>`, and `backend-reuse` or `needs-new-backend` (e.g., CloudKit migration)
- Type: `feature` for screens and flows, `task` for setup and infra, `chore` for polish passes
- Priority: Tier 1 = 1, Tier 2-4 = 2, Tier 5 = 3, unless the user says otherwise

### Dependencies

- Tier N blocks Tier N+1: one `blocks` edge between adjacent tier sub-epics, not one per bead
- Foundation (Gradle, Hilt, Material 3 theme, app structure) is the first Tier 1 bead and blocks every other Tier 1 bead
- Auth blocks each feature that requires a signed-in user

After `beads-plan` verifies and syncs, hand off to `beads-cycle` to work the beads in order. Without `beads-cycle`, the user takes the next bead from `bd ready`.

### Markdown Plan

Write one file, `<app-slug>-android-port.md`, in the folder where the project keeps its plans. If there is none, use `docs/plans/`. Show the tier table and the path, and write the file only after the user approves.

The file contains, in this order:

1. **Summary:** the app, the goal, the reused backend, and the Android design direction
2. **Backend:** endpoints and services to reuse, and anything to migrate (for example CloudKit)
3. **Task table:** key, title, tier, type, priority, labels, blocked by
4. **One section per tier,** with each feature written out in the Issue Template, headed by its key
5. **Shared assets** and **open questions**

Use the same keys, labels, types, priorities and dependencies as above, so `beads-plan` can import the file later. On a rerun, update the same file: keep the keys and completed checkboxes, add new features, and list features that left the iOS app instead of deleting them.

---

## Quick Reference

| Step | Use | If not available |
|---|---|---|
| Scan iOS codebase | File exploration, thinking-graph | Written notes |
| Map patterns | `references/pattern-mapping.md` | Always available |
| Copy pass | `humanize` | Manual read and rewrite |
| Create epic + issues | `beads-plan` with `bd` | Markdown plan |
| Work the issues | `beads-cycle` | `bd ready`, or the Markdown plan in table order |
