# Orchestrator Gap Fill — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill all identified gaps across 6 orchestrator plugins — fix stale refs, expand Android/React Router/port coverage, build the premium-watch orchestrator, add cross-platform observability/testing, and add graphics-rich app support.

**Architecture:** Each sub-project produces self-contained file changes that can be committed independently. Sub-projects A–E and H are parallelizable. F and G depend on earlier work. All changes are markdown reference docs and skill router files — no application code.

**Tech Stack:** Markdown, YAML frontmatter, `gh` CLI (for validation), `jq` (for plugin.json edits)

---

## Task 1: Fix stale cross-plugin references (Sub-project A)

**Files:**
- Modify: `plugins/premium-ios/references/full.md`
- Modify: `plugins/premium-ios/references/audit.md`
- Modify: `plugins/premium-android/references/full.md`
- Modify: `plugins/premium-android/references/audit.md`

- [ ] **Step 1: Fix premium-ios/references/full.md**

Replace `/premium-growth` with `/premium-core growth` on line 121.
Replace `/premium-humanize` with `/premium-core humanize` on line 127.

```bash
cd /path/to/feeling-mindful-plugins
grep -n 'premium-growth\|premium-humanize' plugins/premium-ios/references/full.md
```

Use the Edit tool to make both replacements. Verify no other stale refs remain:

```bash
grep -n 'premium-growth\|premium-humanize' plugins/premium-ios/references/full.md
```

Expected: no output.

- [ ] **Step 2: Fix premium-ios/references/audit.md**

Replace `/premium-humanize` with `/premium-core humanize` at lines 168, 271, and 317.

```bash
grep -n 'premium-humanize' plugins/premium-ios/references/audit.md
```

Use `replace_all: true` with Edit tool to replace all occurrences of `/premium-humanize` with `/premium-core humanize`.

Verify:

```bash
grep -n 'premium-humanize' plugins/premium-ios/references/audit.md
```

Expected: no output.

- [ ] **Step 3: Fix premium-android/references/full.md**

Replace `/premium-growth` with `/premium-core growth` on line 106.
Replace `/premium-humanize` with `/premium-core humanize` on line 112.

Verify:

```bash
grep -n 'premium-growth\|premium-humanize' plugins/premium-android/references/full.md
```

Expected: no output.

- [ ] **Step 4: Fix premium-android/references/audit.md**

Replace `/premium-humanize` with `/premium-core humanize` at lines 111 and 126.

Verify:

```bash
grep -n 'premium-humanize' plugins/premium-android/references/audit.md
```

Expected: no output.

- [ ] **Step 5: Validate no stale refs remain anywhere**

```bash
grep -rn 'premium-growth\|premium-humanize' plugins/ --include='*.md' | grep -v 'premium-core'
```

Expected: no output. All references now point to `/premium-core growth` or `/premium-core humanize`.

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-ios/references/full.md plugins/premium-ios/references/audit.md \
       plugins/premium-android/references/full.md plugins/premium-android/references/audit.md
git commit -m "fix: update stale cross-plugin refs to use /premium-core growth and /premium-core humanize"
```

---

## Task 2: Update premium-core menu + full-stack orchestrator (Sub-project E)

**Files:**
- Modify: `plugins/premium-core/skills/premium-core/SKILL.md`
- Modify: `plugins/premium-core/references/full-stack.md`

- [ ] **Step 1: Update pr-fix-all description in router table**

Read `plugins/premium-core/skills/premium-core/SKILL.md`. In the sub-commands table, change the `pr-fix-all` row's Purpose column from:

```
Fix all PR review comments (CodeRabbit + Copilot + human)
```

to:

```
Fix all PR issues — review comments, CI/deploy failures, and CodeQL alerts
```

Also update the interactive menu item #6 description to match.

- [ ] **Step 2: Add React Router to full-stack.md Option 1**

Read `plugins/premium-core/references/full-stack.md`. Find the "Option 1: Web + API" section.

Change the prompt from:

```
Ask: "Which web framework? 1. Next.js  2. Astro"
```

to:

```
Ask: "Which web framework? 1. Next.js  2. React Router v7  3. Astro"
```

- [ ] **Step 3: Add React Router path block**

After the existing "Astro path:" block in Option 1, add:

```markdown
**React Router path:** Tell the user to invoke `/premium-web:react-router full`.
- This runs the full React Router orchestrator: research → init → configure → design system → features → audit
- Record the web design decisions it produces and carry them forward into API/mobile phases
- Wait for it to complete before proceeding to API phase
```

- [ ] **Step 4: Update Option 3 (Full stack) to include React Router**

In the "Option 3" section (if it has a web framework selection), add React Router v7 as a third choice alongside Next.js and Astro.

- [ ] **Step 5: Verify and commit**

```bash
grep -n 'React Router' plugins/premium-core/references/full-stack.md
grep -n 'CI/deploy' plugins/premium-core/skills/premium-core/SKILL.md
git add plugins/premium-core/skills/premium-core/SKILL.md plugins/premium-core/references/full-stack.md
git commit -m "fix: update premium-core pr-fix-all description and add React Router to full-stack orchestrator"
```

---

## Task 3: Expand ios-to-android-port pattern mapping (Sub-project D)

**Files:**
- Modify: `plugins/ios-to-android-port/references/pattern-mapping.md`

- [ ] **Step 1: Read the existing file**

Read `plugins/ios-to-android-port/references/pattern-mapping.md` to find the end of the last section (Data & Networking).

- [ ] **Step 2: Add Accessibility section**

Append after the last existing section:

```markdown
## Accessibility

| iOS | Android | Adaptation |
|---|---|---|
| VoiceOver + `accessibilityLabel` | TalkBack + `contentDescription` / `Modifier.semantics {}` | Compose uses `Modifier.semantics {}` block, not per-view modifiers |
| Dynamic Type (`UIFont.TextStyle`) | `sp` units + system font scale | Android scales automatically with `sp`, no explicit TextStyle enum |
| `accessibilityAction` | `Modifier.clickable` + custom semantics actions | Compose merges descendant semantics by default — different mental model |
| `.accessibilityElement(children: .combine)` | `Modifier.semantics(mergeDescendants = true)` | Same concept, different API |
| `UIAccessibility.post(.screenChanged)` | `AccessibilityManager.sendAccessibilityEvent()` | Android uses event types (TYPE_WINDOW_STATE_CHANGED) |
```

- [ ] **Step 3: Add Monetization section**

```markdown
## Monetization

| iOS (StoreKit 2) | Android (Play Billing 7) | Adaptation |
|---|---|---|
| `Product.products(for:)` | `BillingClient.queryProductDetailsAsync()` | Callback-based — wrap in coroutine |
| `product.purchase()` | `BillingClient.launchBillingFlow()` | Activity-scoped, not view-scoped. Requires Activity reference. |
| `Transaction.currentEntitlements` | `BillingClient.queryPurchasesAsync()` | Must verify with backend — Play doesn't have reliable local entitlements |
| `Transaction.updates` (async stream) | `PurchasesUpdatedListener` | Callback-based listener, not async stream |
| `StoreKit.Configuration` (test file) | License testers + Play Console | No local StoreKit-like config file on Android. Use Play Console test tracks. |
| `AppStore.sync()` (restore) | `BillingClient.queryPurchasesAsync()` | Same call as entitlement check — no separate restore API |
```

- [ ] **Step 4: Add Notifications section**

```markdown
## Notifications

