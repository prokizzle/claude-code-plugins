---
name: port-planner
description: Use when planning an iOS-to-Android port. Scans the iOS codebase, maps features to Android-native patterns, identifies reusable backend services, and creates beads epics and issues. Triggers on 'port to Android', 'iOS to Android', 'Android version of my app', 'cross-platform planning', 'migrate to Android'
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

# iOS to Android Port Planner

Plans an Android port of an existing iOS app. Does NOT write Android code — it analyzes the iOS codebase, maps features to Android-native equivalents, and creates beads epics and issues for implementation.

**Core principle:** This is NOT a 1:1 copy. Every feature gets adapted to Android idioms using Material 3, Compose, and platform-native patterns.

## Prerequisites

- iOS project source code accessible in the working directory (or a sibling directory)
- `premium-core` plugin enabled (`beads-plan` creates the beads; needs `bd` v1.3.0+)
- `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` enabled (referenced in generated issues)
- `marketing-skills` plugin enabled (referenced for CRO issues)

## Orchestration Flow

```dot
digraph phases {
    rankdir=TB;
    "Phase 1: Scan iOS Codebase" -> "Phase 2: Identify Shared Backend";
    "Phase 2: Identify Shared Backend" -> "Phase 3: Map Features";
    "Phase 3: Map Features" -> "Phase 4: Generate Plan";
    "Phase 4: Generate Plan" -> "Phase 5: Create Beads Issues";
}
```

---

## Phase 1 — Scan iOS Codebase

Use thinking-graph to systematically inventory the iOS app.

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
- Sign in with Apple → map to Google Sign-In + Credential Manager
- Email/password → same backend, different UI
- OAuth providers → same backend
- Token storage: Keychain → EncryptedSharedPreferences

---

## Phase 3 — Map Features to Android Native

Use thinking-graph for each feature. Reference `references/pattern-mapping.md` for the translation table.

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
3. **Design:** Do NOT copy iOS design tokens. Use Material 3 with custom theme guidance from `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android`, and record an Android-specific design direction instead of mirroring iOS chrome.
4. **Permissions:** iOS requests permissions at point of use. Android has a different permission flow — adapt timing and rationale dialogs.
5. **Monetization:** StoreKit → Play Billing. Different product types, purchase flow, and verification.
6. **Typography:** iOS custom fonts via file bundling → Android runtime Google Fonts download.
7. **Animations:** Pow effects → Compose animation APIs. Lottie files can be reused.

---

## Phase 4 — Generate Implementation Plan

Organize features into a prioritized implementation plan:

### Priority Tiers

**Tier 1 — Foundation (do first):**
- Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (full mode) orchestrator (or sequence `premium-android init` → `configure` → `create`) for Gradle, Hilt, Material 3 theme, and baseline app structure
- Set up networking layer (Retrofit/Ktor) pointing to existing backend
- Auth flow implementation
- Core navigation structure

**Tier 2 — Core Features:**
- Main app screens in priority order
- Features that define the app's primary value

**Tier 3 — Secondary Features:**
- Settings, profile, preferences
- Social features, sharing
- Notifications setup (FCM)

**Tier 4 — Monetization & Growth:**
- Play Billing subscriptions (handled within the `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` workflow)
- Paywall screens (reference `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`)
- Onboarding CRO (reference `npx skills use coreyhaines31/marketingskills@onboarding-cro`)
- Referral program

**Tier 5 — Polish:**
- Lottie animations integration
- Compose animation recipes for micro-interactions
- Humanizer pass on all copy
- Widget (Glance) if iOS has WidgetKit
- Accessibility audit

### Shared Assets

List assets that can be reused without modification:
- Lottie animation `.json` files
- Backend API — no changes needed
- Bedrock-generated illustrations (same images, load via Coil)
- Product analytics events (same event names, different SDK)

---

## Phase 5 — Create Beads Epics and Issues

Use the `premium-core:beads-plan` skill to turn the Phase 4 plan into a beads epic with child beads. Pass it the feature inventory and tiers. It follows its `port-planner` caller contract (premium-core's `references/beads-plan/callers.md` section 3, loaded by beads-plan; not in this plugin), previews every bead, and creates nothing until you approve. It never writes to Linear.

### Epic Setup

- Slug: `<app-slug>-android-port`. Stable across reruns, so a rerun creates only the new features.
- Epic: `[App Name] Android Port`, label `port`, description = the port summary
- One sub-epic per tier present: `Tier 1: Foundation` ... `Tier 5: Polish`, label `tier-<n>`
- Keys: `<tier>-<feature-slug>`, e.g. `t1-foundation`, `t2-feed`

### Bead Template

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
- Architecture: MVI with Orbit + Hilt (see `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android`)
- Design: Material 3 custom theme tokens aligned to the recorded `android-design-direction`

## What changes from iOS
- [specific adaptations]

## What stays the same
- [reusable backend, assets, etc.]

## Acceptance Criteria
- [ ] Feature works with existing backend (no new API endpoints)
- [ ] Uses Compose + Material 3 custom theme aligned to the recorded `android-design-direction` (not default purple)
- [ ] Follows MVI pattern with Orbit + Hilt
- [ ] Android-native navigation (not iOS nav copied)
- [ ] Accessibility: contentDescription, 48dp touch targets
- [ ] No AI-sounding copy (run humanizer)
```

### Labels, Type and Priority

- Labels: `port`, `tier-<n>`, and `backend-reuse` or `needs-new-backend` (e.g., CloudKit migration)
- Type: `feature` for screens and flows, `task` for setup and infra, `chore` for polish passes
- Priority: Tier 1 = 1, Tier 2-4 = 2, Tier 5 = 3, unless the user says otherwise

### Dependencies

- Tier N blocks Tier N+1: one `blocks` edge between adjacent tier sub-epics, not one per bead
- Foundation (`npx skills use feeling-mindful/feeling-mindful-plugins@premium-android`, full mode) is the first Tier 1 bead and blocks every other Tier 1 bead
- Auth blocks each feature that requires a signed-in user

After `beads-plan` verifies and syncs, hand off to `premium-core:beads-cycle` to work the beads in order.

---

## Quick Reference

| Step | Skill/Tool Used |
|---|---|
| Scan iOS codebase | Thinking-graph + file exploration |
| Map patterns | `references/pattern-mapping.md` |
| Android setup | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (referenced in issues) |
| CRO optimization | `npx skills use coreyhaines31/marketingskills@onboarding-cro`, `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` (referenced in issues) |
| Copy cleanup | `npx skills use blader/humanizer@humanizer` (referenced in issues) |
| Create beads epic + issues | `premium-core:beads-plan` |
| Work the beads | `premium-core:beads-cycle` |