| iOS (APNs) | Android (FCM) | Adaptation |
|---|---|---|
| `UNUserNotificationCenter.requestAuthorization()` | `NotificationManagerCompat` + runtime permission (API 33+) | Android requires notification channels AND runtime permission |
| `UNNotificationContent` | `NotificationCompat.Builder` | Builder pattern, not struct initialization |
| Rich push (Notification Service Extension) | `FirebaseMessagingService` + custom layout | No extension model — handle in `onMessageReceived()` |
| `UNNotificationCategory` + actions | `NotificationCompat.Action` | Actions attached per-notification, not per-category |
| `UNNotificationSound.default` | `NotificationChannel.setSound()` | Sound set on channel, not per-notification |
| Badge count (`UNUserNotificationCenter.setBadgeCount()`) | `ShortcutBadger` or launcher-specific APIs | No standard badge API on Android — fragmented |
```

- [ ] **Step 5: Add Deep Links section**

```markdown
## Deep Links

| iOS (Universal Links) | Android (App Links) | Adaptation |
|---|---|---|
| `apple-app-site-association` JSON | `assetlinks.json` + `<intent-filter>` in AndroidManifest | Android needs BOTH server file AND manifest declaration |
| `NavigationPath` deep link handling | Navigation Compose `deepLinks` parameter on routes | Route strings with argument placeholders (`{id}`), not typed paths |
| `NSUserActivity` / Handoff | No direct equivalent | Use App Links + `SavedStateHandle` for state restoration |
| `webpageURL` on `NSUserActivity` | `intent.data` URI | Access incoming URL from Intent extras |
| `UIApplication.open(url)` | `startActivity(Intent(ACTION_VIEW, uri))` | Intent-based, not URL-based dispatch |
```

- [ ] **Step 6: Add Testing section**

```markdown
## Testing

| iOS | Android | Adaptation |
|---|---|---|
| Swift Testing (`@Test`, `#expect`) | JUnit 5 + Kotest | Kotest is closest to Swift Testing's DSL style |
| XCUITest | Compose Testing (`ComposeTestRule`) | Compose Testing is node-based (semantics tree), not element-based |
| `@MainActor` test isolation | `@get:Rule ComposeContentTestRule` | Different isolation model — Compose uses test rules |
| Preview-based visual testing | Compose Preview Screenshot Testing | Similar concept, different tooling |
| `XCTAssertEqual` | `assertEquals` (JUnit) / `shouldBe` (Kotest) | Kotest matchers feel more like Swift Testing `#expect` |
| Xcode Test Navigator | Android Studio test runner | Same concept, different IDE integration |
```

- [ ] **Step 7: Add Observability section**

```markdown
## Observability

| iOS | Android | Adaptation |
|---|---|---|
| Sentry iOS SDK (`SentrySDK.start()`) | Sentry Android SDK (auto-init via manifest) | Same org/project can receive both — shared dashboard |
| MetricKit (`MXMetricManager`) | Firebase Performance Monitoring | No direct MetricKit equivalent — Firebase Perf or custom Sentry transactions |
| OSLog / `Logger` | Timber | Timber is the standard Android logging facade |
| Instruments profiling | Android Studio Profiler | Different tool, same concepts (CPU, memory, network, energy traces) |
| `os_signpost` | `Trace.beginSection()` / `Trace.endSection()` | System trace API for custom performance markers |
```

- [ ] **Step 8: Add Shared Backend section**

```markdown
## Shared Backend

The Android app connects to the SAME backend as iOS. Do NOT re-implement backend services.

### Shared verbatim (same SDK, same config)
- Firebase (Auth, Firestore, Cloud Functions, Cloud Messaging topic subscriptions)
- Supabase (if used — same project, same tables)
- REST/GraphQL API endpoints (same base URL, same contracts)
- Sentry org (separate platform projects, shared dashboards)
- PostHog/Amplitude (same project, `platform` property for filtering)

### Need platform adapters
- Push notification registration: APNs device token → FCM registration token (different registration flow, same backend topic/token storage)
- Deep link routing: Universal Links AASA → App Links assetlinks.json (different config, same URL patterns)
- Keychain → EncryptedSharedPreferences (different API, same secret storage concept)
- App Tracking Transparency → no Android equivalent (Android uses Ad ID opt-out)

### Platform-exclusive (no shared equivalent)
- HealthKit → Health Connect (different data models, different permissions)
- StoreKit 2 → Play Billing 7 (completely different purchase/entitlement APIs)
- CloudKit → no Android equivalent (use Firebase/Supabase instead)
- App Clips → Instant Apps (different architecture, similar user-facing concept)
- Keychain Sharing (app groups) → no Android equivalent (use backend token sync)
```

- [ ] **Step 9: Verify line count and commit**

```bash
wc -l plugins/ios-to-android-port/references/pattern-mapping.md
```

Expected: ~200-230 lines (was 87, adding ~130 lines of new content).

```bash
git add plugins/ios-to-android-port/references/pattern-mapping.md
git commit -m "feat(ios-to-android-port): add accessibility, monetization, notifications, deep links, testing, observability, and shared backend mapping sections"
```

---

## Task 4: Expand Android detection-rules to 14 areas (Sub-project B1-B2)

**Files:**
- Modify: `plugins/premium-android/references/detection-rules.md`
- Modify: `plugins/premium-android/references/full.md`

- [ ] **Step 1: Read existing Android detection-rules**

Read `plugins/premium-android/references/detection-rules.md` to understand the current structure and find where to append new areas.

- [ ] **Step 2: Read iOS detection-rules for reference**

Read `plugins/premium-ios/references/detection-rules.md` to see the format for the 5 areas iOS has that Android doesn't: `project-config`, `components`, `platform-integration`, `observability`, `notifications`.

- [ ] **Step 3: Add project-config detection area**

Append a new `## Area: project-config` section following the same tri-state format as existing areas. Detection signals:
- ✗: No `CLAUDE.md` in project root
- ⚠: `CLAUDE.md` exists but missing build commands (`./gradlew build`), architecture description, or test commands
- ✓: `CLAUDE.md` has build commands, architecture (MVI/Hilt/Compose), test commands, and key file paths

- [ ] **Step 4: Add components detection area**

Append `## Area: components` section:
- ✗: No shared `ui/components/` or `designsystem/` directory, no reusable Composables
- ⚠: Some shared Composables exist but no organized library or theme integration
- ✓: Organized component library under `ui/components/` or `designsystem/` with Material 3 theme tokens, preview annotations

- [ ] **Step 5: Add platform-integration detection area**

Append `## Area: platform-integration` section:
- ✗: No App Shortcuts (`shortcuts.xml`), no widgets (`AppWidgetProvider`), no deep links (`<intent-filter>` with `autoVerify`)
- ⚠: Partial — e.g., deep links present but no widgets or shortcuts
- ✓: App Shortcuts configured, at least one widget, deep links verified with `assetlinks.json`

- [ ] **Step 6: Add observability detection area**

Append `## Area: observability` section:
- ✗: No Sentry dependency in `libs.versions.toml`, no analytics SDK, no crash reporting
- ⚠: Partial — e.g., Firebase Analytics present but no Sentry or error tracking
- ✓: Sentry Android SDK configured, analytics SDK active, performance monitoring enabled

- [ ] **Step 7: Add notifications detection area**

Append `## Area: notifications` section:
- ✗: No FCM dependency, no `NotificationChannel` creation, no `POST_NOTIFICATIONS` permission
- ⚠: FCM dependency exists but channels not created or permission not requested at runtime
- ✓: FCM configured, notification channels created per category, runtime permission handled, `FirebaseMessagingService` implemented

- [ ] **Step 8: Update full.md status matrix**

Read `plugins/premium-android/references/full.md`. Find the status matrix block (around lines 42-65). Add the 5 new areas to the matrix display, matching the pattern of existing entries:

```
  project-config:      ⚠ CLAUDE.md missing build commands
  components:          ✗ No shared Compose components
  platform-integration: ✗ No shortcuts, widgets, or deep links
  observability:       ✗ No Sentry or analytics configured
  notifications:       ✗ No FCM or notification channels
```

Also update the Plan section below the matrix to include these areas in the appropriate phases.

- [ ] **Step 9: Commit**

```bash
git add plugins/premium-android/references/detection-rules.md plugins/premium-android/references/full.md
git commit -m "feat(premium-android): expand detection-rules from 9 to 14 areas, update full.md status matrix"
```

---

## Task 5: Add Android aws-setup reference (Sub-project B3a)

**Files:**
- Create: `plugins/premium-android/references/aws-setup.md`

- [ ] **Step 1: Read iOS aws-setup as source**

Read `plugins/premium-ios/references/aws-setup.md`.

- [ ] **Step 2: Copy to Android**

The AWS Bedrock + IAM setup is platform-agnostic. Copy the file verbatim to `plugins/premium-android/references/aws-setup.md`. No adaptation needed — the AWS profile, IAM MCP, and nova-canvas MCP configuration are identical regardless of whether the app is iOS or Android.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-android/references/aws-setup.md
git commit -m "feat(premium-android): add aws-setup reference (copied from premium-ios, platform-agnostic)"
```

---

## Task 6: Create Android ui-kit reference (Sub-project B3b)

**Files:**
- Create: `plugins/premium-android/references/ui-kit.md`

- [ ] **Step 1: Read iOS ui-kit as source**

Read `plugins/premium-ios/references/ui-kit.md` to understand the structure and coverage.

- [ ] **Step 2: Write Android ui-kit reference**

Create `plugins/premium-android/references/ui-kit.md` adapted for Compose + Material 3. Cover the same component categories as iOS but with Android-native patterns:

Structure:
1. Component library setup (package structure, theme integration)
2. Buttons (FilledButton, OutlinedButton, TextButton, IconButton, FAB, ExtendedFAB)
3. Cards (ElevatedCard, FilledCard, OutlinedCard with Material 3 tokens)
4. Inputs (TextField, OutlinedTextField, SearchBar, DropdownMenu)
5. Lists (LazyColumn items, ListItem composable, swipe-to-dismiss)
6. Dialogs (AlertDialog, DatePickerDialog, TimePickerDialog, BottomSheetDialog)
7. Bottom Sheets (ModalBottomSheet, standard, persistent)
8. Loading states (CircularProgressIndicator, LinearProgressIndicator, Skeleton/Shimmer)
9. Empty states (centered message + icon + action button pattern)

Each component section should include: when to use, Material 3 token integration, preview annotation, and a code template.

Target: ~200 lines.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-android/references/ui-kit.md
git commit -m "feat(premium-android): add Compose component library reference (ui-kit)"
```

---

## Task 7: Create Android chrome-theming reference (Sub-project B3c)

**Files:**
- Create: `plugins/premium-android/references/chrome-theming.md`

- [ ] **Step 1: Read iOS chrome-theming as source**

Read `plugins/premium-ios/references/chrome-theming.md`.

- [ ] **Step 2: Write Android chrome-theming reference**

Create `plugins/premium-android/references/chrome-theming.md` adapted for Material 3. Cover:

1. TopAppBar (SmallTopAppBar, MediumTopAppBar, LargeTopAppBar — scrollBehavior, colors, title styles)
2. BottomNavigationBar (NavigationBar with NavigationBarItem — selected/unselected icons, labels, badge)
3. NavigationRail (for tablet/foldable — header, alignment, FAB integration)
4. SystemBars (edge-to-edge via `enableEdgeToEdge()`, status bar color, navigation bar color, WindowInsetsCompat)
5. Dynamic Color (Material You — `dynamicDarkColorScheme()` / `dynamicLightColorScheme()` vs custom palette)
6. Scaffold integration (how TopAppBar + BottomBar + FAB + Drawer compose together in Scaffold)

Target: ~120 lines.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-android/references/chrome-theming.md
git commit -m "feat(premium-android): add Material 3 chrome-theming reference (TopAppBar, BottomNav, NavigationRail)"
```

---

## Task 8: Create Android visual-strategies reference (Sub-project B3d)

**Files:**
- Create: `plugins/premium-android/references/visual-strategies.md`

- [ ] **Step 1: Read iOS visual-strategies as source**

Read `plugins/premium-ios/references/visual-strategies.md` (this is 1644 lines — large file). Focus on understanding the structure and decision framework rather than copying all content.

- [ ] **Step 2: Write Android visual-strategies reference**

Create `plugins/premium-android/references/visual-strategies.md` adapted for Material 3 design language. Key sections:

1. Visual strategy decision framework (same as iOS — category → visual direction)
2. Dynamic Color vs Custom Palette decision (when to use Material You vs branded colors)
3. Shape system (Material 3 shape scale: none, extraSmall, small, medium, large, extraLarge, full)
4. Elevation/shadow system (Material 3 tonal elevation vs shadow elevation)
5. Motion emphasis (Material motion system: shared axis, container transform, fade through, fade)
6. Typography scale (Material 3 type scale: display, headline, title, body, label)
7. Icon strategy (Material Symbols vs custom icon set, filled vs outlined)
8. Per-screen strategy worksheet (same concept as iOS — which screens get stock M3 vs custom rendering)

Keep this focused at ~250-300 lines. iOS's 1644-line visual-strategies file includes extensive code templates; Android's version should focus on the decision framework and M3-specific patterns, with code templates in ui-kit.md and chrome-theming.md.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-android/references/visual-strategies.md
git commit -m "feat(premium-android): add Material 3 visual-strategies reference"
```

---

## Task 9: Add ui-kit and chrome sub-commands to Android router (Sub-project B4)

**Files:**
- Modify: `plugins/premium-android/skills/premium-android/SKILL.md`

- [ ] **Step 1: Read current Android router**

Read `plugins/premium-android/skills/premium-android/SKILL.md`.

- [ ] **Step 2: Add ui-kit and chrome to sub-commands table**

Add two rows to the sub-commands table:

```markdown
| ui-kit | `references/ui-kit.md` | Compose component library |
| chrome | `references/chrome-theming.md` | TopAppBar, BottomNav, NavigationRail, SystemBars theming |
```

- [ ] **Step 3: Add to interactive menu**

Add two new numbered items to the interactive menu:

```
> 9. ui-kit        — Compose component library
> 10. chrome       — TopAppBar, BottomNav, NavigationRail theming
```

Renumber if necessary to keep logical ordering.

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-android/skills/premium-android/SKILL.md
git commit -m "feat(premium-android): add ui-kit and chrome sub-commands to router"
```

---

## Task 10: Create React Router v7 detection-rules (Sub-project C, file 1 of 13)

**Files:**
- Create: `plugins/premium-web/references/react-router/detection-rules.md`

- [ ] **Step 1: Read Next.js detection-rules as source**

Read `plugins/premium-web/references/nextjs/detection-rules.md` to understand the structure.

- [ ] **Step 2: Write React Router detection-rules**

Create `plugins/premium-web/references/react-router/detection-rules.md` with detection areas adapted for RR7:

Areas to detect (same categories as Next.js but different signals):
- `infra`: `react-router.config.ts` present, `vite.config.ts`, `package.json` with `react-router` dep
- `architecture`: loader/action patterns, route module structure, TanStack Query usage
- `design-tokens`: Tailwind v4 `@theme` block, DaisyUI config
- `typography`: Custom fonts configured in CSS/Tailwind
- `components`: Shared component library directory
- `auth`: Clerk/Supabase/Firebase auth middleware or loader guards
- `data`: Drizzle config, database connection, service layer
- `payments`: Stripe dependencies, webhook action handlers
- `observability`: Sentry RR7 integration, PostHog, analytics
- `testing`: Vitest config, Playwright config, test directories
- `ci`: GitHub Actions workflow, Vercel project linked
- `copy`: Marketing page copy quality (AI-ism detection)
- `seo`: Meta exports, sitemap, robots.txt, structured data

Each area follows ✗/⚠/✓ tri-state with specific file/config signals.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-web/references/react-router/detection-rules.md
git commit -m "feat(premium-web): add React Router v7 detection-rules"
```

---

## Task 11: Create React Router v7 remaining references (Sub-project C, files 2-13)

**Files:**
- Create: `plugins/premium-web/references/react-router/premium-design-system.md`
- Create: `plugins/premium-web/references/react-router/billing-abstraction.md`
- Create: `plugins/premium-web/references/react-router/email-marketing.md`
- Create: `plugins/premium-web/references/react-router/realtime-push.md`
- Create: `plugins/premium-web/references/react-router/service-layer-pattern.md`
- Create: `plugins/premium-web/references/react-router/cms-content-link.md`
- Create: `plugins/premium-web/references/react-router/drizzle-schema.md`
- Create: `plugins/premium-web/references/react-router/nova-assets.md`
- Create: `plugins/premium-web/references/react-router/observability-stack.md`
- Create: `plugins/premium-web/references/react-router/scaling-cost-matrix.md`
- Create: `plugins/premium-web/references/react-router/architecture-decisions.md`
- Create: `plugins/premium-web/references/react-router/turborepo-config.md`

- [ ] **Step 1: Read all Next.js source references**

Read each of the 12 Next.js reference files that will be adapted:
- `plugins/premium-web/references/nextjs/premium-design-system.md`
- `plugins/premium-web/references/nextjs/billing-abstraction.md`
- `plugins/premium-web/references/nextjs/email-marketing.md`
- `plugins/premium-web/references/nextjs/realtime-push.md`
- `plugins/premium-web/references/nextjs/service-layer-pattern.md`
- `plugins/premium-web/references/nextjs/cms-content-link.md`
- `plugins/premium-web/references/nextjs/drizzle-schema.md`
- `plugins/premium-web/references/nextjs/nova-assets.md`
- `plugins/premium-web/references/nextjs/observability-stack.md`
- `plugins/premium-web/references/nextjs/scaling-cost-matrix.md`
- `plugins/premium-web/references/nextjs/architecture-decisions.md`
- `plugins/premium-web/references/nextjs/turborepo-config.md`

- [ ] **Step 2: Create each reference file adapted for React Router v7**

For each file, adapt the content following these RR7 conventions:
- **Server Components → loaders/actions**: Any Next.js RSC data fetching becomes RR7 `loader` functions. Any mutation becomes RR7 `action` functions.
- **API Routes → action handlers**: Next.js `app/api/` routes become RR7 `action` exports on resource routes.
- **next/image, next/link → standard HTML/React**: RR7 uses `<Link>` from react-router, standard `<img>` or a chosen image optimization library.
- **Server state → TanStack Query**: Where Next.js uses RSC cache, RR7 uses TanStack Query for client-side cache with loader prefetch.
- **Middleware → loader guards**: Next.js middleware auth checks become RR7 loader-level auth guards.
- **Vercel-specific → Vite-aware**: Build references use Vite config, not next.config.

Write each file as standalone content. Do NOT use "see the Next.js version" — each file must be self-contained for RR7 developers.

- [ ] **Step 3: Verify file count**

```bash
ls plugins/premium-web/references/react-router/ | wc -l
```

Expected: 20 files (7 existing + 13 new).

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-web/references/react-router/
git commit -m "feat(premium-web): add 12 specialized React Router v7 references (billing, email, realtime, service-layer, CMS, database, assets, observability, scaling, architecture, turborepo, design-system)"
```

---

## Task 12: Build premium-watch router skill (Sub-project F1)

**Files:**
- Modify: `plugins/premium-watch/skills/premium-watch/SKILL.md`

- [ ] **Step 1: Read current flat SKILL.md**

Read `plugins/premium-watch/skills/premium-watch/SKILL.md` — this is the existing design-patterns content that will move to a reference file.

- [ ] **Step 2: Save current content for design-patterns reference**

Copy the entire body content (everything below the YAML frontmatter) — this becomes `references/design-patterns.md` in Task 13.

- [ ] **Step 3: Replace SKILL.md with router**

Rewrite `plugins/premium-watch/skills/premium-watch/SKILL.md` as a router skill following the exact same pattern as `plugins/premium-ios/skills/premium-ios/SKILL.md`:

```markdown
---
name: premium-watch
description: Use when designing or building watchOS apps, implementing WatchKit/SwiftUI watch interfaces, choosing watch interaction patterns, designing complications, or optimizing for wrist-worn glanceability. Accepts sub-commands: full, init, configure, create, refactor, audit, research, design-patterns. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference file | Purpose |
|---------|---------------|---------|
| full | `references/full.md` | Complete transformation orchestrator |
| init | `references/init.md` | Scaffold watchOS target, WatchConnectivity, extension |
| configure | `references/configure.md` | Signing, complication families, HealthKit entitlements |
| create | `references/create.md` | Watch design system, complications, glance layouts, haptics |
| refactor | `references/refactor.md` | MVI migration, battery optimization, background refresh |
| audit | `references/audit.md` | 14-area quality scan |
| research | `references/research.md` | watchOS market research |
| design-patterns | `references/design-patterns.md` | Category-specific watch UX patterns (fitness, health, productivity, etc.) |

### No args — Interactive menu

Present to the user:

> **Premium Watch** — what would you like to do?
>
> 1. full            — Complete premium transformation (detects state, chains everything)
> 2. init            — Scaffold watchOS target, Watch Connectivity, extension setup
> 3. configure       — Signing, capabilities, complication families
> 4. create          — Watch design system, complications, glance layouts, haptics
> 5. refactor        — MVI migration, battery optimization, background refresh
> 6. audit           — 14-area quality scan
> 7. research        — watchOS market research
> 8. design-patterns — Category-specific watch UX patterns reference
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc at `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`
2. Follow its instructions exactly
3. For research, delegate to `/premium-core research`
```

Verify description is under 1024 chars.

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-watch/skills/premium-watch/SKILL.md
git commit -m "feat(premium-watch): replace flat design-patterns SKILL.md with router supporting 8 sub-commands"
```

---

## Task 13: Create premium-watch reference files (Sub-project F2-F4)

**Files:**
- Create: `plugins/premium-watch/references/design-patterns.md`
- Create: `plugins/premium-watch/references/detection-rules.md`
- Create: `plugins/premium-watch/references/full.md`
- Create: `plugins/premium-watch/references/init.md`
- Create: `plugins/premium-watch/references/configure.md`
- Create: `plugins/premium-watch/references/create.md`
- Create: `plugins/premium-watch/references/refactor.md`
- Create: `plugins/premium-watch/references/audit.md`
- Create: `plugins/premium-watch/references/research.md`

- [ ] **Step 1: Create references/ directory**

```bash
mkdir -p plugins/premium-watch/references
```

- [ ] **Step 2: Create design-patterns.md**

Move the body content saved from Task 12 Step 2 into `plugins/premium-watch/references/design-patterns.md`. This is the existing watchOS UX patterns content (fitness, health, productivity, communication, navigation, finance, media, smart home) prefixed with a title:

```markdown
# watchOS Design Patterns

> **Core Law:** Faster is more. 2-second glance, 15-second interaction, 1-tap to act.
> **Operating Rule:** The watch answers ONE question or completes ONE action per wrist raise.

[... rest of existing SKILL.md body content ...]
```

- [ ] **Step 3: Create detection-rules.md**

Create `plugins/premium-watch/references/detection-rules.md` with 14 detection areas. Follow the same format as iOS/Android detection-rules. Each area has:
- Area name
- ✗ missing signals
- ⚠ needs-work signals
- ✓ done signals

Areas:
1. `infra` — watchOS target in Tuist/Xcode, WatchKit extension, SPM dependencies
2. `project-config` — CLAUDE.md has watch build commands, watch architecture documented
3. `architecture` — MVI pattern in watch screens, state management
4. `design-tokens` — Watch-specific color palette, sizing for 40-49mm displays
5. `typography` — SF Compact/Rounded configured, minimum 12pt body text
6. `complications` — At least one ComplicationFamily supported, timeline provider implemented
7. `glanceability` — Hero metrics 72pt+, 1-4 metrics per screen, 2-second comprehension test
8. `haptics` — WKHapticType usage for confirmations/transitions, no over-hapticization
9. `connectivity` — WCSession activated, companion app data transfer working
10. `icons` — Watch app icon, complication icons in asset catalog
11. `copy` — Ultra-short copy appropriate for wrist, AI-ism detection
12. `monetization` — In-app purchase handling (delegates to phone or standalone)
13. `security` — Keychain on watch, data protection, sensitive data not stored on watch
14. `notifications` — Watch notification categories, actionable notifications, notification grouping

- [ ] **Step 4: Create full.md**

Create `plugins/premium-watch/references/full.md` following the same structure as `plugins/premium-ios/references/full.md`. The 10-step orchestrator:

1. Product Marketing Context — check `.agents/product-marketing-context.md`
2. Research — invoke `/premium-watch research`
3. Full Detection — run all 14 areas from detection-rules.md, present status matrix
4. Init — invoke `/premium-watch init`. Gate: build succeeds.
5. Configure — invoke `/premium-watch configure`. Gate: build succeeds.
6. Refactor — invoke `/premium-watch refactor`. Gate: user reviews, build succeeds.
7. Create — invoke `/premium-watch create`. Gate: user reviews design output.
8. Growth — invoke `/premium-core growth`. Skip if companion iOS app handles monetization.
9. Humanize — invoke `/premium-core humanize`.
10. Audit — invoke `/premium-watch audit`. Present final 14-area report.

Prerequisites: premium-ios plugin (companion app), premium-core plugin, marketing-skills plugin, Axiom plugin. Resume capability via detection-based state recovery.

- [ ] **Step 5: Create init.md**

Create `plugins/premium-watch/references/init.md`:

1. Detect if iOS companion project exists (required — watch apps need a companion)
2. Add watchOS target via Tuist (`Target.watchApp`) or manual Xcode target addition
3. Configure WatchKit extension with `WKApplication` lifecycle
4. Set up `WCSession` for companion app data transfer
5. Add SPM dependencies shared with iOS target
6. Create initial watch app entry point (`@main struct WatchApp: App`)
7. Set deployment target to watchOS 11+ (companion to iOS 26)
8. Gate: `tuist generate && tuist build` (or `xcodebuild -scheme WatchApp`) succeeds

- [ ] **Step 6: Create configure.md**

Create `plugins/premium-watch/references/configure.md`:

1. Code signing for watchOS target (separate provisioning profile)
2. Capabilities: HealthKit (if health/fitness), Background Modes (background refresh, workout processing)
3. Complication families: select which families to support based on app category (circularSmall, modularSmall, modularLarge, utilitarianSmall, utilitarianSmallFlat, utilitarianLarge, graphicCorner, graphicCircular, graphicRectangular, graphicExtraLarge)
4. Entitlements: HealthKit, background refresh, workout session
5. Info.plist: complication supported families, WKCompanionAppBundleIdentifier
6. Gate: build succeeds

- [ ] **Step 7: Create create.md**

Create `plugins/premium-watch/references/create.md`:

1. Load design-patterns.md for category-specific guidance
2. Watch design tokens: color palette (limited to high-contrast for small screen), sizing grid (40mm/44mm/45mm/49mm), corner radius
3. Typography: SF Compact for UI text, SF Rounded for display numbers, minimum sizes (12pt body, 72pt+ hero metrics)
4. Complication templates: one template per supported family, data source connection
5. Glance layouts: per-screen metric layouts following 1-4 metric rule
6. Haptic patterns: define haptic map (which user actions trigger which WKHapticType)
7. Navigation pattern: choose one (hierarchical, vertical page, horizontal page, TabView) based on app category
8. Gate: user reviews design output

- [ ] **Step 8: Create refactor.md**

Create `plugins/premium-watch/references/refactor.md`:

1. Scan using detection-rules.md, filter to ⚠ needs-work areas
2. MVI migration for watch screens (simpler state than iOS — fewer side effects, smaller state objects)
3. Battery-conscious patterns: minimize background refresh frequency, use `WKExtendedRuntimeSession` sparingly, prefer complications over app launches
4. Background task budget: `WKApplicationRefreshBackgroundTask` scheduling, `BGTaskScheduler` on watchOS 11+
5. Connectivity optimization: batch `WCSession` transfers, use `transferUserInfo` for reliable delivery vs `sendMessage` for immediate
6. Gate: user reviews, build succeeds

- [ ] **Step 9: Create audit.md**

Create `plugins/premium-watch/references/audit.md`:

1. Run all 14 detection areas from detection-rules.md
2. Present results as ✗/⚠/✓ matrix
3. For each failing area, recommend the specific sub-command to fix it
4. Watch-specific quality checks beyond detection:
   - Glanceability test: can primary info be read in 2 seconds?
   - Interaction budget: does any flow exceed 15 seconds?
   - Navigation depth: never more than 2 levels
   - Haptic appropriateness: no decorative haptics, no constant feedback
   - Battery impact: no aggressive timers, no continuous location
5. Suggest Axiom deep analysis where applicable (concurrency, performance, accessibility)
6. Present final report

- [ ] **Step 10: Create research.md**

Create `plugins/premium-watch/references/research.md`:

Delegates to `/premium-core research` with watchOS-specific prompts:
1. Competitor watch apps in the category
2. Complication patterns used by top competitors
3. Watch-specific UX patterns that differentiate the category leaders
4. Pricing for watch-only vs companion app models

- [ ] **Step 11: Commit all reference files**

```bash
git add plugins/premium-watch/references/
git commit -m "feat(premium-watch): add 9 reference files (full orchestrator, init, configure, create, refactor, audit, research, detection-rules, design-patterns)"
```

---

## Task 14: Add premium-core observability sub-command (Sub-project G1)

**Files:**
- Create: `plugins/premium-core/references/observability.md`

- [ ] **Step 1: Write observability reference**

Create `plugins/premium-core/references/observability.md`:

```markdown
# Cross-Platform Observability Setup

Sets up monitoring, error tracking, analytics, and performance measurement across all detected platforms.

## Step 1: Detect Platforms

Scan for platform signals:
| Signal | Platform |
|--------|----------|
| `*.xcodeproj` / `Project.swift` | iOS |
| `build.gradle.kts` / `settings.gradle.kts` | Android |
| `next.config.*` / `package.json` with framework dep | Web (Next.js/RR7/Astro) |

## Step 2: Per-Platform Status Check

For each detected platform, check:

| Check | iOS Signal | Android Signal | Web Signal |
|-------|-----------|---------------|------------|
| Error tracking | Sentry iOS SDK in SPM deps | `sentry-android` in libs.versions.toml | `@sentry/nextjs` or `@sentry/react` in package.json |
| Analytics | PostHog/Amplitude/Firebase Analytics in deps | Same SDKs in Gradle deps | PostHog/Vercel Analytics in package.json |
| Crash reporting | Sentry crash handler init in AppDelegate/App | Sentry auto-init in manifest | Sentry error boundary configured |
| Performance | Sentry transactions or MetricKit | Firebase Performance or Sentry transactions | Vercel Speed Insights or Web Vitals |
| Logging | OSLog / Logger usage | Timber dependency | Structured logging (Pino, console with levels) |

Classify each as ✗ missing, ⚠ partial, ✓ configured.

## Step 3: Present Unified Status Matrix

[matrix template with all platforms and checks]

## Step 4: Generate Fix Plan

For each ✗/⚠ item, delegate to platform-specific skill:
- iOS error tracking → invoke `sentry-cocoa-sdk` skill
- iOS performance → invoke `axiom-ios-performance` skill
- Android error tracking → invoke `sentry-sdk-setup` skill with Android context
- Web error tracking → invoke `sentry-sdk-setup` skill with framework context
- Analytics → invoke `posthog:instrument-integration` or `posthog:instrument-product-analytics`

## Step 5: Cross-Platform Dashboard Recommendations

- Shared Sentry org with per-platform projects (iOS, Android, Web)
- Unified PostHog project with `platform` property for segmentation
- Shared alert rules across platforms for critical errors
- Dashboard showing error rates, crash-free rate, and performance by platform
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/observability.md
git commit -m "feat(premium-core): add cross-platform observability reference"
```

---

## Task 15: Add premium-core testing sub-command (Sub-project G2)

**Files:**
- Create: `plugins/premium-core/references/testing.md`

- [ ] **Step 1: Write testing reference**

Create `plugins/premium-core/references/testing.md`:

```markdown
# Cross-Platform Test Infrastructure

Sets up test frameworks, CI pipelines, and coverage measurement across all detected platforms.

## Step 1: Detect Platforms

[Same platform detection as observability.md]

## Step 2: Per-Platform Status Check

| Check | iOS Signal | Android Signal | Web Signal |
|-------|-----------|---------------|------------|
| Unit framework | Swift Testing / XCTest test targets | JUnit 5 / Kotest in test deps | Vitest config (`vitest.config.ts`) |
| UI framework | XCUITest target / Swift Testing UI | Compose Testing rule | Playwright config (`playwright.config.ts`) |
| CI pipeline | GitHub Actions / Xcode Cloud workflow | GitHub Actions with `./gradlew test` | GitHub Actions with `npm test` / Vercel checks |
| Coverage tool | Xcode code coverage enabled in scheme | JaCoCo plugin in build.gradle | Vitest coverage / c8 / istanbul |
| Coverage threshold | ≥80% configured | ≥80% configured | ≥80% configured |

Classify each as ✗ missing, ⚠ partial, ✓ configured.

## Step 3: Present Unified Status Matrix

[matrix template]

## Step 4: Generate Fix Plan

For each gap, delegate:
- iOS unit tests → invoke `axiom-ios-testing` or `axiom-swift-testing` skill
- iOS UI tests → invoke `axiom-xctest-automation` skill
- Android unit tests → invoke `kotlin-testing` skill
- Android UI tests → invoke `e2e-testing` skill with Android context
- Web unit tests → invoke `vitest-testing-patterns` skill
- Web E2E → invoke `e2e-testing` skill with Playwright context

## Step 5: Unified CI Workflow

Recommend a single GitHub Actions workflow with matrix strategy:

[template for `.github/workflows/test.yml` with matrix: [ios, android, web] and platform-specific test commands]

Coverage aggregation: collect per-platform coverage reports and present unified dashboard.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/testing.md
git commit -m "feat(premium-core): add cross-platform testing reference"
```

---

## Task 16: Update premium-core router with new sub-commands (Sub-project G3)

**Files:**
- Modify: `plugins/premium-core/skills/premium-core/SKILL.md`

- [ ] **Step 1: Read current router**

Read `plugins/premium-core/skills/premium-core/SKILL.md` (already modified in Task 2 for pr-fix-all description).

- [ ] **Step 2: Add observability and testing to sub-commands table**

Add two rows:

```markdown
| observability | `${CLAUDE_PLUGIN_ROOT}/references/observability.md` | Cross-platform monitoring setup (Sentry, PostHog, analytics) |
| testing | `${CLAUDE_PLUGIN_ROOT}/references/testing.md` | Cross-platform test infrastructure and CI |
```

- [ ] **Step 3: Add to interactive menu**

Add items 7 and 8:

```
> 7. observability — Cross-platform monitoring setup (Sentry, PostHog, analytics)
> 8. testing       — Cross-platform test infrastructure and CI
```

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/skills/premium-core/SKILL.md
git commit -m "feat(premium-core): add observability and testing sub-commands to router"
```

---

## Task 17: Create iOS graphics-rich references (Sub-project H, iOS side)

**Files:**
- Create: `plugins/premium-ios/references/graphics.md`
- Create: `plugins/premium-ios/references/rendering-layers.md`
- Create: `plugins/premium-ios/references/canvas-patterns.md`
- Create: `plugins/premium-ios/references/metal-shaders.md`
- Create: `plugins/premium-ios/references/rive-integration.md`
- Create: `plugins/premium-ios/references/asset-pipeline.md`
- Create: `plugins/premium-ios/references/illustration-workflow.md`

- [ ] **Step 1: Create graphics.md (router/orchestrator)**

Create `plugins/premium-ios/references/graphics.md`:

This is the graphics-rich app creation orchestrator. Structure:

1. Detect app category (fitness, children's, creative tool, luxury brand, media, game-like)
2. Present rendering layer decision tree (loads `rendering-layers.md`)
3. If Canvas-heavy → load `canvas-patterns.md`
4. If Metal-heavy → load `metal-shaders.md`
5. If animation-heavy → load `rive-integration.md` (compare with existing OmniLottie)
6. Asset pipeline setup → load `asset-pipeline.md`
7. If 100+ designer assets → load `illustration-workflow.md`
8. Integration: how custom rendering composes with system chrome (NavigationStack, TabView, Liquid Glass)

- [ ] **Step 2: Create rendering-layers.md**

Decision tree content from research synthesis:

| Layer | Use When | Performance | Complexity |
|-------|----------|-------------|------------|
| SwiftUI Canvas | Custom drawings, data viz, interactive sketching | 60fps for moderate complexity | Low |
| Core Animation | Precise timing, grouped animations, custom layer effects | 60fps with GPU compositing | Medium |
| SpriteKit | Game-like UIs, particle systems, many sprites | 60fps with scene optimization | Medium |
| Metal Shaders | Pixel-level effects, ripples, distortion, procedural | 120fps, GPU-native | High |
| RealityKit | 3D content, AR, spatial computing | Variable, GPU-heavy | High |

Include the "custom core, system chrome" architecture pattern:
- System navigation (NavigationStack, TabView, sheets) wraps custom content
- Custom rendering fills content areas via Canvas, SpriteKit overlay, or Metal effects
- Liquid Glass adoption: apply to chrome elements, keep custom content beneath
- matchedGeometryEffect + overlay for custom transitions within system navigation

- [ ] **Step 3: Create canvas-patterns.md**

SwiftUI Canvas reference:
- GraphicsContext API (paths, strokes, fills, images, text)
- `rendersAsynchronously` for background rendering
- DragGesture + Canvas pairing for interactive drawing
- Data visualization patterns (charts, graphs, gauges)
- Performance: keep Canvas redraws minimal, use `TimelineView` for animations

- [ ] **Step 4: Create metal-shaders.md**

Metal shader integration for SwiftUI:
- `ShaderLibrary` and `.metal` file setup
- `layerEffect` / `colorEffect` / `distortionEffect` view modifiers
- Ripple effect example (from WWDC 2024 session)
- Color treatment examples (posterize, vignette, chromatic aberration)
- `maxSampleOffset` performance tuning
- Profiling with Metal GPU Frame Debugger

- [ ] **Step 5: Create rive-integration.md**

Rive as interactive animation platform:
- Rive vs Lottie decision matrix (Rive for state-driven, Lottie for designed sequences)
- SPM integration (`RiveRuntime`)
- `RiveViewModel` usage in SwiftUI
- State machine binding to app state
- Data binding for real-time animation updates
- File size comparison (Rive ~90% smaller than Lottie)
- Migration path from existing OmniLottie usage

- [ ] **Step 6: Create asset-pipeline.md**

End-to-end designer asset workflow:
- Figma export formats: SVG (icons), PDF vectors (illustrations), @1x/2x/3x PNG (pixel-perfect)
- Asset catalog organization: folder hierarchy by feature, appearance variants (light/dark)
- Atlas grouping (automatic 80% size reduction)
- On-Demand Resources: tag groups by feature/level, `NSBundleResourceRequest` API
- Background Assets framework (iOS 16.4+): `BADownloadManager`, proactive downloads during charging
- CDN-hosted assets: URLSession caching, `URLCache` configuration, ETag/Last-Modified for freshness

- [ ] **Step 7: Create illustration-workflow.md**

Managing illustration-heavy apps:
- Asset organization: by category/level/scene, not by file type
- Appearance mode variants: light/dark illustrations, tinted vs separate assets
- Delivery strategy decision tree: <50 assets → bundle, 50-500 → ODR, 500+ → CDN
- Memory management: `UIImage` vs `CGImage` lifecycle, image cache sizing, low-memory purge
- Parallax layering: multiple `Image` layers with offset based on scroll position
- Update workflow: how to push new illustrations without app update (CDN model)

- [ ] **Step 8: Commit**

```bash
git add plugins/premium-ios/references/graphics.md \
       plugins/premium-ios/references/rendering-layers.md \
       plugins/premium-ios/references/canvas-patterns.md \
       plugins/premium-ios/references/metal-shaders.md \
       plugins/premium-ios/references/rive-integration.md \
       plugins/premium-ios/references/asset-pipeline.md \
       plugins/premium-ios/references/illustration-workflow.md
git commit -m "feat(premium-ios): add 7 graphics-rich app references (rendering layers, Canvas, Metal, Rive, asset pipeline, illustrations)"
```

---

## Task 18: Create Android graphics-rich references (Sub-project H, Android side)

**Files:**
- Create: `plugins/premium-android/references/graphics.md`
- Create: `plugins/premium-android/references/rendering-layers.md`
- Create: `plugins/premium-android/references/canvas-patterns.md`
- Create: `plugins/premium-android/references/rive-integration.md`
- Create: `plugins/premium-android/references/asset-pipeline.md`
- Create: `plugins/premium-android/references/illustration-workflow.md`

- [ ] **Step 1: Create graphics.md**

Same router structure as iOS version, adapted for Android rendering stack. Key difference: Metal → AGSL shaders, SpriteKit → no direct equivalent (use Compose Canvas + custom game loop or a game engine).

- [ ] **Step 2: Create rendering-layers.md**

Android rendering layer decision tree:

| Layer | Use When | Android API |
|-------|----------|-------------|
| Compose Canvas | Custom drawings, data viz | `Canvas` composable with `DrawScope` |
| Custom drawing modifiers | Background effects, overlays | `Modifier.drawBehind`, `Modifier.drawWithContent` |
| RenderEffect | Blur, color filter, shader effects | `RenderEffect` on `View` / `graphicsLayer` |
| AGSL shaders | Pixel-level effects (Android 13+) | `RuntimeShader` with AGSL (Android Graphics Shading Language) |
| Custom View with Canvas | Legacy complex drawing | `View.onDraw(canvas: Canvas)` |

Include the same "custom core, system chrome" pattern adapted for Material 3 Scaffold + custom content.

- [ ] **Step 3: Create canvas-patterns.md**

Compose Canvas patterns:
- `DrawScope` API (drawLine, drawCircle, drawPath, drawImage, drawText)
- Gesture + Canvas pairing (`pointerInput` + Canvas redraw)
- `Modifier.drawBehind` / `Modifier.drawWithContent` for overlay effects
- Performance: `remember` paths, avoid allocations in `DrawScope`

- [ ] **Step 4: Create rive-integration.md**

Rive Android SDK:
- Gradle dependency (`app.rive:rive-android`)
- `RiveAnimationView` in XML / Compose wrapper
- State machine input binding
- Data binding for real-time updates
- Comparison with Lottie Compose

- [ ] **Step 5: Create asset-pipeline.md**

Android asset pipeline:
- Figma → vector drawables (SVG → `VectorDrawable` XML via Android Studio import)
- Density variants: mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi (or single vector drawable)
- App Bundles with density splits (automatic per-device optimization)
- Play Asset Delivery: install-time, fast-follow, on-demand asset packs
- Coil for network-hosted image loading and caching

- [ ] **Step 6: Create illustration-workflow.md**

Android illustration management:
- Drawable resource organization by feature (`res/drawable-<feature>/`)
- Asset delivery decision: <50MB → bundle, 50-150MB → fast-follow, 150MB+ → on-demand
- Memory management with Coil (disk cache, memory cache, bitmap pooling)
- Background prefetch with WorkManager

- [ ] **Step 7: Commit**

```bash
git add plugins/premium-android/references/graphics.md \
       plugins/premium-android/references/rendering-layers.md \
       plugins/premium-android/references/canvas-patterns.md \
       plugins/premium-android/references/rive-integration.md \
       plugins/premium-android/references/asset-pipeline.md \
       plugins/premium-android/references/illustration-workflow.md
git commit -m "feat(premium-android): add 6 graphics-rich app references (rendering layers, Canvas, Rive, asset pipeline, illustrations)"
```

---

## Task 19: Add graphics sub-commands and detection areas (Sub-project H3-H5)

**Files:**
- Modify: `plugins/premium-ios/skills/premium-ios/SKILL.md`
- Modify: `plugins/premium-android/skills/premium-android/SKILL.md`
- Modify: `plugins/premium-ios/references/detection-rules.md`
- Modify: `plugins/premium-android/references/detection-rules.md`
- Modify: `plugins/premium-ios/references/create.md`
- Modify: `plugins/premium-android/references/create.md`

- [ ] **Step 1: Add graphics sub-command to iOS router**

Read `plugins/premium-ios/skills/premium-ios/SKILL.md`. Add to sub-commands table:

```markdown
| graphics | `references/graphics.md` | Graphics-rich app creation: custom rendering, designer assets, illustration pipelines |
```

Add to interactive menu as item 11:

```
> 11. graphics     — Custom rendering, designer assets, illustration pipelines
```

- [ ] **Step 2: Add graphics sub-command to Android router**

Same change to `plugins/premium-android/skills/premium-android/SKILL.md`:

```markdown
| graphics | `references/graphics.md` | Graphics-rich app creation: custom rendering, designer assets, illustration pipelines |
```

Add to interactive menu as item 11.

- [ ] **Step 3: Add rendering-complexity detection area to iOS**

Append to `plugins/premium-ios/references/detection-rules.md`:

```markdown
## Area: rendering-complexity

Detects whether the app uses custom rendering beyond stock SwiftUI components.

### ✗ stock
- Only standard SwiftUI views (List, Form, NavigationStack, etc.)
- No Canvas, Metal, SpriteKit, or RealityKit usage
- No Rive files, few designer assets

### ⚠ mixed
- Some Canvas usage for custom views
- A few designer illustrations in asset catalog
- Standard navigation with occasional custom drawing

### ✓ graphics-rich
- Canvas views for core UI surfaces
- Metal .metal shader files present
- SpriteKit scenes or RealityKit entities
- Rive .riv files in bundle
- 50+ designer illustration assets
- Custom CALayer subclasses
```

- [ ] **Step 4: Add rendering-complexity detection area to Android**

Append to `plugins/premium-android/references/detection-rules.md`:

```markdown
## Area: rendering-complexity

Detects whether the app uses custom rendering beyond stock Compose components.

### ✗ stock
- Only standard Compose components (LazyColumn, Scaffold, etc.)
- No Canvas composable, no AGSL shaders
- No Rive files, few designer assets

### ⚠ mixed
- Some Canvas usage for custom views
- A few designer illustrations in drawable resources
- Standard Material 3 with occasional custom drawing

### ✓ graphics-rich
- Canvas composable for core UI surfaces
- AGSL RuntimeShader files present
- Custom RenderEffect usage
- Rive .riv files in assets
- 50+ designer illustration assets
- Custom View.onDraw() implementations
```

- [ ] **Step 5: Add detection branch to iOS create.md**

Read `plugins/premium-ios/references/create.md`. Add at the top of the file (after any existing header), before the first detection step:

```markdown
## Step 0: Detect Visual Complexity

Check the `rendering-complexity` detection area result:

- If **✓ graphics-rich** or user explicitly requests custom graphics:
  → Run `/premium-ios graphics` first to establish rendering layer choices and asset pipeline
  → Then continue with the standard create flow below for any remaining stock components

- If **⚠ mixed**: Ask the user whether they want the graphics-rich workflow for the custom portions
- If **✗ stock**: Proceed with standard create flow (design tokens, component library, OmniLottie)
```

- [ ] **Step 6: Add detection branch to Android create.md**

Same pattern for `plugins/premium-android/references/create.md`.

- [ ] **Step 7: Commit**

```bash
git add plugins/premium-ios/skills/premium-ios/SKILL.md \
       plugins/premium-android/skills/premium-android/SKILL.md \
       plugins/premium-ios/references/detection-rules.md \
       plugins/premium-android/references/detection-rules.md \
       plugins/premium-ios/references/create.md \
       plugins/premium-android/references/create.md
git commit -m "feat(premium-ios,premium-android): add graphics sub-command, rendering-complexity detection area, and create workflow branch"
```

---

## Task 20: Bump plugin versions

**Files:**
- Modify: `plugins/premium-ios/.claude-plugin/plugin.json`
- Modify: `plugins/premium-android/.claude-plugin/plugin.json`
- Modify: `plugins/premium-web/.claude-plugin/plugin.json`
- Modify: `plugins/premium-watch/.claude-plugin/plugin.json`
- Modify: `plugins/premium-core/.claude-plugin/plugin.json`
- Modify: `plugins/ios-to-android-port/.claude-plugin/plugin.json`

- [ ] **Step 1: Read current versions**

```bash
for p in premium-ios premium-android premium-web premium-watch premium-core ios-to-android-port; do
  echo "$p: $(jq -r '.version' plugins/$p/.claude-plugin/plugin.json)"
done
```

- [ ] **Step 2: Bump versions**

| Plugin | Bump type | Reason |
|--------|-----------|--------|
| premium-ios | minor | New graphics sub-command + 7 references + rendering-complexity detection |
| premium-android | minor | New sub-commands (ui-kit, chrome, graphics) + 10 references + 6 new detection areas |
| premium-web | minor | 13 new React Router v7 references |
| premium-watch | major | Complete restructure from flat skill to router + 9 references |
| premium-core | minor | New sub-commands (observability, testing) + menu updates |
| ios-to-android-port | patch | Reference content additions only |

For each plugin, use `jq` to update the version field:

```bash
# Example for premium-watch major bump (e.g., 1.0.0 → 2.0.0):
jq '.version = "2.0.0"' plugins/premium-watch/.claude-plugin/plugin.json > tmp && mv tmp plugins/premium-watch/.claude-plugin/plugin.json
```

Repeat for each plugin with the appropriate version bump.

- [ ] **Step 3: Commit**

```bash
git add plugins/*/. claude-plugin/plugin.json
git commit -m "chore: bump plugin versions for orchestrator gap-fill release"
```

---

## Task 21: Final validation

- [ ] **Step 1: Verify all new files exist**

```bash
echo "=== Expected new files ===" && \
ls plugins/premium-android/references/aws-setup.md \
   plugins/premium-android/references/ui-kit.md \
   plugins/premium-android/references/chrome-theming.md \
   plugins/premium-android/references/visual-strategies.md \
   plugins/premium-android/references/graphics.md \
   plugins/premium-android/references/rendering-layers.md \
   plugins/premium-android/references/canvas-patterns.md \
   plugins/premium-android/references/rive-integration.md \
   plugins/premium-android/references/asset-pipeline.md \
   plugins/premium-android/references/illustration-workflow.md \
   plugins/premium-web/references/react-router/detection-rules.md \
   plugins/premium-web/references/react-router/premium-design-system.md \
   plugins/premium-web/references/react-router/billing-abstraction.md \
   plugins/premium-web/references/react-router/email-marketing.md \
   plugins/premium-web/references/react-router/realtime-push.md \
   plugins/premium-web/references/react-router/service-layer-pattern.md \
   plugins/premium-web/references/react-router/cms-content-link.md \
   plugins/premium-web/references/react-router/drizzle-schema.md \
   plugins/premium-web/references/react-router/nova-assets.md \
   plugins/premium-web/references/react-router/observability-stack.md \
   plugins/premium-web/references/react-router/scaling-cost-matrix.md \
   plugins/premium-web/references/react-router/architecture-decisions.md \
   plugins/premium-web/references/react-router/turborepo-config.md \
   plugins/premium-watch/references/design-patterns.md \
   plugins/premium-watch/references/detection-rules.md \
   plugins/premium-watch/references/full.md \
   plugins/premium-watch/references/init.md \
   plugins/premium-watch/references/configure.md \
   plugins/premium-watch/references/create.md \
   plugins/premium-watch/references/refactor.md \
   plugins/premium-watch/references/audit.md \
   plugins/premium-watch/references/research.md \
   plugins/premium-core/references/observability.md \
   plugins/premium-core/references/testing.md \
   plugins/premium-ios/references/graphics.md \
   plugins/premium-ios/references/rendering-layers.md \
   plugins/premium-ios/references/canvas-patterns.md \
   plugins/premium-ios/references/metal-shaders.md \
   plugins/premium-ios/references/rive-integration.md \
   plugins/premium-ios/references/asset-pipeline.md \
   plugins/premium-ios/references/illustration-workflow.md
```

Expected: all 41 files listed without errors.

- [ ] **Step 2: Verify no stale references remain**

```bash
grep -rn 'premium-growth\|premium-humanize' plugins/ --include='*.md' | grep -v 'premium-core'
```

Expected: no output.

- [ ] **Step 3: Verify SKILL.md frontmatter descriptions are under 1024 chars**

```bash
for skill in plugins/*/skills/*/SKILL.md; do
  desc_len=$(head -5 "$skill" | grep 'description:' | wc -c)
  if [ "$desc_len" -gt 1024 ]; then
    echo "OVER LIMIT: $skill ($desc_len chars)"
  fi
done
```

Expected: no "OVER LIMIT" output.

- [ ] **Step 4: Verify reference files are under 300 lines (guideline, not hard limit)**

```bash
for ref in plugins/*/references/*.md plugins/*/references/**/*.md; do
  lines=$(wc -l < "$ref" 2>/dev/null)
  if [ "$lines" -gt 300 ]; then
    echo "LONG: $ref ($lines lines)"
  fi
done
```

Review any flagged files — long files are OK for heavy reference docs but should be noted.

- [ ] **Step 5: Final commit if any fixes needed**

If validation found issues, fix them and commit:

```bash
git add -A
git commit -m "fix: address validation issues from orchestrator gap-fill"
```
